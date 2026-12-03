import { describe, it, expect } from "vitest";
import { smoothPredictions, type Prediction } from "../src/lib/smoothing";

describe("smoothPredictions", () => {
  it("возвращает null для пустой истории", () => {
    expect(smoothPredictions([])).toBeNull();
  });

  it("возвращает null, когда уверенность ниже порога", () => {
    const history: Prediction[] = [
      { label: 0, probability: 0.4 },
      { label: 1, probability: 0.4 },
      { label: 2, probability: 0.5 },
    ];
    expect(smoothPredictions(history, 3, 0.7)).toBeNull();
  });

  it("выдаёт уверенный класс по weighted vote", () => {
    const history: Prediction[] = [
      { label: 3, probability: 0.9 },
      { label: 3, probability: 0.9 },
      { label: 3, probability: 0.9 },
      { label: 3, probability: 0.9 },
      { label: 0, probability: 0.6 },
    ];
    const res = smoothPredictions(history, 5, 0.7);
    expect(res).not.toBeNull();
    expect(res!.label).toBe(3);
    expect(res!.confidence).toBeCloseTo((0.9 * 4) / 5, 5);
  });

  it("подавляет одиночный выброс среди стабильного класса", () => {
    const history: Prediction[] = [
      { label: 2, probability: 0.95 },
      { label: 2, probability: 0.95 },
      { label: 2, probability: 0.9 },
      { label: 7, probability: 0.9 }, // выброс
      { label: 2, probability: 0.95 },
    ];
    const res = smoothPredictions(history, 5, 0.7);
    expect(res!.label).toBe(2);
  });
});
