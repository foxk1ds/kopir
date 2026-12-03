// Центральные константы проекта. Все "магические числа" живут здесь.

export const GESTURES: ReadonlyArray<{ kk: string; ru: string }> = [
  { kk: "сәлем", ru: "привет" },
  { kk: "рахмет", ru: "спасибо" },
  { kk: "иә", ru: "да" },
  { kk: "жоқ", ru: "нет" },
  { kk: "су", ru: "вода" },
  { kk: "тамақ", ru: "еда" },
  { kk: "көмек", ru: "помощь" },
  { kk: "тоқта", ru: "стоп" },
  { kk: "ана", ru: "мама" },
  { kk: "әке", ru: "папа" },
] as const;

export const NUM_CLASSES = GESTURES.length; // 10

// Окно распознавания: 30 кадров @ ~30 fps = 1 секунда жеста.
// 15 кадров не хватает динамическим жестам (көмек, тоқта), 60 — задержка 2 с.
export const WINDOW_FRAMES = 30;

// Целевой fps камеры (идеал для requestVideoFrameCallback — фактический fps
// определяется железом телефона, но выборка стремится к этому значению).
export const FPS_TARGET = 30;

// Число признаков на один кадр: 21 ключевая точка × (x, y, z)
export const LANDMARK_COORDS = 63;

// Порог уверенности: ниже него сглаживатель не выдаёт жест (см. lib/smoothing.ts)
export const CONFIDENCE_THRESHOLD = 0.7;

// Размер скользящего окна сглаживания (в предсказаниях)
export const SMOOTHING_WINDOW = 5;

// Число повторов каждого жеста для датасета (10 жестов × 40 = 400 сэмплов)
export const TARGET_REPEATS = 40;

// Порог уверенности детектора руки, ниже которого кадр считается "пустым"
export const MIN_HAND_CONFIDENCE = 0.5;

// Пути к ассетам (можно переопределить через .env)
export const WASM_PATH = import.meta.env.VITE_WASM_PATH ?? "/wasm/";
export const HAND_MODEL_PATH =
  import.meta.env.VITE_HAND_MODEL_PATH ?? "/wasm/hand_landmarker.task";
export const CLASSIFIER_PATH =
  import.meta.env.VITE_CLASSIFIER_PATH ?? "/models/best/model.json";

// Цветовая индикация уверенности (см. GestureResult.tsx)
export const CONFIDENCE_COLORS = {
  low: "#6b7280", // < 0.5 серый
  mid: "#f59e0b", // 0.5–0.7 жёлтый
  high: "#10b981", // > 0.7 зелёный
} as const;
