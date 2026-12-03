import type { RefObject } from "react";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
}

/**
 * <video> с наложенным <canvas> для отрисовки скелета кисти.
 * Canvas-оверлей рисуется императивно (30–60 fps) без ре-рендера React.
 */
export function CameraView({ videoRef, canvasRef }: CameraViewProps) {
  // Синхронизируем внутреннее разрешение canvas с видео,
  // чтобы нормализованные координаты точек (0..1) легли без искажений.
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.videoWidth > 0) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
  };

  return (
    <div className="camera-wrap">
      <video
        ref={videoRef}
        className="camera-video"
        playsInline
        muted
        onLoadedMetadata={handleLoadedMetadata}
      />
      <canvas ref={canvasRef} className="camera-canvas" />
    </div>
  );
}
