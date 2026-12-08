import { motion } from "framer-motion";
import { Hand } from "lucide-react";
import { ProgressRing } from "../ui/ProgressRing";
import { cn } from "../../lib/cn";

interface GestureCardProps {
  index: number;
  kk: string;
  ru: string;
  count: number;
  total: number;
  selected: boolean;
  onSelect: (index: number) => void;
}

/** Карточка жеста: иконка, название на каз/рус и кольцо прогресса 0..40. */
export function GestureCard({
  index,
  kk,
  ru,
  count,
  total,
  selected,
  onSelect,
}: GestureCardProps) {
  const complete = count >= total;

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(index)}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      className={cn(
        "group relative rounded-2xl border p-3.5 text-left transition-colors duration-200",
        selected
          ? "border-emerald-400/50 bg-emerald-400/[0.07]"
          : "border-white/10 bg-zinc-900/50 hover:border-white/20 hover:bg-zinc-900/70",
      )}
      aria-pressed={selected}
      aria-label={`${kk} — ${count} из ${total}`}
    >
      {selected && (
        <motion.span
          layoutId="gesture-active-ring"
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-emerald-400/60"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      )}

      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-xl border transition-colors",
            selected || complete
              ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border-white/10 bg-white/5 text-zinc-400 group-hover:text-zinc-300",
          )}
        >
          <Hand size={16} />
        </span>
        <ProgressRing value={count} total={total} ariaLabel={`${kk}: ${count} из ${total}`} />
      </div>

      <p className="mt-2.5 truncate text-sm font-semibold text-zinc-100">{kk}</p>
      <p className="truncate text-xs text-zinc-500">{ru}</p>

      {complete && (
        <span className="mt-2 inline-flex items-center rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-300">
          готово
        </span>
      )}
    </motion.button>
  );
}
