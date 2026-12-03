import { useCallback, useEffect, useRef, useState } from "react";
import {
  useHandTracking,
  type NormalizedFrameEvent,
} from "../hooks/useHandTracking";
import { useClassifier } from "../hooks/useClassifier";
import { drawSkeleton } from "../lib/skeleton";
import { percentile } from "../lib/metrics";
import { CameraView } from "./CameraView";
import { GestureResult } from "./GestureResult";
import { GestureHistory } from "./GestureHistory";
import type { SmoothResult } from "../lib/smoothing";

/**
 * Экран распознавания: камера → MediaPipe → нормализация → буфер → модель → UI.
 * Скелет рисуется императивно в onFrame (без ре-рендера React на 30 fps).
 */
export function RecognitionView() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const classifier = useClassifier();
  const [history, setHistory] = useState<SmoothResult[]>([]);

  const handleFrame = useCallback(
    ({ hand, normalized }: NormalizedFrameEvent) => {
      // Отрисовка точек и скелета на canvas
      drawSkeleton(canvasRef.current, hand.landmarks);
      // Прогон кадра через классификатор (инференс по заполнению окна)
      const res = classifier.pushFrame(normalized);
      if (res?.smooth) {
        setHistory((prev) => [...prev, res.smooth as SmoothResult].slice(-5));
      }
    },
    [classifier.pushFrame],
  );

  const { videoRef, status, error, start, stop, flipCamera, hasMultipleCameras } =
    useHandTracking({ onFrame: handleFrame });

  // Загружаем модель при монтировании, сбрасываем состояние при уходе
  useEffect(() => {
    void classifier.load();
    return () => classifier.reset();
  }, [classifier.load, classifier.reset]);

  const sorted = [...classifier.latencies].sort((a, b) => a - b);
  const p50 = percentile(sorted, 50);
  const p95 = percentile(sorted, 95);

  return (
    <div className="recognition-view">
      <CameraView videoRef={videoRef} canvasRef={canvasRef} />

      {status === "loading" && (
        <div className="status-note">Загружаем камеру и MediaPipe…</div>
      )}
      {status === "error" && (
        <div className="status-note error">
          {error}
          <button className="btn" onClick={() => void start()}>
            Повторить
          </button>
        </div>
      )}

      {classifier.status === "loading" && (
        <div className="model-progress">
          <span>Загрузка модели… {Math.round(classifier.progress * 100)}%</span>
          <div className="confidence-bar">
            <div
              className="confidence-fill"
              style={{ width: `${Math.round(classifier.progress * 100)}%` }}
            />
          </div>
        </div>
      )}
      {classifier.status === "error" && (
        <div className="status-note error">{classifier.error}</div>
      )}

      <GestureResult
        result={classifier.result}
        probabilities={classifier.probabilities}
      />
      <GestureHistory history={history} />

      <div className="controls">
        {status === "ready" ? (
          <button className="btn danger" onClick={stop}>
            Стоп
          </button>
        ) : (
          <button
            className="btn"
            onClick={() => void start()}
            disabled={status === "loading"}
          >
            Старт
          </button>
        )}
        {hasMultipleCameras && status === "ready" && (
          <button className="btn" onClick={flipCamera}>
            Переключить камеру
          </button>
        )}
      </div>

      {classifier.latencies.length > 0 && (
        <div className="latency-note">
          latency p50: {p50.toFixed(1)} мс · p95: {p95.toFixed(1)} мс · замеров:{" "}
          {classifier.latencies.length}
        </div>
      )}
    </div>
  );
}
