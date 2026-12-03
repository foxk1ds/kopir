// Метрики для отчёта (ШАГ 8): перцентили задержки и macro-F1.

/**
 * Перцентиль по отсортированному по возрастанию массиву.
 * @param sortedAsc — отсортированный массив чисел
 * @param p — перцентиль (50 для медианы, 95 для p95)
 */
export function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) {
    return 0;
  }
  const idx = Math.ceil((p / 100) * sortedAsc.length) - 1;
  const clamped = Math.max(0, Math.min(sortedAsc.length - 1, idx));
  return sortedAsc[clamped];
}

/**
 * Macro-F1 по матрице ошибок (confusion matrix).
 * @param confusion — confusion[i][j] = сколько объектов класса i предсказано как j
 */
export function macroF1(confusion: number[][]): number {
  const n = confusion.length;
  if (n === 0) {
    return 0;
  }

  let f1Sum = 0;
  for (let i = 0; i < n; i++) {
    const tp = confusion[i][i];

    let fp = 0; // предсказано i, а на самом деле другой класс
    let fn = 0; // на самом деле i, а предсказан другой класс
    for (let j = 0; j < n; j++) {
      if (j !== i) {
        fp += confusion[j][i];
        fn += confusion[i][j];
      }
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;

    // Класс, которого нет ни в истине, ни в предсказании, не штрафуем (F1 = 0)
    const f1 =
      precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    f1Sum += f1;
  }

  return f1Sum / n;
}

/**
 * Точность (accuracy) по матрице ошибок.
 */
export function accuracy(confusion: number[][]): number {
  const total = confusion.flat().reduce((a, b) => a + b, 0);
  if (total === 0) {
    return 0;
  }
  let correct = 0;
  for (let i = 0; i < confusion.length; i++) {
    correct += confusion[i][i];
  }
  return correct / total;
}

/**
 * Строит матрицу ошибок из массивов истинных и предсказанных меток.
 */
export function buildConfusionMatrix(
  yTrue: number[],
  yPred: number[],
  numClasses: number,
): number[][] {
  const m: number[][] = Array.from({ length: numClasses }, () =>
    new Array<number>(numClasses).fill(0),
  );
  for (let k = 0; k < yTrue.length; k++) {
    m[yTrue[k]][yPred[k]] += 1;
  }
  return m;
}
