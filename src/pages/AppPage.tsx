import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Database, ScanLine, ShieldCheck } from "lucide-react";
import { RecognitionView } from "../components/RecognitionView";
import { DatasetCollector } from "../components/DatasetCollector";
import { OfflineBanner } from "../components/OfflineBanner";
import { Background } from "../components/layout/Background";
import { Logo } from "../components/layout/Logo";
import { cn } from "../lib/cn";

const TABS = [
  { id: "recognize", label: "Распознавание", icon: ScanLine },
  { id: "collect", label: "Сбор датасета", icon: Database },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Рабочая зона продукта: шапка, вкладки с анимированной подложкой, экраны. */
export function AppPage() {
  const [tab, setTab] = useState<TabId>("recognize");

  return (
    <div className="relative min-h-screen">
      <Background />
      <OfflineBanner />

      <header className="sticky top-0 z-50 border-b border-white/5 bg-zinc-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo />

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white sm:inline-flex"
            >
              <ArrowLeft size={14} />
              На главную
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-emerald-300">
              <ShieldCheck size={11} />
              On-device
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex w-full rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-md sm:w-fit">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                aria-pressed={active}
                className={cn(
                  "relative flex-1 rounded-xl px-4 py-2 text-sm font-medium transition-colors sm:flex-none",
                  active ? "text-white" : "text-zinc-500 hover:text-zinc-200",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="app-tab-pill"
                    className="absolute inset-0 rounded-xl bg-emerald-400/15 ring-1 ring-emerald-400/20"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative z-10 flex items-center justify-center gap-2">
                  <Icon size={15} />
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              {tab === "recognize" ? <RecognitionView /> : <DatasetCollector />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-8 pt-4 sm:px-6">
        <p className="text-center text-[11px] text-zinc-600">
          Köpir · модель, камера и датасет остаются на этом устройстве
        </p>
      </footer>
    </div>
  );
}