import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { WifiOff } from "lucide-react";

/** Индикатор офлайн-режима: стеклянная плашка сверху, плавно появляется. */
export function OfflineBanner() {
  const [online, setOnline] = useState<boolean>(() => navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <AnimatePresence>
      {!online && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="fixed inset-x-3 top-3 z-[80] mx-auto flex w-fit items-center gap-2 rounded-full border border-amber-400/20 bg-zinc-900/80 px-4 py-2 text-xs text-amber-200 shadow-xl backdrop-blur-xl"
          role="status"
        >
          <WifiOff size={14} />
          Офлайн-режим — приложение работает локально
        </motion.div>
      )}
    </AnimatePresence>
  );
}
