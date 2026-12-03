import type { Landmark } from "../types/gestures";
import { LANDMARK_COORDS } from "../config/constants";

// Индексы ключевых точек MediaPipe Hands — именованные константы вместо магии
export const WRIST = 0; // запястье
export const INDEX_MCP = 5; // основание указательного пальца
export const MIDDLE_MCP = 9; // основание среднего пальца

// Порог "вырожденной" руки: если база масштаба меньше — данные мусорные
const EPSILON = 1e-6;

/**
 * Нормализует 21 ключевую точку руки к единой системе координат.
 *
 * Шаг 1. Перенос начала координат в запястье (landmark[0]):
 *        p'_i = p_i - p_0  → инвариантность к позиции руки в кадре.
 * Шаг 2. Масштаб по расстоянию запястье → основание среднего пальца (landmark[9]):
 *        s = ||p'_9||,  p''_i = p'_i / s  → инвариантность к размеру руки.
 * Шаг 3. Поворот так, чтобы вектор запястье → основание указательного (landmark[5])
 *        лёг на ось +X: θ = atan2(p''_5.y, p''_5.x), вращение на -θ в плоскости (x,y)
 *        → инвариантность к наклону кисти.
 *
 * @returns Float32Array(63) — 21 точка × (x, y, z), либо null при вырожденных данных.
 */
export function normalizeLandmarks(landmarks: Landmark[]): Float32Array | null {
  if (landmarks.length !== 21) {
    // HandLandmarker обязан возвращать ровно 21 точку; иначе вход повреждён
    return null;
  }

  const wrist = landmarks[WRIST];
  const middleMcp = landmarks[MIDDLE_MCP];
  const indexMcp = landmarks[INDEX_MCP];

  // Шаг 2 (заранее): база масштаба. Берём 2D-расстояние — z у MediaPipe шумный,
  // включение его в норму добавляло бы разброс от кадра к кадру.
  const scale = Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y);
  if (scale < EPSILON) {
    return null; // рука "схлопнулась" в точку, инференс невозможен
  }

  // Шаг 3 (заранее): угол вектора запястье → основание указательного.
  const angle = Math.atan2(indexMcp.y - wrist.y, indexMcp.x - wrist.x);
  const cosA = Math.cos(-angle);
  const sinA = Math.sin(-angle);

  const out = new Float32Array(LANDMARK_COORDS);

  for (let i = 0; i < 21; i++) {
    const p = landmarks[i];

    // Шаг 1: перенос в запястье
    let x = p.x - wrist.x;
    let y = p.y - wrist.y;
    let z = p.z - wrist.z;

    // Шаг 2: масштабирование
    x /= scale;
    y /= scale;
    z /= scale;

    // Шаг 3: поворот в плоскости (x, y); z — глубина, от наклона не зависит
    const rotatedX = x * cosA - y * sinA;
    const rotatedY = x * sinA + y * cosA;

    out[i * 3] = rotatedX;
    out[i * 3 + 1] = rotatedY;
    out[i * 3 + 2] = z;
  }

  return out;
}
