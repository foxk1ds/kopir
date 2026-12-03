import { useCallback, useEffect, useRef, useState } from "react";
import { HandTracker } from "../ml/handTracker";
import { normalizeLandmarks } from "../lib/normalization";
import {
  getUserStream,
  listVideoDevices,
  type FacingMode,
} from "../utils/camera";
import { WASM_PATH, HAND_MODEL_PATH } from "../config/constants";
import type { HandFrame, LoadStatus } from "../types/gestures";

export interface NormalizedFrameEvent {
  hand: HandFrame; // сырые 21 точки (для отрисовки скелета)
  normalized: Float32Array; // 63 нормализованных числа (для модели)
}

interface UseHandTrackingOptions {
  onFrame?: (event: NormalizedFrameEvent) => void;
}

/**
 * Хук камеры + MediaPipe Hands.
 *
 * Использует requestVideoFrameCallback (rVFC), а не requestAnimationFrame:
 * rVFC срабатывает ровно один раз на каждый реально отрисованный кадр видео,
 * поэтому мы не детектируем один и тот же кадр дважды и не тратим CPU впустую
 * (rAF крутится по частоте дисплея, даже если новый кадр видео ещё не пришёл).
 */
export function useHandTracking(options: UseHandTrackingOptions = {}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const trackerRef = useRef<HandTracker | null>(null);
  const rvfcHandleRef = useRef<number | null>(null);
  const genRef = useRef(0); // поколение цикла: защита от гонки при перезапуске
  const onFrameRef = useRef(options.onFrame);

  const [facingMode, setFacingMode] = useState<FacingMode>("user");
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);
  const [status, setStatus] = useState<LoadStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  // Держим свежий onFrame в ref — rVFC-цикл не пересоздаётся при каждом рендере
  useEffect(() => {
    onFrameRef.current = options.onFrame;
  }, [options.onFrame]);

  // Внутренняя очистка ресурсов без смены статуса
  const teardown = useCallback(() => {
    genRef.current += 1; // инвалидируем текущий rVFC-цикл
    if (rvfcHandleRef.current !== null && videoRef.current) {
      videoRef.current.cancelVideoFrameCallback(rvfcHandleRef.current);
      rvfcHandleRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    trackerRef.current?.close();
    trackerRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stop = useCallback(() => {
    teardown();
    setStatus("idle");
  }, [teardown]);

  const start = useCallback(
    async (mode: FacingMode) => {
      teardown(); // на случай повторного старта
      setError(null);
      setStatus("loading");
      try {
        const stream = await getUserStream(mode);
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          throw new Error("Видеоэлемент не смонтирован.");
        }

        video.srcObject = stream;
        video.muted = true; // autoplay разрешён только без звука
        video.playsInline = true; // iOS: не разворачивать на весь экран
        await video.play();

        const tracker = new HandTracker();
        await tracker.init(WASM_PATH, HAND_MODEL_PATH);
        trackerRef.current = tracker;

        // rVFC-цикл. gen фиксирует поколение: если teardown сменил gen, цикл гасится.
        const gen = genRef.current;
        const loop = (now: number) => {
          if (genRef.current !== gen) {
            return; // цикл устарел — не планируем следующий кадр
          }
          if (video.readyState >= 2) {
            const hand = tracker.detect(video, now);
            if (hand) {
              const normalized = normalizeLandmarks(hand.landmarks);
              if (normalized) {
                onFrameRef.current?.({ hand, normalized });
              }
            }
          }
          rvfcHandleRef.current = video.requestVideoFrameCallback(loop);
        };
        rvfcHandleRef.current = video.requestVideoFrameCallback(loop);
        setStatus("ready");
      } catch (err) {
        teardown();
        setStatus("error");
        setError(
          err instanceof Error ? err.message : "Неизвестная ошибка камеры.",
        );
      }
    },
    [teardown],
  );

  const startCurrent = useCallback(
    () => start(facingMode),
    [start, facingMode],
  );

  const flipCamera = useCallback(() => {
    const newMode: FacingMode =
      facingMode === "user" ? "environment" : "user";
    setFacingMode(newMode);
    void start(newMode);
  }, [facingMode, start]);

  // Очистка ресурсов при размонтировании компонента
  useEffect(() => teardown, [teardown]);

  // Проверяем наличие второй камеры (для показа кнопки переключения)
  useEffect(() => {
    let alive = true;
    listVideoDevices()
      .then((devices) => {
        if (alive) setHasMultipleCameras(devices.length > 1);
      })
      .catch(() => {
        if (alive) setHasMultipleCameras(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return {
    videoRef,
    status,
    error,
    start: startCurrent,
    stop,
    flipCamera,
    hasMultipleCameras,
  };
}
