import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { Toast, ToastKind } from "../../hooks/useToasts";
import { cn } from "../../lib/cn";

const ICONS: Record<ToastKind, typeof CheckCircle2> = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
};

const ACCENT: Record<ToastKind, string> = {
  success: "text-emerald-300 border-emerald-400/20 bg-emerald-500/10",
  error: "text-rose-300 border-rose-400/20 bg-rose-500/10",
  info: "text-sky-300 border-sky-400/20 bg-sky-500/10",
};

interface ToastStackProps {
  toasts: Toast[];
  onDismiss: (id: number) => void;
}

/** Стек всплывающих уведомлений: стекло, иконка по типу, авто-уход. */
export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <ul className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-stretch gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-96">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = ICONS[toast.kind];
          return (
            <motion.li
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3.5 shadow-2xl backdrop-blur-xl"
            >
              <span
                className={cn(
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border",
                  ACCENT[toast.kind],
                )}
              >
                <Icon size={16} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-100">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Закрыть уведомление"
                className="mt-0.5 rounded-md p-1 text-zinc-500 transition-colors hover:bg-white/5 hover:text-zinc-200"
              >
                <X size={14} />
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
