import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BrainCircuit,
  Camera,
  CameraOff,
  FlipHorizontal2,
  Hand,
  Loader2,
  Zap,
} from "lucide-react";
import {
  useHandTracking,
  type NormalizedFrameEvent,
} from "../hooks/useHandTracking";
import { useClassifier } from "../hooks/useClassifier";
import { drawSkeleton } from "../lib/skeleton";
import { percentile } from "../lib/metrics";
import { cn } from "../lib/cn";
import { CameraView } from "./CameraView";
import { GestureResult } from "./GestureResult";
import { GestureHistory } from "./GestureHistory";
import { Button } from "./ui/Button";
import { ErrorCard } from "./ui/ErrorCard";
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
      drawSkeleton(canvasRef.current, hand.landmarks);
      const res = classifier.pushFrame(normalized);
      if (res?.smooth) {
        setHistory((prev) => [...prev, res.smooth as SmoothResult].slice(-5));
      }
    },
    [classifier.pushFrame],
  );

  const { videoRef, status, error, start, stop, flipCamera, hasMultipleCameras } =
    useHandTracking({ onFrame: handleFrame });

  useEffect(() => {
    void classifier.load();
    return () => classifier.reset();
  }, [classifier.load, classifier.reset]);

  const sorted = [...classifier.latencies].sort((a, b) => a - b);
  const p50 = percentile(sorted, 50);
  const p95 = percentile(sorted, 95);
  const ready = status === "ready";

  return (
    <div className="space-y-5">
      <CameraView videoRef={videoRef} canvasRef={canvasRef}>
        {/* HUD: сетка и уголки фокуса */}
        <div className="pointer-events-none absolute inset-0 hud-grid opacity-30" />
        <div className="pointer-events-none absolute inset-4 sm:inset-5">
          <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-xl border-l-2 border-t-2 border-emerald-400/60" />
          <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-xl border-r-2 border-t-2 border-emerald-400/60" />
          <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-emerald-400/60" />
          <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-xl border-b-2 border-r-2 border-emerald-400/60" />
        </div>

        <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-300 backdrop-blur-md">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              ready ? "bg-emerald-400 animate-pulse-soft" : "bg-zinc-500",
            )}
          />
          {ready ? "Live" : status === "loading" ? "Запуск" : "Офлайн"}
        </div>

        <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] text-zinc-400 backdrop-blur-md">
          <BrainCircuit size={12} />
          {classifier.status === "ready"
            ? "AI ready"
            : classifier.status === "loading"
              ? `${Math.round(classifier.progress * 100)}%`
              : classifier.status === "error"
                ? "No model"
                : "AI"}
        </div>

        {classifier.status === "loading" && (
          <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
            <motion.div
              className="h-full origin-left bg-emerald-400"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: classifier.progress }}
              transition={{ ease: "easeOut", duration: 0.3 }}
            />
          </div>
        )}

        {/* Оверлей камеры: выключена / запуск / ошибка */}
        {!ready && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/60 px-6 text-center backdrop-blur-sm">
            {status === "loading" ? (
              <>
                <Loader2 size={26} className="animate-spin text-emerald-400" />
                <p className="text-sm text-zinc-300">Запускаем камеру и MediaPipe…</p>
              </>
            ) : status === "error" ? (
              <>
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-300">
                  <AlertTriangle size={20} />
                </span>
                <p className="max-w-xs text-sm text-zinc-300">
                  Камера недоступна. Разрешите доступ в браузере и попробуйте снова.
                </p>
                <Button size="sm" variant="secondary" onClick={() => void start()}>
                  Повторить
                </Button>
              </>
            ) : (
              <>
                <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/5 text-zinc-400">
                  <CameraOff size={22} />
                </span>
                <p className="text-sm text-zinc-400">Камера выключена</p>
                <Button size="sm" onClick={() => void start()}>
                  <Camera size={15} />
                  Включить камеру
                </Button>
              </>
            )}
          </div>
        )}

        {/* Подписи HUD снизу */}
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <Hand size={12} className="text-emerald-400/80" />
            21 точка · 30 fps
          </span>
          {classifier.latencies.length > 0 && (
            <span className="flex items-center gap-1 rounded-full border border-white/10 bg-zinc-950/50 px-2 py-1 tabular-nums text-zinc-300 backdrop-blur-sm">
              <Zap size={10} className="text-emerald-400" />
              {p50.toFixed(0)} мс
            </span>
          )}
        </div>
      </CameraView>

      {status === "error" && error && (
        <ErrorCard
          title="Камера недоступна"
          message="Проверьте разрешение на камеру и попробуйте ещё раз."
          details={error}
          onRetry={() => void start()}
          retryLabel="Включить камеру"
        />
      )}

      {classifier.status === "error" && (
        <ErrorCard
          title="Модель распознавания не загружена"
          message="Положите model.json и веса в папку public/models/best/ — затем нажмите «Повторить»."
          details={classifier.error}
          onRetry={() => void classifier.load()}
        />
      )}

      <GestureResult result={classifier.result} probabilities={classifier.probabilities} />
      <GestureHistory history={history} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {ready ? (
            <Button variant="secondary" onClick={stop}>
              <CameraOff size={15} />
              Остановить камеру
            </Button>
          ) : (
            <Button onClick={() => void start()} disabled={status === "loading"}>
              <Camera size={15} />
              Включить камеру
            </Button>
          )}
          {hasMultipleCameras && ready && (
            <Button variant="ghost" onClick={flipCamera} aria-label="Переключить камеру">
              <FlipHorizontal2 size={16} />
            </Button>
          )}
        </div>

        {classifier.latencies.length > 0 && (
          <p className="font-mono text-[11px] text-zinc-600">
            latency p50 {p50.toFixed(1)} мс · p95 {p95.toFixed(1)} мс · замеров{" "}
            {classifier.latencies.length}
          </p>
        )}
      </div>
    </div>
  );
}
