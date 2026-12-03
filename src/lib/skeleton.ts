import type { Landmark } from "../types/gestures";

// Канонические рёбра кисти MediaPipe Hands (21 соединение).
// Нумерация точек: 0 — запястье, 1-4 большой, 5-8 указательный,
// 9-12 средний, 13-16 безымянный, 17-20 мизинец.
export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4], // большой палец
  [0, 5], [5, 6], [6, 7], [7, 8], // указательный
  [5, 9], [9, 10], [10, 11], [11, 12], // средний
  [9, 13], [13, 14], [14, 15], [15, 16], // безымянный
  [13, 17], [17, 18], [18, 19], [19, 20], // мизинец
  [0, 17], // ладонь (запястье → основание мизинца)
];

const POINT_COLOR = "#10b981";
const LINE_COLOR = "#34d399";
const POINT_RADIUS = 4;
const LINE_WIDTH = 2;

/**
 * Рисует 21 точку и скелет кисти на canvas.
 * Координаты landmarks нормализованы (0..1), поэтому умножаем на размер canvas.
 * Если рука не найдена — очищает canvas.
 */
export function drawSkeleton(
  canvas: HTMLCanvasElement | null,
  landmarks: Landmark[] | null,
): void {
  if (!canvas) {
    return;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!landmarks || landmarks.length !== 21) {
    return;
  }

  // Рёбра
  ctx.strokeStyle = LINE_COLOR;
  ctx.lineWidth = LINE_WIDTH;
  ctx.lineCap = "round";
  for (const [a, b] of HAND_CONNECTIONS) {
    const pa = landmarks[a];
    const pb = landmarks[b];
    ctx.beginPath();
    ctx.moveTo(pa.x * w, pa.y * h);
    ctx.lineTo(pb.x * w, pb.y * h);
    ctx.stroke();
  }

  // Точки
  ctx.fillStyle = POINT_COLOR;
  for (const p of landmarks) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, POINT_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
}
