import type { ReactNode, RefObject } from "react";
import { cn } from "../lib/cn";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  /** Зеркалим селфи-камеру: видео и canvas — одинаково, чтобы скелет совпадал */
  mirrored?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * Сцена камеры 16:9 со скруглением и стеклянной рамкой.
 * HUD и оверлеи передаются детьми, чтобы экраны не дублировали обёртку.
 */
export function CameraView({
  videoRef,
  canvasRef,
  mirrored = true,
  className,
  children,
}: CameraViewProps) {
  // Синхронизируем внутреннее разрешение canvas с видео: при object-cover
  // одинаковые intrinsic-размеры дают одинаковое кадрирование у видео и скелета.
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
  };

  return (
    <div
      className={cn(
        "relative aspect-video w-full overflow-hidden rounded-3xl border border-white/10 bg-zinc-900/60",
        "shadow-2xl shadow-black/50",
        className,
      )}
    >
      <video
        ref={videoRef}
        className={cn(
          "absolute inset-0 h-full w-full object-cover",
          mirrored && "-scale-x-100",
        )}
        playsInline
        muted
        onLoadedMetadata={handleLoadedMetadata}
      />
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 h-full w-full object-cover",
          mirrored && "-scale-x-100",
        )}
      />

      {/* Нижний градиент — подписи HUD читаются на любом кадре */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-zinc-950/30" />

      {children}
    </div>
  );
}
