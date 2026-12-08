import { AnimatePresence, motion } from "framer-motion";
import { History } from "lucide-react";
import { GESTURES } from "../config/constants";
import type { SmoothResult } from "../lib/smoothing";

interface GestureHistoryProps {
  history: SmoothResult[];
}

/** Последние 5 распознанных жестов — компактные стеклянные чипы. */
export function GestureHistory({ history }: GestureHistoryProps) {
  const last = history.slice(-5).reverse();

  return (
    <section className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
        <History size={12} />
        История
      </span>

      {last.length === 0 ? (
        <span className="text-xs text-zinc-600">пока пусто</span>
      ) : (
        <AnimatePresence initial={false}>
          {last.map((item, i) => {
            const gesture = GESTURES[item.label];
            if (!gesture) return null;
            return (
              <motion.span
                key={`${item.label}-${history.length - i}`}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 backdrop-blur-md"
              >
                <span className="text-zinc-100">{gesture.kk}</span>
                <span className="ml-1.5 tabular-nums text-zinc-500">
                  {Math.round(item.confidence * 100)}%
                </span>
              </motion.span>
            );
          })}
        </AnimatePresence>
      )}
    </section>
  );
}
