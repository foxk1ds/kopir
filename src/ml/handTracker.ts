import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import type { HandFrame, Handedness } from "../types/gestures";
import { MIN_HAND_CONFIDENCE } from "../config/constants";

export type Delegate = "GPU" | "CPU";

/**
 * Обёртка над MediaPipe HandLandmarker (tasks-vision, WASM).
 *
 * Почему именно Hands, а не Holistic/Face Mesh: жест передаётся только кистью,
 * поэтому нужны 21 точка руки. Holistic добавляет тело+лицо (лишние ~500 точек
 * и CPU), а Face Mesh вообще про другое. Hands — минимально достаточная модель.
 */
export class HandTracker {
  private landmarker: HandLandmarker | null = null;

  /**
   * Инициализирует HandLandmarker. При недоступности GPU (WebGL) прозрачно
   * переключается на CPU, чтобы не падать на слабых/старых телефонах.
   */
  async init(
    wasmPath: string,
    modelPath: string,
    delegate: Delegate = "GPU",
  ): Promise<void> {
    try {
      const vision = await FilesetResolver.forVisionTasks(wasmPath);
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate },
        runningMode: "VIDEO", // потоковый режим — detectForVideo использует трекинг
        numHands: 1, // одна рука — экономия и стабильность
        minHandDetectionConfidence: MIN_HAND_CONFIDENCE,
        minHandPresenceConfidence: MIN_HAND_CONFIDENCE,
        minTrackingConfidence: MIN_HAND_CONFIDENCE,
      });
    } catch (err) {
      if (delegate === "GPU") {
        console.warn("[HandTracker] GPU недоступен, переключаюсь на CPU", err);
        return this.init(wasmPath, modelPath, "CPU");
      }
      throw err;
    }
  }

  /**
   * Детектирует руку в текущем кадре видео.
   * @param timestamp — монотонно возрастающая метка времени (performance.now()).
   * @returns HandFrame или null, если рука не найдена.
   */
  detect(video: HTMLVideoElement, timestamp: number): HandFrame | null {
    if (!this.landmarker) {
      return null;
    }

    const result = this.landmarker.detectForVideo(video, timestamp);

    if (!result.landmarks || result.landmarks.length === 0) {
      return null;
    }

    const raw = result.landmarks[0];
    if (!raw || raw.length !== 21) {
      return null;
    }

    const landmarks = raw.map((l) => ({ x: l.x, y: l.y, z: l.z }));
    const hand = result.handednesses?.[0]?.[0];
    const handedness: Handedness = hand?.categoryName === "Left" ? "Left" : "Right";

    return {
      landmarks,
      handedness,
      handednessScore: hand?.score ?? 0,
      timestamp,
    };
  }

  close(): void {
    this.landmarker?.close();
    this.landmarker = null;
  }
}
