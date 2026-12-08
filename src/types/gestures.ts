// Общие типы проекта QolBelgisi.

// Одна ключевая точка в нормализованных координатах MediaPipe (0..1)
export interface Landmark {
  x: number;
  y: number;
  z: number; // относительная глубина, шумная — используем осторожно
}

// Сторона руки по классификации детектора
export type Handedness = "Left" | "Right";

// Результат одного кадра детекции
export interface HandFrame {
  landmarks: Landmark[]; // ровно 21 точка
  handedness: Handedness;
  handednessScore: number; // уверенность детектора (0..1)
  timestamp: number; // performance.now() в момент кадра
}

// Состояние жизненного цикла камеры/модели
export type LoadStatus = "idle" | "loading" | "ready" | "error";

// Результат одного инференса классификатора
export interface InferenceResult {
  label: number; // индекс жеста 0..9
  confidence: number; // вероятность после сглаживания (0..1)
  probabilities: number[]; // сырые вероятности по всем 10 классам
  latencyMs: number; // время predict() в миллисекундах
}

// Запись (сэмпл) датасета в IndexedDB
export interface Sample {
  id?: number;
  sessionId: number; // к какой сессии записи принадлежит
  gesture: string; // казахское название жеста
  label: number; // целочисленный класс 0..9
  frames: number[][]; // 30 кадров × 63 числа (нормализованные)
  meta: {
    handedness: Handedness;
    durationMs: number;
    recordedAt: number; // epoch ms
    source?: "manual" | "auto" | "free"; // как получен сэмпл
    qualityScore?: number; // 0..1 — оценка чистоты окна (авто-сбор)
  };
  valid: boolean; // прошёл проверку «рука во всех 30 кадрах»
}

// Сессия записи датасета (один жест, набранный несколькими повторами)
export interface Session {
  id?: number;
  gesture: string;
  label: number;
  startedAt: number; // epoch ms
  completedRepeats: number;
  targetRepeats: number;
}

// Формат экспорта JSON (читается Python-скриптом в Colab)
export interface ExportedSample {
  gesture: string;
  label: number;
  frames: number[][]; // 30 × 63
  meta: {
    handedness: Handedness;
    durationMs: number;
    recordedAt: number;
    source?: "manual" | "auto" | "free";
    qualityScore?: number;
  };
}
