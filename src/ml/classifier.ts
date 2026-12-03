import * as tf from "@tensorflow/tfjs";
import { WINDOW_FRAMES, LANDMARK_COORDS } from "../config/constants";

/** Индекс максимального элемента массива (argmax). */
export function argmax(arr: number[]): number {
  let best = 0;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] > arr[best]) {
      best = i;
    }
  }
  return best;
}

/**
 * Загрузчик и инференс TFJS-модели (GraphModel).
 *
 * Входной тензор всегда [1, 30, 63]: все три архитектуры (MLP/LSTM/1D-CNN)
 * принимают 3D-тензор, MLP делает Flatten внутри (см. colab/train.py).
 * Выход — softmax-вероятности по 10 классам (модель заканчивается softmax).
 */
export class GestureClassifier {
  private model: tf.GraphModel | null = null;

  get isLoaded(): boolean {
    return this.model !== null;
  }

  /** Загружает model.json и все *.bin. onProgress вызывается с долей 0..1. */
  async load(url: string, onProgress?: (fraction: number) => void): Promise<void> {
    this.model = await tf.loadGraphModel(url, {
      onProgress: onProgress
        ? (fraction: number) => onProgress(fraction)
        : undefined,
    });
  }

  /**
   * Прогоняет окно из 30 кадров через модель и замеряет latency.
   * @param features — Float32Array(1890): 30 кадров × 63 числа.
   */
  predict(features: Float32Array): { probabilities: number[]; latencyMs: number } {
    if (!this.model) {
      throw new Error("Модель не загружена. Вызови load() перед predict().");
    }

    const t0 = performance.now();
    const input = tf.tensor(features, [1, WINDOW_FRAMES, LANDMARK_COORDS]);

    let output: tf.Tensor;
    try {
      output = this.model.predict(input) as tf.Tensor;
    } finally {
      input.dispose(); // тензор входа больше не нужен
    }

    const probabilities = Array.from(output.dataSync());
    const latencyMs = performance.now() - t0;
    output.dispose();

    return { probabilities, latencyMs };
  }

  dispose(): void {
    this.model?.dispose();
    this.model = null;
  }
}
