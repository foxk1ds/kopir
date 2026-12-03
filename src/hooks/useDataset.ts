import { useCallback, useState } from "react";
import { GESTURES } from "../config/constants";
import {
  addSample,
  countSamplesByGesture,
  exportDataset,
  clearDataset,
} from "../db/datasetRepo";
import type { Sample } from "../types/gestures";

/**
 * Хук датасета: счётчики записей по жестам, сохранение и экспорт JSON.
 */
export function useDataset() {
  const [counts, setCounts] = useState<number[]>(() => GESTURES.map(() => 0));
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState({ done: 0, total: 0 });

  /** Пересчитывает число валидных записей по каждому жесту. */
  const refreshCounts = useCallback(async () => {
    const next = await Promise.all(
      GESTURES.map((g) => countSamplesByGesture(g.kk)),
    );
    setCounts(next);
  }, []);

  /** Сохраняет сэмпл и обновляет счётчики. */
  const saveSample = useCallback(
    async (sample: Sample) => {
      await addSample(sample);
      await refreshCounts();
    },
    [refreshCounts],
  );

  /** Экспортирует датасет в JSON и скачивает файл. */
  const exportJson = useCallback(async () => {
    setExporting(true);
    setExportProgress({ done: 0, total: 0 });
    try {
      const blob = await exportDataset((done, total) =>
        setExportProgress({ done, total }),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const stamp = new Date()
        .toISOString()
        .slice(0, 19)
        .replace(/[:T]/g, "-");
      a.download = `qolbelgisi-dataset-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }, []);

  /** Очищает весь датасет. */
  const clearAll = useCallback(async () => {
    await clearDataset();
    await refreshCounts();
  }, [refreshCounts]);

  return {
    counts,
    refreshCounts,
    saveSample,
    exportJson,
    exporting,
    exportProgress,
    clearAll,
  };
}
