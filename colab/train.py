# -*- coding: utf-8 -*-
"""
QolBelgisi — обучение классификатора казахского жестового языка (КЖЯ).

ШАГ 4. Запускается в Google Colab (бесплатный GPU T4).

Что делает:
  1. Загружает датасет JSON из браузера: [{gesture, label, frames: [[63]×30], meta}, ...].
  2. Разбивает на train / val / test = 70 / 15 / 15 со стратификацией по классам.
  3. Обучает три архитектуры (MLP, LSTM, 1D-CNN) с аугментацией:
     джиттер (±2px) и time-warping (±20% скорости жеста).
  4. Считает accuracy, macro-F1, confusion matrix, кривые обучения.
  5. Выбирает лучшую модель по macro-F1 на val, конвертирует в TFJS (float + int8).
  6. Сохраняет metrics.json и PNG-графики для главы «Результаты».

Установка зависимостей (выполни один раз в Colab):
    !pip install -q tensorflow==2.16.1 tensorflowjs==4.22.0 scikit-learn==1.4.2 pandas matplotlib seaborn
"""

import json
import os
from dataclasses import dataclass, field
from typing import Callable, Dict, List, Tuple

import numpy as np
import matplotlib

matplotlib.use("Agg")  # headless: сохраняем PNG без интерактивного окна
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

import tensorflow as tf
import tensorflowjs as tfjs

# ---------------------------------------------------------------------------
# Конфигурация
# ---------------------------------------------------------------------------
GESTURES = [
    "сәлем", "рахмет", "иә", "жоқ", "су",
    "тамақ", "көмек", "тоқта", "ана", "әке",
]
NUM_CLASSES = len(GESTURES)  # 10
INPUT_SHAPE = (30, 63)  # окно 30 кадров × 63 координаты (21 точка × x,y,z)
SEED = 42
EPOCHS = 80
BATCH_SIZE = 32
JITTER_STD = 0.01  # ~2px шума детекции в нормализованных единицах руки
TIME_WARP_RANGE = (0.8, 1.2)  # ±20% скорости жеста

# В Colab датасет кладём в /content/qolbelgisi-dataset.json (экспорт из браузера)
DATASET_PATH = "/content/qolbelgisi-dataset.json"
OUT_DIR = "/content/qolbelgisi_output"

np.random.seed(SEED)
tf.random.set_seed(SEED)


# ---------------------------------------------------------------------------
# 1. Загрузка данных
# ---------------------------------------------------------------------------
def load_dataset(path: str) -> Tuple[np.ndarray, np.ndarray]:
    """
    Читает JSON-экспорт датасета.
    Формат одного сэмпла: {"gesture", "label", "frames": [[63]×30], "meta": {...}}.
    Возвращает X формы (N, 30, 63) и y формы (N,) — целочисленные метки 0..9.
    """
    with open(path, "r", encoding="utf-8") as f:
        raw = json.load(f)

    if isinstance(raw, dict):
        # допускаем обёртку {"samples": [...]}
        raw = raw.get("samples", [])

    if not raw:
        raise ValueError("Датасет пуст. Проверь путь и содержимое JSON.")

    X_list, y_list = [], []
    for sample in raw:
        frames = np.asarray(sample["frames"], dtype=np.float32)
        if frames.shape != INPUT_SHAPE:
            raise ValueError(
                f"Ожидался кадр формы {INPUT_SHAPE}, получен {frames.shape} "
                f"для жеста {sample.get('gesture')}"
            )
        X_list.append(frames)
        y_list.append(int(sample["label"]))

    X = np.stack(X_list)  # (N, 30, 63)
    y = np.asarray(y_list, dtype=np.int64)
    print(f"[data] Загружено {len(X)} сэмплов, форма {X.shape}, классов {len(np.unique(y))}")
    return X, y


# ---------------------------------------------------------------------------
# 2. Аугментация
# ---------------------------------------------------------------------------
def time_warp(frames: np.ndarray, factor: float) -> np.ndarray:
    """
    Искажение временной оси линейной интерполяцией кадров.
    factor < 1 — ускорение жеста, factor > 1 — замедление.
    Позволяет модели не заучивать точную скорость жеста (важно для
    динамических жестов «көмек», «тоқта»).
    """
    n, d = frames.shape
    t_orig = np.arange(n, dtype=np.float32)
    query = t_orig / factor  # куда смотреть в исходной последовательности
    out = np.empty_like(frames)
    for c in range(d):
        out[:, c] = np.interp(query, t_orig, frames[:, c])
    return out


def augment_batch(X: np.ndarray) -> np.ndarray:
    """
    Применяет к батчу случайный джиттер (шум координат) и time-warping.
    """
    out = X.copy()
    for i in range(out.shape[0]):
        # time-warp применяем с вероятностью 50%
        if np.random.rand() < 0.5:
            factor = np.random.uniform(*TIME_WARP_RANGE)
            out[i] = time_warp(out[i], factor)
        # джиттер — всегда: имитация шума детектора MediaPipe
        out[i] = out[i] + np.random.normal(0.0, JITTER_STD, out[i].shape).astype(np.float32)
    return out


class GestureSequence(tf.keras.utils.Sequence):
    """Генератор батчей с аугментацией на лету."""

    def __init__(
        self,
        X: np.ndarray,
        y: np.ndarray,
        batch_size: int,
        augment: bool = False,
        shuffle: bool = True,
    ):
        self.X = X
        self.y = y
        self.batch_size = batch_size
        self.augment = augment
        self.shuffle = shuffle
        self.indices = np.arange(len(X))
        self.on_epoch_end()

    def __len__(self) -> int:
        return int(np.ceil(len(self.X) / self.batch_size))

    def on_epoch_end(self) -> None:
        if self.shuffle:
            np.random.shuffle(self.indices)

    def __getitem__(self, idx: int) -> Tuple[np.ndarray, np.ndarray]:
        batch_idx = self.indices[idx * self.batch_size : (idx + 1) * self.batch_size]
        Xb = self.X[batch_idx].astype(np.float32)
        yb = self.y[batch_idx]
        if self.augment:
            Xb = augment_batch(Xb)
        return Xb, yb


# ---------------------------------------------------------------------------
# 3. Архитектуры
# ---------------------------------------------------------------------------
def build_mlp(input_shape: Tuple[int, int], num_classes: int) -> tf.keras.Model:
    """MLP: Dense 128 → 64 → 10. Базовый baseline (сравнение с LSTM/CNN)."""
    return tf.keras.Sequential([
        tf.keras.layers.Flatten(input_shape=input_shape),  # 30×63 = 1890
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(64, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(num_classes, activation="softmax"),
    ])


def build_lstm(input_shape: Tuple[int, int], num_classes: int) -> tf.keras.Model:
    """LSTM(64): учитывает временную структуру жеста (порядок кадров)."""
    return tf.keras.Sequential([
        tf.keras.layers.LSTM(64, input_shape=input_shape),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(num_classes, activation="softmax"),
    ])


def build_cnn(input_shape: Tuple[int, int], num_classes: int) -> tf.keras.Model:
    """1D-CNN: свёртки по временной оси, дешевле LSTM, ловит локальные паттерны."""
    return tf.keras.Sequential([
        tf.keras.layers.Conv1D(64, 3, activation="relu", input_shape=input_shape),
        tf.keras.layers.MaxPooling1D(2),
        tf.keras.layers.Conv1D(128, 3, activation="relu"),
        tf.keras.layers.GlobalAveragePooling1D(),
        tf.keras.layers.Dense(64, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(num_classes, activation="softmax"),
    ])


# ---------------------------------------------------------------------------
# 4. Обучение и оценка
# ---------------------------------------------------------------------------
def train_model(
    name: str,
    build_fn: Callable[[Tuple[int, int], int], tf.keras.Model],
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_val: np.ndarray,
    y_val: np.ndarray,
) -> Tuple[tf.keras.Model, Dict]:
    """Обучает модель с аугментацией и ранней остановкой."""
    print(f"\n[model] Обучение {name} …")
    model = build_fn(INPUT_SHAPE, NUM_CLASSES)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    callbacks = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_accuracy", patience=12, restore_best_weights=True
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_accuracy", factor=0.5, patience=6, min_lr=1e-5
        ),
    ]

    train_seq = GestureSequence(X_train, y_train, BATCH_SIZE, augment=True)
    val_seq = GestureSequence(X_val, y_val, BATCH_SIZE, augment=False)

    history = model.fit(
        train_seq,
        validation_data=val_seq,
        epochs=EPOCHS,
        callbacks=callbacks,
        verbose=2,
    )

    n_params = int(np.sum([np.prod(w.shape) for w in model.get_weights()]))
    print(f"[model] {name}: параметров {n_params}")
    return model, history.history


def evaluate_model(model: tf.keras.Model, X: np.ndarray, y: np.ndarray) -> Dict:
    """Считает accuracy, macro-F1 и confusion matrix."""
    y_pred = np.argmax(model.predict(X, verbose=0), axis=1)
    acc = float(accuracy_score(y, y_pred))
    f1 = float(f1_score(y, y_pred, average="macro"))
    cm = confusion_matrix(y, y_pred, labels=range(NUM_CLASSES))
    return {"accuracy": acc, "macro_f1": f1, "confusion": cm.tolist()}


# ---------------------------------------------------------------------------
# 5. Графики
# ---------------------------------------------------------------------------
def plot_learning_curves(name: str, history: Dict, out_dir: str) -> None:
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 4))
    epochs = range(1, len(history["loss"]) + 1)
    ax1.plot(epochs, history["loss"], label="train")
    ax1.plot(epochs, history["val_loss"], label="val")
    ax1.set_title(f"{name} — loss")
    ax1.set_xlabel("epoch")
    ax1.legend()
    ax2.plot(epochs, history["accuracy"], label="train")
    ax2.plot(epochs, history["val_accuracy"], label="val")
    ax2.set_title(f"{name} — accuracy")
    ax2.set_xlabel("epoch")
    ax2.legend()
    fig.tight_layout()
    fig.savefig(os.path.join(out_dir, f"{name}_curves.png"), dpi=120)
    plt.close(fig)


def plot_confusion_matrix(name: str, cm: np.ndarray, out_dir: str) -> None:
    fig, ax = plt.subplots(figsize=(9, 8))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        xticklabels=GESTURES,
        yticklabels=GESTURES,
        ax=ax,
    )
    ax.set_title(f"{name} — confusion matrix (test)")
    ax.set_xlabel("предсказано")
    ax.set_ylabel("истина")
    fig.tight_layout()
    fig.savefig(os.path.join(out_dir, f"{name}_confusion.png"), dpi=120)
    plt.close(fig)


# ---------------------------------------------------------------------------
# 6. Конвертация в TFJS
# ---------------------------------------------------------------------------
def dir_size_bytes(path: str) -> int:
    total = 0
    for root, _dirs, files in os.walk(path):
        for f in files:
            total += os.path.getsize(os.path.join(root, f))
    return total


def convert_to_tfjs(model: tf.keras.Model, float_dir: str, int8_dir: str) -> Dict:
    """Конвертирует модель в TFJS: float и int8 (квантованные веса)."""
    result = {"float_dir": float_dir, "int8_dir": int8_dir, "int8_ok": False}

    tfjs.converters.save_keras_model(model, float_dir)
    result["float_size_bytes"] = dir_size_bytes(float_dir)

    try:
        saved_model_dir = int8_dir + "_saved_model"
        model.save(saved_model_dir)
        tfjs.converters.convert_tf_saved_model(
            saved_model_dir, int8_dir, quantization_bytes=1
        )
        result["int8_size_bytes"] = dir_size_bytes(int8_dir)
        result["int8_ok"] = True
    except Exception as exc:  # noqa: BLE001 — int8 может не поддерживать слой
        result["int8_error"] = str(exc)
        print(f"[convert] int8 не удался: {exc}")

    return result


# ---------------------------------------------------------------------------
# 7. Главный цикл
# ---------------------------------------------------------------------------
def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    X, y = load_dataset(DATASET_PATH)

    # 70 / 15 / 15 со стратификацией
    X_train, X_tmp, y_train, y_tmp = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=SEED
    )
    X_val, X_test, y_val, y_test = train_test_split(
        X_tmp, y_tmp, test_size=0.50, stratify=y_tmp, random_state=SEED
    )
    print(
        f"[split] train={len(X_train)} val={len(X_val)} test={len(X_test)}"
    )

    architectures = {
        "mlp": build_mlp,
        "lstm": build_lstm,
        "cnn1d": build_cnn,
    }

    results = {}
    best_name, best_f1, best_model = None, -1.0, None

    for name, build_fn in architectures.items():
        model, history = train_model(name, build_fn, X_train, y_train, X_val, y_val)
        val_metrics = evaluate_model(model, X_val, y_val)
        test_metrics = evaluate_model(model, X_test, y_test)

        plot_learning_curves(name, history, OUT_DIR)
        plot_confusion_matrix(name, np.asarray(test_metrics["confusion"]), OUT_DIR)

        results[name] = {
            "val": {"accuracy": val_metrics["accuracy"], "macro_f1": val_metrics["macro_f1"]},
            "test": {"accuracy": test_metrics["accuracy"], "macro_f1": test_metrics["macro_f1"]},
            "confusion": test_metrics["confusion"],
        }
        print(
            f"[result] {name}: val_acc={val_metrics['accuracy']:.4f} "
            f"val_f1={val_metrics['macro_f1']:.4f} "
            f"test_acc={test_metrics['accuracy']:.4f} test_f1={test_metrics['macro_f1']:.4f}"
        )

        if val_metrics["macro_f1"] > best_f1:
            best_f1 = val_metrics["macro_f1"]
            best_name = name
            best_model = model

    print(f"\n[best] {best_name} (val macro-F1 = {best_f1:.4f})")

    # Конвертация лучшей модели в TFJS (float + int8)
    float_dir = os.path.join(OUT_DIR, "tfjs", best_name)
    int8_dir = os.path.join(OUT_DIR, "tfjs_int8", best_name)
    convert_result = convert_to_tfjs(best_model, float_dir, int8_dir)

    metrics = {
        "dataset": {
            "samples": int(len(X)),
            "classes": NUM_CLASSES,
            "train": int(len(X_train)),
            "val": int(len(X_val)),
            "test": int(len(X_test)),
        },
        "results": results,
        "best_model": best_name,
        "conversion": convert_result,
        "note": "int8-деградацию accuracy замеряй в браузере (ШАГ 8): сравни float и int8 на test-выборке.",
    }

    metrics_path = os.path.join(OUT_DIR, "metrics.json")
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, ensure_ascii=False, indent=2)

    print(f"\n[done] metrics.json → {metrics_path}")
    print(f"[done] TFJS float → {float_dir}/model.json")
    print(f"[done] TFJS int8  → {int8_dir}/model.json")
    print("[next] Скачай папку tfjs/<best> (float) и положи в public/models/best/.")


if __name__ == "__main__":
    main()
