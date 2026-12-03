import { FPS_TARGET } from "../config/constants";

export type FacingMode = "user" | "environment"; // "user" — фронтальная, "environment" — тыловая

// Типизированная ошибка камеры с человекочитаемым сообщением на русском
export class CameraError extends Error {
  constructor(
    public readonly code:
      | "no-api"
      | "not-allowed"
      | "not-found"
      | "not-readable"
      | "unknown",
    message: string,
  ) {
    super(message);
    this.name = "CameraError";
  }
}

const MESSAGES: Record<string, string> = {
  NotAllowedError:
    "Доступ к камере запрещён. Разреши доступ к камере в настройках браузера и обнови страницу.",
  PermissionDeniedError:
    "Доступ к камере запрещён. Разреши доступ к камере в настройках браузера и обнови страницу.",
  NotFoundError: "Камера не найдена на этом устройстве.",
  NotReadableError: "Камера занята другим приложением или недоступна.",
  OverconstrainedError: "Не удалось запустить камеру с нужными параметрами.",
};

/** Превращает сырую ошибку getUserMedia в CameraError с понятным текстом. */
export function mapCameraError(err: unknown): CameraError {
  const name =
    err instanceof DOMException ? err.name : (err as Error | undefined)?.name;
  if (name && MESSAGES[name]) {
    const code =
      name === "NotAllowedError" || name === "PermissionDeniedError"
        ? "not-allowed"
        : name === "NotFoundError"
          ? "not-found"
          : name === "NotReadableError"
            ? "not-readable"
            : "unknown";
    return new CameraError(code as CameraError["code"], MESSAGES[name]);
  }
  return new CameraError("unknown", "Не удалось получить доступ к камере.");
}

/** Запрашивает видеопоток с камеры. Бросает CameraError с понятным текстом. */
export async function getUserStream(facingMode: FacingMode): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new CameraError(
      "no-api",
      "Браузер не поддерживает доступ к камере (getUserMedia). Используй современный Chrome или Safari.",
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 },
        // Ограничиваем fps — экономим батарею и CPU на слабом телефоне
        frameRate: { ideal: FPS_TARGET, max: FPS_TARGET },
      },
      audio: false,
    });
  } catch (err) {
    throw mapCameraError(err);
  }
}

/** Возвращает список видеокамер (для определения, показывать ли кнопку переключения). */
export async function listVideoDevices(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) {
    return [];
  }
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === "videoinput");
}
