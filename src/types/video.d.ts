// Типы для requestVideoFrameCallback — не во всех версиях lib.dom.d.ts.
// rVFC даёт колбэк, синхронизированный с реальными кадрами видео (см. useHandTracking).

interface VideoFrameCallbackMetadata {
  expectedDisplayTime: number;
  width: number;
  height: number;
  mediaTime: number;
  presentedFrames: number;
  processingDuration?: number;
  captureTime?: number;
  receiveTime?: number;
  rtpTimestamp?: number;
}

interface HTMLVideoElement {
  requestVideoFrameCallback(
    callback: (now: number, metadata: VideoFrameCallbackMetadata) => void,
  ): number;
  cancelVideoFrameCallback(handle: number): void;
}
