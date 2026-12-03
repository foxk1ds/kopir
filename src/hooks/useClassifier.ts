import { useCallback, useEffect, useRef, useState } from "react";
import { GestureClassifier, argmax } from "../ml/classifier";
import { FrameBuffer } from "../ml/buffer";
import {
  smoothPredictions,
  type Prediction,
  type SmoothResult,
} from "../lib/smoothing";
import {
  CLASSIFIER_PATH,
  WINDOW_FRAMES,
  SMOOTHING_WINDOW,
  CONFIDENCE_THRESHOLD,
} from "../config/constants";
import type { LoadStatus } from "../types/gestures";

export interface ClassifierFrameResult {
  smooth: SmoothResult | null; // null, если уверенность ниже порога
  probabilities: number[]; // сырые вероятности по 10 классам
  latencyMs: number; // время predict()
}

interface UseClassifierOptions {
  onInference?: (result: ClassifierFrameResult) => void;
}

/**
 * Хук TFJS-классификатора.
 *
 * Собирает нормализованные кадры в буфер на 30 кадров, по заполнению буфера
 * прогоняет окно через модель (инференс 1 раз в секунду при 30 fps), затем
 * сглаживает последовательность предсказаний скользящим окном.
 */
export function useClassifier(options: UseClassifierOptions = {}) {
  const classifierRef = useRef<GestureClassifier | null>(null);
  const bufferRef = useRef<FrameBuffer>(new FrameBuffer(WINDOW_FRAMES));
  const historyRef = useRef<Prediction[]>([]);
  const onInferenceRef = useRef(options.onInference);

  const [status, setStatus] = useState<LoadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SmoothResult | null>(null);
  const [probabilities, setProbabilities] = useState<number[]>([]);
  const [latencies, setLatencies] = useState<number[]>([]);

  useEffect(() => {
    onInferenceRef.current = options.onInference;
  }, [options.onInference]);

  const load = useCallback(async () => {
    setError(null);
    setStatus("loading");
    setProgress(0);
    try {
      const classifier = new GestureClassifier();
      await classifier.load(CLASSIFIER_PATH, (fraction) => setProgress(fraction));
      classifierRef.current = classifier;
      setStatus("ready");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error ? err.message : "Не удалось загрузить модель.",
      );
    }
  }, []);

  /**
   * Подаёт один нормализованный кадр (63 числа).
   * Когда окно из 30 кадров заполняется — выполняет инференс и сглаживание.
   */
  const pushFrame = useCallback((frame: Float32Array): ClassifierFrameResult | null => {
    const classifier = classifierRef.current;
    const buffer = bufferRef.current;

    const full = buffer.push(frame);
    if (!full || !classifier) {
      return null;
    }

    const features = buffer.toFlat();
    buffer.clear(); // новое окно для следующей секунды

    const { probabilities, latencyMs } = classifier.predict(features);
    const rawLabel = argmax(probabilities);
    const rawProb = probabilities[rawLabel];

    // Обновляем историю предсказаний для сглаживания
    const history = historyRef.current;
    history.push({ label: rawLabel, probability: rawProb });
    // Держим историю ограниченной (4× окна — с запасом, на случай порога)
    if (history.length > SMOOTHING_WINDOW * 4) {
      history.splice(0, history.length - SMOOTHING_WINDOW);
    }

    const smooth = smoothPredictions(history, SMOOTHING_WINDOW, CONFIDENCE_THRESHOLD);

    setProbabilities(probabilities);
    setResult(smooth);
    setLatencies((prev) => {
      const next = prev.slice(-499); // храним последние 500 замеров
      next.push(latencyMs);
      return next;
    });

    const out: ClassifierFrameResult = { smooth, probabilities, latencyMs };
    onInferenceRef.current?.(out);
    return out;
  }, []);

  /** Сброс истории сглаживания и буфера (при старте/стопе). */
  const reset = useCallback(() => {
    bufferRef.current.clear();
    historyRef.current = [];
    setResult(null);
    setProbabilities([]);
  }, []);

  return {
    status,
    progress,
    error,
    result,
    probabilities,
    latencies,
    load,
    pushFrame,
    reset,
  };
}
