import { motion } from "framer-motion";
import { cn } from "../../lib/cn";

interface ProgressRingProps {
  value: number;
  total: number;
  className?: string;
  ariaLabel?: string;
}

const SIZE = 48;
const STROKE = 4;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Круговой прогресс 0..total (40/40 — полное кольцо).
 * Заливка через strokeDashoffset, анимация — Framer Motion, без инлайн-стилей.
 */
export function ProgressRing({ value, total, className, ariaLabel }: ProgressRingProps) {
  const ratio = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
  const complete = ratio >= 1;

  return (
    <div
      className={cn("relative grid h-12 w-12 shrink-0 place-items-center", className)}
      role="img"
      aria-label={ariaLabel ?? `${value} из ${total}`}
    >
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-white/10"
        />
        <motion.circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          initial={{ strokeDashoffset: CIRCUMFERENCE }}
          animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - ratio) }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={complete ? "stroke-emerald-400" : "stroke-emerald-400/70"}
        />
      </svg>
      <span
        className={cn(
          "absolute text-[11px] font-semibold tabular-nums",
          complete ? "text-emerald-300" : "text-zinc-300",
        )}
      >
        {value}
      </span>
    </div>
  );
}
