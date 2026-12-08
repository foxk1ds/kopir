import { Link } from "react-router-dom";
import { Hand } from "lucide-react";
import { cn } from "../../lib/cn";

interface LogoProps {
  className?: string;
  /** Скрыть подпись QolBelgisi на узких экранах */
  compact?: boolean;
}

/** Логотип Köpir: изумрудный знак + словесная марка. */
export function Logo({ className, compact }: LogoProps) {
  return (
    <Link
      to="/"
      className={cn("group inline-flex items-center gap-3", className)}
      aria-label="Köpir — на главную"
    >
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-600 text-zinc-950 shadow-glow-sm transition-transform duration-300 group-hover:scale-105">
        <Hand size={20} strokeWidth={2.2} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-semibold tracking-tight text-white">Köpir</span>
        {!compact && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.24em] text-zinc-500">
            QolBelgisi
          </span>
        )}
      </span>
    </Link>
  );
}
