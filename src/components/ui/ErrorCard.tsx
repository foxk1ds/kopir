import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "./Button";

interface ErrorCardProps {
  title: string;
  message: string;
  details?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
}

/**
 * Премиальная карточка ошибки: стекло, мягкое красное свечение, иконка.
 * Технический текст (например, «Failed to parse model JSON») спрятан в details.
 */
export function ErrorCard({
  title,
  message,
  details,
  onRetry,
  retryLabel = "Повторить",
}: ErrorCardProps) {
  return (
    <div
      role="alert"
      className="relative overflow-hidden rounded-2xl border border-rose-500/20 bg-rose-950/20 p-4 shadow-[0_0_60px_-24px_rgba(244,63,94,0.65)] backdrop-blur-md"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-rose-500/10 blur-2xl" />

      <div className="relative flex gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-300">
          <AlertTriangle size={18} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-rose-100">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-rose-200/70">{message}</p>

          {details && (
            <details className="mt-2">
              <summary className="cursor-pointer select-none text-[11px] uppercase tracking-wider text-rose-300/40 transition-colors hover:text-rose-300/70">
                Технические детали
              </summary>
              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-rose-200/40">
                {details}
              </pre>
            </details>
          )}

          {onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry} className="mt-3">
              <RotateCw size={13} />
              {retryLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
