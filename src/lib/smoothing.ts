import { NUM_CLASSES } from "../config/constants";

// Одно "сырое" предсказание классификатора (до сглаживания)
export interface Prediction {
  label: number; // индекс класса 0..9
  probability: number; // вероятность (0..1)
}

export interface SmoothResult {
  label: number;
  confidence: number;
}

/**
 * Сглаживание предсказаний скользящим окном + weighted vote + порог уверенности.
 *
 * Почему без этого модель "дёргается": классификатор принимает решение по одному
 * окну в 1 секунду, и на границах жестов/при шуме камеры два соседних окна могут
 * дать разные классы. Weighted vote по последним 5 предсказаниям подавляет
 * одиночные выбросы: чтобы жест сменился, новый класс должен уверенно победить
 * в нескольких окнах подряд.
 *
 * @param history — последние предсказания (новые в конце)
 * @param windowSize — размер окна (по умолчанию 5)
 * @param threshold — порог уверенности (по умолчанию 0.7)
 */
export function smoothPredictions(
  history: Prediction[],
  windowSize = 5,
  threshold = 0.7,
): SmoothResult | null {
  if (history.length === 0) {
    return null;
  }

  // Берём только последние windowSize предсказаний
  const recent = history.slice(-windowSize);

  // Weighted vote: голос класса = сумма его вероятностей в окне.
  const scores = new Array<number>(NUM_CLASSES).fill(0);
  for (const p of recent) {
    scores[p.label] += p.probability;
  }

  let bestLabel = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < NUM_CLASSES; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestLabel = i;
    }
  }

  // Нормализуем к средней вероятности класса в окне (0..1)
  const confidence = bestScore / recent.length;

  if (confidence < threshold) {
    // Уверенность ниже порога — честно говорим "не распознано"
    return null;
  }

  return { label: bestLabel, confidence };
}
