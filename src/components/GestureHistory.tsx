import { GESTURES } from "../config/constants";
import type { SmoothResult } from "../lib/smoothing";

interface GestureHistoryProps {
  history: SmoothResult[]; // новые в конце
}

/** Последние 5 распознанных жестов (новые сверху). */
export function GestureHistory({ history }: GestureHistoryProps) {
  const last = history.slice(-5).reverse();

  return (
    <div className="gesture-history">
      <span className="history-title">Последние жесты</span>
      {last.length === 0 ? (
        <span className="muted">история пуста</span>
      ) : (
        last.map((h, i) => {
          const g = GESTURES[h.label];
          return (
            <span key={history.length - i} className="history-item">
              {g.kk} · {Math.round(h.confidence * 100)}%
            </span>
          );
        })
      )}
    </div>
  );
}
