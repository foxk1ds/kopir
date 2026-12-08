import { AlertTriangle, Pause, Play, SkipForward, Square } from "lucide-react";
import { motion } from "framer-motion";
import { TARGET_REPEATS, WINDOW_FRAMES } from "../../config/constants";
import { cn } from "../../lib/cn";
import type { AutoPhase } from "../../hooks/useAutoCollector";
import { Button } from "../ui/Button";
import { ProgressRing } from "../ui/ProgressRing";

interface AutoCollectPanelProps {
  phase: AutoPhase;
  frames: number;
  saved: number;
  lastReject: string | null;
  gesture: { kk: string; ru: string };
  cameraReady: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSkip: () => void;
}

type Tone = "idle" | "wait" | "active" | "ok" | "error";

const PHASE_META: Record<AutoPhase, { label: string; hint: string; tone: Tone }> = {
  idle: {
    label: "Готов к запуску",
    hint: "Нажмите «Старт» и покажите жест перед камерой.",
    tone: "idle",
  },
  wait_hand: {
    label: "Ждём руку",
    hint: "Покажите ладонь в кадре — сбор начнётся автоматически.",
    tone: "wait",
  },
  wait_stable: {
    label: "Держите жест",
    hint: "Замрите на полсекунды, система начнёт запись окна.",
    tone: "wait",
  },
  recording: {
    label: "Запись окна",
    hint: "Держите жест — идёт набор 30 кадров.",
    tone: "active",
  },
  saving: {
    label: "Сохраняем",
    hint: "Записываем сэмпл в локальную базу.",
    tone: "active",
  },
  cooldown: {
    label: "Пауза",
    hint: "Смените позу для следующего повтора.",
    tone: "idle",
  },
  paused: {
    label: "Сбор на паузе",
    hint: "Продолжите, когда будете готовы.",
    tone: "idle",
  },
  done: {
    label: "Жест собран",
    hint: "40 из 40 — переходим к следующему жесту.",
    tone: "ok",
  },
  error: {
    label: "Ошибка",
    hint: "Проверьте камеру и нажмите «Продолжить».",
    tone: "error",
  },
};

const DOT: Record<Tone, string> = {
  idle: "bg-zinc-500",
  wait: "bg-amber-400",
  active: "bg-emerald-400",
  ok: "bg-emerald-400",
  error: "bg-rose-400",
};

const PILL: Record<Tone, string> = {
  idle: "border-white/10 bg-white/5 text-zinc-300",
  wait: "border-amber-400/20 bg-amber-400/10 text-amber-200",
  active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  ok: "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",
  error: "border-rose-400/20 bg-rose-400/10 text-rose-200",
};

/** Панель авто-сбора: состояние, окно 30 кадров, прогресс и управление. */
export function AutoCollectPanel({
  phase,
  frames,
  saved,
  lastReject,
  gesture,
  cameraReady,
  onStart,
  onPause,
  onResume,
  onStop,
  onSkip,
}: AutoCollectPanelProps) {
  const meta = PHASE_META[phase];
  const active = meta.tone === "active" || meta.tone === "wait";
  const running =
    phase !== "idle" && phase !== "paused" && phase !== "done" && phase !== "error";
  const paused = phase === "paused";
  const idle = phase === "idle";

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-5 backdrop-blur-md">
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-zinc-500">
            Авто-сбор
          </p>
          <h3 className="mt-1 text-lg font-semibold text-white">
            {gesture.kk}
            <span className="ml-2 text-sm font-normal text-zinc-500">{gesture.ru}</span>
          </h3>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium",
            PILL[meta.tone],
          )}
        >
          <span className="relative flex h-2 w-2">
            {active && (
              <span
                className={cn(
                  "absolute inline-flex h-full w-full animate-ping rounded-full opacity-60",
                  DOT[meta.tone],
                )}
              />
            )}
            <span className={cn("relative inline-flex h-2 w-2 rounded-full", DOT[meta.tone])} />
          </span>
          {phase === "recording" ? `${meta.label} · ${frames}/${WINDOW_FRAMES}` : meta.label}
        </span>
      </div>

      <div className="relative mt-4 flex items-center gap-4">
        <ProgressRing value={saved} total={TARGET_REPEATS} ariaLabel={`Годных сэмплов: ${saved} из ${TARGET_REPEATS}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-zinc-400">Годных сэмплов</span>
            <span className="tabular-nums text-zinc-200">
              {saved}
              <span className="text-zinc-500"> / {TARGET_REPEATS}</span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left rounded-full bg-gradient-to-r from-emerald-500 to-teal-300"
              initial={false}
              animate={{ scaleX: Math.min(1, saved / TARGET_REPEATS) }}
              transition={{ type: "spring", stiffness: 180, damping: 28 }}
            />
          </div>
        </div>
      </div>

      {/* 30 сегментов окна: видно, сколько кадров уже записано */}
      <div className="relative mt-4 flex gap-[3px]" aria-hidden>
        {Array.from({ length: WINDOW_FRAMES }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-150",
              i < frames ? "bg-emerald-400" : "bg-white/10",
            )}
          />
        ))}
      </div>

      <p className="relative mt-3 text-xs leading-relaxed text-zinc-500">{meta.hint}</p>

      {lastReject && (
        <p className="relative mt-2 flex items-start gap-2 rounded-xl border border-rose-500/15 bg-rose-500/[0.06] px-3 py-2 text-xs text-rose-200/80">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-rose-300" />
          {lastReject}
        </p>
      )}

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        {idle || phase === "done" || phase === "error" ? (
          <Button onClick={onStart} className="flex-1 sm:flex-none">
            <Play size={15} />
            Старт авто-сбора
          </Button>
        ) : paused ? (
          <Button onClick={onResume} className="flex-1 sm:flex-none">
            <Play size={15} />
            Продолжить
          </Button>
        ) : (
          <Button variant="secondary" onClick={onPause} className="flex-1 sm:flex-none">
            <Pause size={15} />
            Пауза
          </Button>
        )}

        <Button variant="ghost" size="md" onClick={onSkip} disabled={idle}>
          <SkipForward size={15} />
          Пропустить жест
        </Button>

        {running && (
          <Button
            variant="ghost"
            size="md"
            onClick={onStop}
            className="ml-auto text-zinc-500"
            aria-label="Остановить авто-сбор"
          >
            <Square size={13} />
          </Button>
        )}
      </div>

      {!cameraReady && phase !== "idle" && (
        <p className="relative mt-2 text-[11px] text-amber-300/70">
          Камера ещё не готова — ждём запуск.
        </p>
      )}
    </section>
  );
}
