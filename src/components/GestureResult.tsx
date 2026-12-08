import { AnimatePresence, motion } from "framer-motion";
import { ScanLine } from "lucide-react";
import { GESTURES, CONFIDENCE_THRESHOLD } from "../config/constants";
import { cn } from "../lib/cn";
import type { SmoothResult } from "../lib/smoothing";

interface GestureResultProps {
  result: SmoothResult | null;
  probabilities: number[];
}

/**
 * Главный результат: огромный жест по центру + тонкая полоса уверенности.
 * Полоса — градиент rose → amber → emerald, ширина анимируется через scaleX
 * (Framer Motion), без инлайн-стилей.
 */
export function GestureResult({ result, probabilities }: GestureResultProps) {
  const top = probabilities.length > 0 ? Math.max(...probabilities) : 0;
  const topLabel = probabilities.length > 0 ? probabilities.indexOf(top) : -1;

  const label = result ? result.label : topLabel;
  const confidence = result ? result.confidence : top;
  const confident = result !== null;
  const gesture = label >= 0 && label < GESTURES.length ? GESTURES[label] : null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/50 p-6 backdrop-blur-md sm:p-8">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative flex min-h-[9.5rem] flex-col items-center justify-center text-center">
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.3em] text-zinc-500">
          <ScanLine size={12} />
          {confident ? "Распознано" : "Предположение"}
        </span>

        <AnimatePresence mode="wait">
          {gesture ? (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
              transition={{ duration: 0.28, ease: "easeOut" }}
              className="mt-2"
            >
              <h2
                className={cn(
                  "text-balance text-5xl font-semibold tracking-tight sm:text-7xl",
                  confident ? "text-white" : "text-zinc-600",
                )}
              >
                {gesture.kk}
              </h2>
              <p
                className={cn(
                  "mt-1 text-base sm:text-lg",
                  confident ? "text-emerald-300" : "text-zinc-600",
                )}
              >
                {gesture.ru}
              </p>
            </motion.div>
          ) : (
            <motion.p
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-3xl font-light tracking-tight text-zinc-600 sm:text-4xl"
            >
              покажите жест
            </motion.p>
          )}
        </AnimatePresence>

        {!confident && gesture && (
          <p className="mt-3 text-xs text-zinc-500">
            Уверенность ниже {Math.round(CONFIDENCE_THRESHOLD * 100)}% — держите руку ближе
          </p>
        )}
      </div>

      <div className="relative mt-6">
        <div className="mb-2 flex items-baseline justify-between text-[11px] uppercase tracking-wider">
          <span className="text-zinc-500">Уверенность</span>
          <span className="tabular-nums text-zinc-300">{Math.round(confidence * 100)}%</span>
        </div>

        <div
          className="relative h-1.5 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(confidence * 100)}
          aria-label="Уверенность распознавания"
        >
          <motion.div
            className="h-full origin-left rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400"
            initial={false}
            animate={{ scaleX: confidence }}
            transition={{ type: "spring", stiffness: 180, damping: 28 }}
          />
          {/* отметка рабочего порога 70% */}
          <span className="absolute left-[70%] top-0 h-full w-px bg-white/30" />
        </div>
      </div>
    </section>
  );
}
