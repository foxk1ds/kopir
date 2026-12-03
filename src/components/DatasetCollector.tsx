import { useCallback, useEffect, useRef, useState } from "react";
import {
  useHandTracking,
  type NormalizedFrameEvent,
} from "../hooks/useHandTracking";
import { useDataset } from "../hooks/useDataset";
import { FrameBuffer } from "../ml/buffer";
import { drawSkeleton } from "../lib/skeleton";
import { createSession } from "../db/datasetRepo";
import { CameraView } from "./CameraView";
import { GESTURES, WINDOW_FRAMES, TARGET_REPEATS } from "../config/constants";
import type { HandFrame, Sample } from "../types/gestures";

type RecordingState = "idle" | "countdown" | "recording" | "saving";

/**
 * Сборщик датасета: сетка 10 жестов, таймер 3-2-1, запись окна из 30 кадров.
 * Защита от брака: если рука теряется и 30 кадров не набраны за 2.5 с — запись отклоняется.
 */
export function DatasetCollector() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bufferRef = useRef<FrameBuffer>(new FrameBuffer(WINDOW_FRAMES));
  const recordingRef = useRef(false);
  const sessionIdRef = useRef(0);
  const gestureRef = useRef(0);
  const startTsRef = useRef(0);
  const watchdogRef = useRef<number | null>(null);

  const { counts, refreshCounts, saveSample, exportJson, exporting, exportProgress, clearAll } =
    useDataset();

  const [selected, setSelected] = useState<number | null>(null);
  const [state, setState] = useState<RecordingState>("idle");
  const [countdown, setCountdown] = useState(3);
  const [framesCollected, setFramesCollected] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  /** Завершение записи: собираем 30 кадров в сэмпл и сохраняем. */
  const finalize = useCallback(
    async (hand: HandFrame) => {
      const buffer = bufferRef.current;
      const frames = buffer.toArray();
      buffer.clear();
      setState("saving");

      const gi = gestureRef.current;
      const sample: Sample = {
        sessionId: sessionIdRef.current,
        gesture: GESTURES[gi].kk,
        label: gi,
        frames,
        meta: {
          handedness: hand.handedness,
          durationMs: performance.now() - startTsRef.current,
          recordedAt: Date.now(),
        },
        valid: true,
      };

      try {
        await saveSample(sample);
        setMessage(`Сохранено: ${GESTURES[gi].kk} (${GESTURES[gi].ru})`);
      } catch (e) {
        setMessage(
          "Ошибка сохранения: " +
            (e instanceof Error ? e.message : "неизвестно"),
        );
      }
      setState("idle");
    },
    [saveSample],
  );

  /** Начало физической записи после обратного отсчёта. */
  const startRecording = useCallback(() => {
    bufferRef.current.clear();
    recordingRef.current = true;
    startTsRef.current = performance.now();
    setState("recording");
    setFramesCollected(0);

    if (watchdogRef.current !== null) {
      clearTimeout(watchdogRef.current);
    }
    // Сторож: если рука потерялась и за 2.5 с не набрали 30 кадров — брак.
    watchdogRef.current = window.setTimeout(() => {
      if (recordingRef.current) {
        recordingRef.current = false;
        bufferRef.current.clear();
        setState("idle");
        setMessage("Брак: рука потеряна во время записи. Попробуй ещё раз.");
      }
    }, 2500);
  }, []);

  const handleFrame = useCallback(
    ({ hand, normalized }: NormalizedFrameEvent) => {
      drawSkeleton(canvasRef.current, hand.landmarks);
      if (!recordingRef.current) {
        return;
      }
      const buffer = bufferRef.current;
      const full = buffer.push(normalized);
      setFramesCollected(buffer.length);
      if (full) {
        recordingRef.current = false;
        if (watchdogRef.current !== null) {
          clearTimeout(watchdogRef.current);
          watchdogRef.current = null;
        }
        void finalize(hand);
      }
    },
    [finalize],
  );

  const { videoRef, status, error, start, stop } = useHandTracking({
    onFrame: handleFrame,
  });

  /** Клик по жесту: создаём сессию и запускаем отсчёт 3-2-1. */
  const beginRecording = useCallback(
    async (gi: number) => {
      if (status !== "ready") {
        return;
      }
      gestureRef.current = gi; // сразу, до await — чтобы не было гонки
      setSelected(gi);
      setMessage(null);
      setCountdown(3);
      setState("countdown");
      sessionIdRef.current = await createSession(
        GESTURES[gi].kk,
        gi,
        TARGET_REPEATS,
      );
    },
    [status],
  );

  // Драйвер обратного отсчёта: 3 → 2 → 1 → запись
  useEffect(() => {
    if (state !== "countdown") {
      return;
    }
    if (countdown <= 0) {
      startRecording();
      return;
    }
    const t = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [state, countdown, startRecording]);

  // Загрузка счётчиков и очистка сторожевого таймера при размонтировании
  useEffect(() => {
    void refreshCounts();
    return () => {
      if (watchdogRef.current !== null) {
        clearTimeout(watchdogRef.current);
      }
    };
  }, [refreshCounts]);

  const totalSaved = counts.reduce((a, b) => a + b, 0);

  return (
    <div className="collector">
      <CameraView videoRef={videoRef} canvasRef={canvasRef} />

      <div className="controls">
        {status === "ready" ? (
          <button className="btn danger" onClick={stop}>
            Стоп камера
          </button>
        ) : (
          <button
            className="btn"
            onClick={() => void start()}
            disabled={status === "loading"}
          >
            Старт камера
          </button>
        )}
      </div>
      {status === "error" && <div className="status-note error">{error}</div>}

      {state === "countdown" && (
        <div className="countdown">Запись через {countdown}…</div>
      )}
      {state === "recording" && (
        <div className="recording-indicator">
          Запись… {framesCollected}/{WINDOW_FRAMES}
        </div>
      )}
      {state === "saving" && <div className="status-note">Сохранение…</div>}
      {message && <div className="status-note">{message}</div>}

      <div className="gesture-grid">
        {GESTURES.map((g, i) => (
          <button
            key={g.kk}
            className={selected === i ? "gesture-cell selected" : "gesture-cell"}
            onClick={() => void beginRecording(i)}
            disabled={status !== "ready" || state !== "idle"}
          >
            <span className="gesture-cell-kk">{g.kk}</span>
            <span className="gesture-cell-ru">{g.ru}</span>
            <span className="gesture-cell-count">
              {counts[i]}/{TARGET_REPEATS}
            </span>
          </button>
        ))}
      </div>

      <div className="dataset-actions">
        <button
          className="btn"
          onClick={() => void exportJson()}
          disabled={exporting || totalSaved === 0}
        >
          {exporting
            ? `Экспорт… ${exportProgress.done}/${exportProgress.total}`
            : "Экспорт JSON"}
        </button>
        <button
          className="btn danger"
          onClick={() => void clearAll()}
          disabled={totalSaved === 0}
        >
          Очистить
        </button>
      </div>
      <div className="status-note muted">Всего записей: {totalSaved}</div>
    </div>
  );
}
