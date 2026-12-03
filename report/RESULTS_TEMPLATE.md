# Шаблон отчёта «QolBelgisi» — глава «Результаты» (ШАГ 8)

Скопируй этот файл, заполни числа из `colab/qolbelgisi_output/metrics.json`
и из браузерных замеров ниже.

---

## 1. Данные

| Параметр | Значение |
|---|---|
| Жестов (классов) | 10 |
| Повторов на жест | 40 |
| Всего сэмплов | 400 |
| Кадров на сэмпл | 30 (1 сек @ 30 fps) |
| Признаков на кадр | 63 (21 keypoint × x,y,z) |
| Train / Val / Test | 70 / 15 / 15 (стратифицированно) |

## 2. Сравнение архитектур

| Модель | Параметры | Val accuracy | Val macro-F1 | Test accuracy | Test macro-F1 |
|---|---|---|---|---|---|
| MLP (128→64→10) | | | | | |
| LSTM(64) | | | | | |
| 1D-CNN | | | | | |

**Выбранная модель:** `________` — потому что лучший macro-F1 при достаточной скорости.

## 3. Вклад нормализации (baseline A)

| Вариант | Test accuracy | Test macro-F1 |
|---|---|---|
| Сырые координаты (без нормализации) | | |
| Нормализованные keypoints | | |

Вывод: нормализация даёт **+X%** accuracy.

## 4. Сравнение с MobileNet (baseline B)

| Подход | Accuracy | Latency p95 | Размер модели |
|---|---|---|---|
| MobileNet на RGB-кадрах | | | |
| Keypoints (наш) | | | |

Вывод: keypoints дешевле в **N раз** при сопоставимой точности.

## 5. Квантование int8

| Версия | Размер | Test accuracy | Деградация |
|---|---|---|---|
| TFJS float | | | — |
| TFJS int8 | | | -X% |

## 6. Производительность на телефоне

| Метрика | Значение |
|---|---|
| FPS (детекция) | |
| Latency инференса p50 | |
| Latency инференса p95 | |
| Размер модели (int8) | |

---

## Как заполнить (ШАГ 8)

### 6.1 Прогон test-выборки через модель в браузере
Чтобы убедиться, что TFJS-конвертация не сломала точность, прогони
тестовый JSON через браузерную модель и сравни с Colab-метриками:

1. В Colab после `train.py` сохрани отдельный файл тестовых сэмплов
   (добавь в конец скрипта или отдельной ячейкой):
   ```python
   import json
   test_export = [{"gesture": GESTURES[y_test[i]], "label": int(y_test[i]),
                   "frames": X_test[i].tolist()} for i in range(len(y_test))]
   json.dump(test_export, open(OUT_DIR + "/test.json", "w", ensure_ascii=False))
   ```
2. Открой приложение, во вкладку «Распознавание» подставь `public/models/best/`.
3. Для прогона используй консоль DevTools или временно открой `eval.html`
   (см. ниже) и подай `test.json` в `GestureClassifier.predict()` по одному окну.
4. Собери предсказания, построй confusion matrix и сравни macro-F1 с Colab.
   Расхождение > 1% указывает на проблему конвертации/квантования.

### 6.2 Замер FPS
В `RecognitionView` задержка инференса уже логируется (p50/p95). Для FPS детекции:
в DevTools выполни `performance.getEntriesByName('frame')` или используй счётчик
в `useHandTracking.onFrame` (считай вызовы за 3 секунды). Запиши результат выше.

### 6.3 Графики для презентации
- `colab/qolbelgisi_output/<name>_curves.png` — кривые обучения (loss/acc train vs val).
- `colab/qolbelgisi_output/<name>_confusion.png` — confusion matrix (heatmap).
- Вставь обе картинки в слайд «Результаты» и продублируй числами из таблиц выше.
