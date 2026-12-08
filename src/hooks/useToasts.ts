import { useCallback, useEffect, useRef, useState } from "react";

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: number;
  kind: ToastKind;
  title: string;
  description?: string;
}

const TOAST_TTL_MS = 3200;

/** Очередь тостов с авто-скрытием и очисткой таймеров при размонтировании. */
export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, title: string, description?: string) => {
      const id = ++idRef.current;
      // Держим не больше трёх карточек: на телефоне больше закроет камеру
      setToasts((prev) => [...prev.slice(-2), { id, kind, title, description }]);
      const timer = window.setTimeout(() => dismiss(id), TOAST_TTL_MS);
      timersRef.current.push(timer);
    },
    [dismiss],
  );

  useEffect(
    () => () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  return { toasts, push, dismiss };
}
