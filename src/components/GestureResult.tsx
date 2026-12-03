import {
  GESTURES,
  CONFIDENCE_THRESHOLD,
  CONFIDENCE_COLORS,
} from "../config/constants";
import type { SmoothResult } from "../lib/smoothing";

interface GestureResultProps {
  result: SmoothResult | null; // null — уверенность ниже порога
  probabilities: number[];
}

/**
 * Крупный текст распознанного жеста (каз + рус) + progress bar уверенности.
 * Цвет: < 0.5 серый, 0.5–0.7 жёлтый, > 0.7 зелёный.
 */
export function GestureResult({ result, probabilities }: GestureResultProps) {
  const top = probabilities.length > 0 ? Math.max(...probabilities) : 0;
  const topLabel = probabilities.length > 0 ? probabilities.indexOf(top) : -1;

  // Показываем сглаженный результат, если он выше порога; иначе — сырой top-1 с низкой уверенностью
  const label = result ? result.label : topLabel;
  const confidence = result ? result.confidence : top;

  const color =
    confidence >= CONFIDENCE_THRESHOLD
      ? CONFIDENCE_COLORS.high
      : confidence >= 0.5
        ? CONFIDENCE_COLORS.mid
        : CONFIDENCE_COLORS.low;

  const gesture =
    label >= 0 && label < GESTURES.length ? GESTURES[label] : null;

  return (
    <div className="gesture-result">
      {gesture ? (
        <div className="gesture-text" style={{ color }}>
          <span className="gesture-kk">{gesture.kk}</span>
          <span className="gesture-ru">{gesture.ru}</span>
        </div>
      ) : (
        <div className="gesture-text muted">— ждём жест —</div>
      )}

      <div className="confidence-bar" aria-label="Уверенность распознавания">
        <div
          className="confidence-fill"
          style={{
            width: `${Math.round(confidence * 100)}%`,
            backgroundColor: color,
          }}
        />
      </div>
      <div className="confidence-label" style={{ color }}>
        уверенность: {Math.round(confidence * 100)}%
      </div>
    </div>
  );
}
