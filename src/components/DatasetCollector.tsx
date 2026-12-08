import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Camera, CameraOff, Download, Loader2, Trash2 } from "lucide-react";
import { useHandTracking, type NormalizedFrameEvent } from "../hooks/useHandTracking";
import { useDataset } from "../hooks/useDataset";
import { useAutoCollector } from "../hooks/useAutoCollector";
import { useToasts } from "../hooks/useToasts";
import { drawSkeleton } from "../lib/skeleton";
import { cn } from "../lib/cn";
import { GESTURES, TARGET_REPEATS, WINDOW_FRAMES } from "../config/constants";
import { CameraView } from "./CameraView";
import { GestureCard } from "./dataset/GestureCard";
import { AutoCollectPanel } from "./dataset/AutoCollectPanel";
import { ToastStack } from "./ui/ToastStack";
import { Button } from "./ui/Button";
import { ErrorCard } from "./ui/ErrorCard";

const TARGET_TOTAL = TARGET_REPEATS * GESTURES.length;

/**
 * Сбор датасета: сетка 10 жестов + авто-сбор.
 * Пользователь выбирает жест и показывает его — запись, валидация и
 * переход к следующему жесту происходят без кликов.
 */
export function DatasetCollector() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selected, setSelected] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);

  const { counts, refreshCounts, exportJson, exporting, exportProgress, clearAll } =
    useDataset();
  const { toasts, push, dismiss } = useToasts();

  // Восстанавливаем прогресс из IndexedDB при открытии вкладки
  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  const onSaved = useCallback(
    (gi: number, saved: number) => {
      push("success", "Сэмпл сохранён", `${GESTURES[gi].kk} · ${saved}/${TARGET_REPEATS}`);
      void refreshCounts();
    },
    [push, refreshCounts],
  );

  const onRejected = useCallback(
    (reason: string) => {
      push("error", "Сэмпл отброшен", reason);
    },
    [push],
  );

  const onComplete = useCallback(
    (gi: number) => {
      // counts может ещё не успеть обновиться — подставляем только что закрытый жест
      const actual = counts.map((c, i) => (i === gi ? TARGET_REPEATS : c));
      const next = actual.findIndex((c) => c < TARGET_REPEATS);

      if (next >= 0) {
        setSelected(next);
        push(
          "info",
          `${GESTURES[gi].kk} собрано`,
          `40 из 40 — переходим к «${GESTURES[next].kk}»`,
        );
      } else {
        push("success", "Датасет собран", "Все 10 жестов по 40 сэмплов");
      }
    },
    [counts, push],
  );

  const auto = useAutoCollector({
    gesture: selected,
    initialSaved: counts[selected] ?? 0,
    onSaved,
    onRejected,
    onComplete,
  });

  const handleFrame = useCallback(
    (event: NormalizedFrameEvent) => {
      drawSkeleton(canvasRef.current, event.hand.landmarks);
      auto.handleFrame(event);
    },
    [auto.handleFrame],
  );

  const {
    videoRef,
    status,
    error,
    start: startCamera,
    stop: stopCamera,
    flipCamera,
  } = useHandTracking({ onFrame: handleFrame });

  const handleStart = useCallback(() => {
    // Если текущий жест уже собран — начинаем со следующего неполного
    if ((counts[selected] ?? 0) >= TARGET_REPEATS) {
      const next = counts.findIndex((c) => c < TARGET_REPEATS);
      if (next >= 0) setSelected(next);
    }
    if (status === "idle" || status === "error") {
      void startCamera();
    }
    auto.start();
  }, [auto.start, counts, selected, startCamera, status]);

  const handleResume = useCallback(() => {
    if (status === "idle" || status === "error") {
      void startCamera();
    }
    auto.resume();
  }, [auto.resume, startCamera, status]);

  const handleSkip = useCallback(() => {
    const next = counts.findIndex((c, i) => i !== selected && c < TARGET_REPEATS);
    if (next === -1) {
      push("info", "Пропускать нечего", "Все жесты уже собраны по 40 сэмплов.");
      return;
    }
    setSelected(next);
    push("info", "Жест пропущен", `Переходим к «${GESTURES[next].kk}»`);
  }, [counts, push, selected]);

  const handleClear = useCallback(async () => {
    auto.stop();
    await clearAll();
    setSelected(0);
    setConfirmClear(false);
    push("info", "Датасет очищен", "Все сэмплы удалены с устройства.");
  }, [auto.stop, clearAll, push]);

  const totalSaved = counts.reduce((a, b) => a + b, 0);
  const phase = auto.phase;
  const cameraReady = status === "ready";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-5">
        <CameraView videoRef={videoRef} canvasRef={canvasRef}>
          <div className="pointer-events-none absolute inset-0 hud-grid opacity-25" />
          <div className="pointer-events-none absolute inset-4">
            <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-xl border-l-2 border-t-2 border-emerald-400/50" />
            <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-xl border-r-2 border-t-2 border-emerald-400/50" />
            <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-xl border-b-2 border-l-2 border-emerald-400/50" />
            <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-xl border-b-2 border-r-2 border-emerald-400/50" />
          </div>

          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-300 backdrop-blur-md">
            {phase === "recording" ? (
              <>
                <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-rose-400" />
                <span className="text-rose-200">REC</span>
              </>
            ) : (
              <>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    cameraReady ? "bg-emerald-400" : "bg-zinc-500",
                  )}
                />
                {cameraReady ? "Auto" : status === "loading" ? "Запуск" : "Камера"}
              </>
            )}
          </div>

          {phase === "recording" && (
            <div className="absolute right-4 top-4 rounded-full border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.15em] text-zinc-300 backdrop-blur-md">
              окно {auto.frames}/{WINDOW_FRAMES}
            </div>
          )}

          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-[10px] uppercase tracking-[0.18em] text-zinc-400">
            <span>21 точка · on-device</span>
            <span className="tabular-nums text-zinc-300">
              {totalSaved}/{TARGET_TOTAL}
            </span>
          </div>

          {!cameraReady && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-zinc-950/60 px-6 text-center backdrop-blur-sm">
              {status === "loading" ? (
                <>
                  <Loader2 size={24} className="animate-spin text-emerald-400" />
                  <p className="text-sm text-zinc-300">Запускаем камеру…</p>
                </>
              ) : status === "error" ? (
                <>
                  <span className="grid h-11 w-11 place-items-center rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-300">
                    <AlertTriangle size={20} />
                  </span>
                  <p className="max-w-xs text-sm text-zinc-300">
                    Камера недоступна. Проверьте разрешение браузера.
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void startCamera()}>
                    Повторить
                  </Button>
                </>
              ) : (
                <>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/5 text-zinc-400">
                    <CameraOff size={22} />
                  </span>
                  <p className="max-w-xs text-sm text-zinc-400">
                    Нажмите «Старт авто-сбора» — камера включится вместе со сбором.
                  </p>
                  <Button size="sm" onClick={handleStart}>
                    <Camera size={15} />
                    Включить камеру
                  </Button>
                </>
              )}
            </div>
          )}
        </CameraView>

        {status === "error" && error && (
          <ErrorCard
            title="Камера недоступна"
            message="Разрешите доступ к камере в настройках браузера и попробуйте снова."
            details={error}
            onRetry={() => void startCamera()}
            retryLabel="Включить камеру"
          />
        )}

        <AutoCollectPanel
          phase={phase}
          frames={auto.frames}
          saved={auto.saved}
          lastReject={auto.lastReject}
          gesture={GESTURES[selected]}
          cameraReady={cameraReady}
          onStart={handleStart}
          onPause={auto.pause}
          onResume={handleResume}
          onStop={auto.stop}
          onSkip={handleSkip}
        />

        {cameraReady && (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" onClick={stopCamera}>
              <CameraOff size={14} />
              Выключить камеру
            </Button>
            <Button variant="ghost" size="sm" onClick={flipCamera}>
              Переключить камеру
            </Button>
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-zinc-500">
                Датасет
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-white">
                {totalSaved}
                <span className="text-base font-normal text-zinc-500"> / {TARGET_TOTAL}</span>
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-400">
              10 жестов
            </span>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
              initial={false}
              animate={{ scaleX: Math.min(1, totalSaved / TARGET_TOTAL) }}
              transition={{ type: "spring", stiffness: 160, damping: 28 }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => void exportJson()}
              disabled={exporting || totalSaved === 0}
            >
              <Download size={14} />
              {exporting ? `${exportProgress.done}/${exportProgress.total}` : "Экспорт JSON"}
            </Button>

            {confirmClear ? (
              <div className="flex items-center gap-1">
                <Button size="sm" variant="danger" onClick={() => void handleClear()}>
                  Удалить
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>
                  Отмена
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmClear(true)}
                disabled={totalSaved === 0}
              >
                <Trash2 size={14} />
                Сброс
              </Button>
            )}
          </div>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="text-sm font-medium text-zinc-300">Жесты</h3>
            <span className="text-[11px] text-zinc-500">выберите для записи</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {GESTURES.map((gesture, i) => (
              <GestureCard
                key={gesture.kk}
                index={i}
                kk={gesture.kk}
                ru={gesture.ru}
                count={counts[i] ?? 0}
                total={TARGET_REPEATS}
                selected={selected === i}
                onSelect={setSelected}
              />
            ))}
          </div>
        </section>
      </aside>

      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
