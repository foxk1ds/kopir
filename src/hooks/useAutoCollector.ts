import { useCallback, useEffect, useRef, useState } from "react";
import type { NormalizedFrameEvent } from "./useHandTracking";
import { addSample, ensureSession } from "../db/datasetRepo";
import { GESTURES, TARGET_REPEATS, WINDOW_FRAMES } from "../config/constants";
import type { Handedness, Landmark, Sample } from "../types/gestures";

export type AutoPhase =
  | "idle"
  | "wait_hand"
  | "wait_stable"
  | "recording"
  | "saving"
  | "cooldown"
  | "paused"
  | "done"
  | "error";

// Порог стабильности: 2% кадра. Дрожание MediaPipe в покое ~0.3–0.8%,
// осознанное ведение руки — больше 3%, поэтому 2% их разделяет.
const CENTROID_STD_MAX = 0.02;
const STABLE_FRAMES = 15; // окно наблюдения ≈0.5 с при 30 fps
const STABLE_CONFIRM = 5; // ещё 5 кадров подтверждения, чтобы не поймать микро-паузу
const RECORD_TIMEOUT_MS = 2500; // 30 кадров должны уложиться в 2.5 с (>=12 fps)
const HAND_LOST_MS = 800; // рука пропала из кадров дольше — окно бракуем
const COOLDOWN_MS = 1000; // пауза между повторами, чтобы сменить позу
const REJECT_COOLDOWN_MS = 800;
const MAX_STEP = 0.12; // >12% кадра за кадр — движение смазано
const CONF_MIN = 0.7; // тот же порог, что CONFIDENCE_THRESHOLD в проекте

interface Point {
  x: number;
  y: number;
}

interface RecFrame extends Point {
  frame: Float32Array;
  t: number;
  conf: number;
  handedness: Handedness;
}

interface AutoCollectorOptions {
  gesture: number;
  initialSaved: number;
  onSaved?: (gesture: number, saved: number) => void;
  onRejected?: (reason: string) => void;
  onComplete?: (gesture: number) => void;
}

function centroidOf(landmarks: Landmark[]): Point {
  let x = 0;
  let y = 0;
  for (const p of landmarks) {
    x += p.x;
    y += p.y;
  }
  return { x: x / landmarks.length, y: y / landmarks.length };
}

/** Совокупное СКО центроида по двум осям (в долях кадра). */
function centroidSpread(points: ReadonlyArray<Point>): number {
  const n = points.length;
  if (n === 0) return 0;
  let mx = 0;
  let my = 0;
  for (const p of points) {
    mx += p.x;
    my += p.y;
  }
  mx /= n;
  my /= n;

  let vx = 0;
  let vy = 0;
  for (const p of points) {
    vx += (p.x - mx) ** 2;
    vy += (p.y - my) ** 2;
  }
  return Math.sqrt(vx / n + vy / n);
}

function meanConfidence(items: RecFrame[]): number {
  // MediaPipe tasks-vision не отдаёт per-frame presence score — используем
  // handednessScore; нулевые значения (нет данных) не штрафуют сэмпл.
  const scores = items.map((i) => i.conf).filter((c) => c > 0);
  if (scores.length === 0) return 1;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

function maxFrameStep(items: RecFrame[]): number {
  let max = 0;
  for (let i = 1; i < items.length; i++) {
    const dx = items[i].x - items[i - 1].x;
    const dy = items[i].y - items[i - 1].y;
    max = Math.max(max, Math.hypot(dx, dy));
  }
  return max;
}

function validateWindow(items: RecFrame[]): string | null {
  if (items.length !== WINDOW_FRAMES) return "Окно не собрано полностью";
  const duration = items[items.length - 1].t - items[0].t;
  if (duration > RECORD_TIMEOUT_MS) return "Слишком медленно — проверьте освещение";
  if (meanConfidence(items) < CONF_MIN) return "Низкая уверенность детекции руки";
  if (maxFrameStep(items) > MAX_STEP) return "Слишком быстрое движение — жест смазан";
  return null;
}

/**
 * Авто-сбор одного жеста: ждёт руку, проверяет стабильность 15 кадров,
 * пишет окно из 30 кадров, валидирует и сохраняет. Пауза и переход
 * к следующему жесту — через колбэк onComplete.
 */
export function useAutoCollector(options: AutoCollectorOptions) {
  const [phase, setPhaseState] = useState<AutoPhase>("idle");
  const [frames, setFramesState] = useState(0);
  const [saved, setSavedState] = useState(options.initialSaved);
  const [lastReject, setLastReject] = useState<string | null>(null);

  const phaseRef = useRef<AutoPhase>("idle");
  const gestureRef = useRef(options.gesture);
  const savedRef = useRef(options.initialSaved);
  const centroidsRef = useRef<Point[]>([]);
  const stableConfirmRef = useRef(0);
  const recFramesRef = useRef<RecFrame[]>([]);
  const recStartRef = useRef(0);
  const lastFrameAtRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const onSavedRef = useRef(options.onSaved);
  const onRejectedRef = useRef(options.onRejected);
  const onCompleteRef = useRef(options.onComplete);

  useEffect(() => {
    onSavedRef.current = options.onSaved;
    onRejectedRef.current = options.onRejected;
    onCompleteRef.current = options.onComplete;
  }, [options.onSaved, options.onRejected, options.onComplete]);

  const setPhase = useCallback((next: AutoPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetBuffers = useCallback(() => {
    centroidsRef.current = [];
    recFramesRef.current = [];
    stableConfirmRef.current = 0;
    setFramesState(0);
  }, []);

  const goCooldown = useCallback(
    (ms: number) => {
      clearTimer();
      resetBuffers();
      setPhase("cooldown");
      timerRef.current = window.setTimeout(() => setPhase("wait_hand"), ms);
    },
    [clearTimer, resetBuffers, setPhase],
  );

  const reject = useCallback(
    (reason: string) => {
      setLastReject(reason);
      onRejectedRef.current?.(reason);
      goCooldown(REJECT_COOLDOWN_MS);
    },
    [goCooldown],
  );

  const beginRecording = useCallback(() => {
    resetBuffers();
    recStartRef.current = performance.now();
    lastFrameAtRef.current = performance.now();
    setPhase("recording");
  }, [resetBuffers, setPhase]);

  const finalize = useCallback(async () => {
    if (phaseRef.current !== "recording") return;
    const items = recFramesRef.current.slice();
    if (items.length < WINDOW_FRAMES) return;

    setPhase("saving");
    const reason = validateWindow(items);
    if (reason) {
      reject(reason);
      return;
    }

    const gi = gestureRef.current;
    const quality = Math.max(
      0,
      Math.min(1, Math.exp(-centroidSpread(items) / 0.05) * meanConfidence(items)),
    );

    try {
      const sessionId = await ensureSession(GESTURES[gi].kk, gi, TARGET_REPEATS);
      const sample: Sample = {
        sessionId,
        gesture: GESTURES[gi].kk,
        label: gi,
        frames: items.map((i) => Array.from(i.frame)),
        meta: {
          handedness: items[0].handedness,
          durationMs: Math.round(items[items.length - 1].t - items[0].t),
          recordedAt: Date.now(),
          source: "auto",
          qualityScore: Number(quality.toFixed(3)),
        },
        valid: true,
      };
      await addSample(sample);

      const next = savedRef.current + 1;
      savedRef.current = next;
      setSavedState(next);
      onSavedRef.current?.(gi, next);

      if (next >= TARGET_REPEATS) {
        setPhase("done");
        onCompleteRef.current?.(gi);
      } else {
        goCooldown(COOLDOWN_MS);
      }
    } catch {
      const message = "Не удалось сохранить сэмпл";
      setLastReject(message);
      onRejectedRef.current?.(message);
      clearTimer();
      resetBuffers();
      setPhase("error");
    }
  }, [clearTimer, goCooldown, reject, resetBuffers, setPhase]);

  const handleFrame = useCallback(
    ({ hand, normalized }: NormalizedFrameEvent) => {
      const now = performance.now();
      lastFrameAtRef.current = now;
      const current = phaseRef.current;

      if (
        current === "idle" ||
        current === "paused" ||
        current === "saving" ||
        current === "cooldown" ||
        current === "done" ||
        current === "error"
      ) {
        return;
      }

      const point = centroidOf(hand.landmarks);
      const points = centroidsRef.current;
      points.push(point);
      if (points.length > STABLE_FRAMES) {
        points.shift();
      }

      if (current === "wait_hand") {
        stableConfirmRef.current = 0;
        setPhase("wait_stable");
        return;
      }

      if (current === "wait_stable") {
        if (points.length < STABLE_FRAMES) return;
        if (centroidSpread(points) < CENTROID_STD_MAX) {
          stableConfirmRef.current += 1;
          if (stableConfirmRef.current >= STABLE_CONFIRM) {
            beginRecording();
          }
        } else {
          stableConfirmRef.current = 0;
        }
        return;
      }

      if (current === "recording") {
        recFramesRef.current.push({
          frame: normalized,
          t: now,
          conf: hand.handednessScore,
          x: point.x,
          y: point.y,
          handedness: hand.handedness,
        });
        setFramesState(recFramesRef.current.length);
        if (recFramesRef.current.length >= WINDOW_FRAMES) {
          void finalize();
        }
      }
    },
    [beginRecording, finalize, setPhase],
  );

  const start = useCallback(() => {
    clearTimer();
    resetBuffers();
    setLastReject(null);
    savedRef.current = options.initialSaved;
    setSavedState(options.initialSaved);
    setPhase("wait_hand");
  }, [clearTimer, options.initialSaved, resetBuffers, setPhase]);

  const pause = useCallback(() => {
    const current = phaseRef.current;
    if (current === "idle" || current === "done" || current === "saving") return;
    clearTimer();
    resetBuffers();
    setPhase("paused");
  }, [clearTimer, resetBuffers, setPhase]);

  const resume = useCallback(() => {
    if (phaseRef.current !== "paused") return;
    resetBuffers();
    setPhase("wait_hand");
  }, [resetBuffers, setPhase]);

  const stop = useCallback(() => {
    clearTimer();
    resetBuffers();
    setLastReject(null);
    setPhase("idle");
  }, [clearTimer, resetBuffers, setPhase]);

  // Смена жеста во время работы: подхватываем счётчик и продолжаем без остановки
  useEffect(() => {
    const changed = gestureRef.current !== options.gesture;
    gestureRef.current = options.gesture;

    if (!changed && phaseRef.current !== "idle") return;

    savedRef.current = options.initialSaved;
    setSavedState(options.initialSaved);

    if (changed && phaseRef.current !== "idle" && phaseRef.current !== "error") {
      resetBuffers();
      setPhase("wait_hand");
    }
  }, [options.gesture, options.initialSaved, resetBuffers, setPhase]);

  // Сторож записи: рука пропала или окно набирается слишком долго
  useEffect(() => {
    if (phase !== "recording") return;

    const id = window.setInterval(() => {
      if (phaseRef.current !== "recording") return;
      const now = performance.now();
      if (now - lastFrameAtRef.current > HAND_LOST_MS) {
        reject("Рука ушла из кадра");
      } else if (now - recStartRef.current > RECORD_TIMEOUT_MS) {
        reject("Слишком медленно — проверьте освещение");
      }
    }, 200);

    return () => window.clearInterval(id);
  }, [phase, reject]);

  // Чистка таймера при размонтировании
  useEffect(() => () => clearTimer(), [clearTimer]);

  return {
    phase,
    frames,
    saved,
    lastReject,
    handleFrame,
    start,
    pause,
    resume,
    stop,
  };
}
