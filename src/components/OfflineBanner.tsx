import { useEffect, useState } from "react";

/** Индикатор офлайн-режима. Показывается, когда пропадает сеть. */
export function OfflineBanner() {
  const [online, setOnline] = useState<boolean>(navigator.onLine);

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

  if (online) {
    return null;
  }

  return (
    <div className="offline-banner" role="status">
      Офлайн-режим активен — приложение работает локально
    </div>
  );
}
