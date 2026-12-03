import { WINDOW_FRAMES, LANDMARK_COORDS } from "../config/constants";

/**
 * Кольцевой буфер кадров: хранит последние WINDOW_FRAMES нормализованных кадров.
 *
 * Используется и для распознавания (скользящее окно), и для записи датасета
 * (ровно 30 кадров на жест). push() выталкивает самый старый кадр при переполнении.
 */
export class FrameBuffer {
  private frames: Float32Array[] = [];

  constructor(private readonly capacity = WINDOW_FRAMES) {}

  /** Добавить кадр (Float32Array из 63 чисел). Возвращает true, если буфер заполнился. */
  push(frame: Float32Array): boolean {
    this.frames.push(frame);
    if (this.frames.length > this.capacity) {
      this.frames.shift(); // O(n), но n = 30 — несущественно
    }
    return this.isFull;
  }

  /** Заполнен ли буфер ровно на capacity кадров. */
  get isFull(): boolean {
    return this.frames.length === this.capacity;
  }

  /** Текущее число кадров. */
  get length(): number {
    return this.frames.length;
  }

  /**
   * Склеивает все кадры в один Float32Array размером capacity × 63.
   * Это входной тензор классификатора (форма [1, capacity, 63]).
   */
  toFlat(): Float32Array {
    const out = new Float32Array(this.capacity * LANDMARK_COORDS);
    for (let i = 0; i < this.frames.length; i++) {
      out.set(this.frames[i], i * LANDMARK_COORDS);
    }
    return out;
  }

  /** Возвращает кадры как number[][] (для сохранения в IndexedDB). */
  toArray(): number[][] {
    return this.frames.map((f) => Array.from(f));
  }

  /** Очистить буфер (перед новой записью или новым жестом). */
  clear(): void {
    this.frames = [];
  }
}
