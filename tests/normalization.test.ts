import { describe, it, expect } from "vitest";
import { normalizeLandmarks } from "../src/lib/normalization";
import type { Landmark } from "../src/types/gestures";

// Синтетическая "рука": 21 точка, расходящаяся от запястья — имитация пальцев
function makeHand(): Landmark[] {
  const pts: Landmark[] = [];
  for (let i = 0; i < 21; i++) {
    pts.push({
      x: 0.4 + i * 0.01 + 0.1 * Math.sin(i),
      y: 0.4 + i * 0.02 + 0.05 * Math.cos(i * 0.7),
      z: i * 0.001,
    });
  }
  return pts;
}

// Сравнение двух Float32Array с допуском — тригонометрия даёт погрешность ~1e-15
function expectClose(actual: Float32Array, expected: Float32Array, tol = 1e-5): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expect(Math.abs(actual[i] - expected[i])).toBeLessThanOrEqual(tol);
  }
}

describe("normalizeLandmarks", () => {
  it("возвращает ровно 63 числа (21 × 3)", () => {
    const out = normalizeLandmarks(makeHand());
    expect(out).not.toBeNull();
    expect(out!.length).toBe(63);
  });

  it("инвариантна к переносу — позиция руки в кадре не влияет", () => {
    const base = normalizeLandmarks(makeHand())!;
    const shifted = makeHand().map((p) => ({
      x: p.x + 0.3,
      y: p.y + 0.2,
      z: p.z,
    }));
    expectClose(normalizeLandmarks(shifted)!, base);
  });

  it("инвариантна к масштабу — размер руки (расстояние до камеры) не влияет", () => {
    const base = normalizeLandmarks(makeHand())!;
    const scaled = makeHand().map((p) => ({
      x: p.x * 0.5,
      y: p.y * 0.5,
      z: p.z * 0.5,
    }));
    expectClose(normalizeLandmarks(scaled)!, base);
  });

  it("инвариантна к повороту — наклон кисти не влияет", () => {
    const base = normalizeLandmarks(makeHand())!;
    const a = Math.PI / 2; // поворот на 90°
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const rotated = makeHand().map((p) => ({
      x: p.x * cos - p.y * sin,
      y: p.x * sin + p.y * cos,
      z: p.z,
    }));
    expectClose(normalizeLandmarks(rotated)!, base);
  });

  it("возвращает null для вырожденной руки (все точки в одном месте)", () => {
    const degenerate: Landmark[] = Array.from({ length: 21 }, () => ({
      x: 0.5,
      y: 0.5,
      z: 0,
    }));
    expect(normalizeLandmarks(degenerate)).toBeNull();
  });

  it("возвращает null при неверном числе точек", () => {
    expect(normalizeLandmarks(makeHand().slice(0, 20))).toBeNull();
  });
});
