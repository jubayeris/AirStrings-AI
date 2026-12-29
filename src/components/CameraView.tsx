import type { AudioEngineService } from '../audio/audioEngine';
import type { MusicalNote, TrackedHand } from '../types';
import { InstrumentCanvas } from './InstrumentCanvas';

export interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  handsRef: React.MutableRefObject<TrackedHand[]>;
  audioEngine: AudioEngineService;
  isActive: boolean;
  mirrorCamera: boolean;
  isDemoMode: boolean;
  errorMessage: string | null;
  resetToken: number;
  onStringCountChange?: (count: number) => void;
  onNotePlucked?: (note: MusicalNote, velocity: number) => void;
}

/**
 * Displays the mirrored/unmirrored webcam video beneath the unified
 * InstrumentCanvas overlay (strings, vibrating feedback, particles, and hands).
 */
export function CameraView({
  videoRef,
  handsRef,
  audioEngine,
  isActive,
  mirrorCamera,
  isDemoMode,
  errorMessage,
  resetToken,
  onStringCountChange,
  onNotePlucked,
}: CameraViewProps) {
  return (
    <div className="camera-stage">
      <video
        ref={videoRef}
        className={`camera-video ${mirrorCamera ? 'mirrored' : ''}`.trim()}
        playsInline
        muted
        autoPlay
        aria-label="Webcam preview"
      />

      <InstrumentCanvas
        handsRef={handsRef}
        audioEngine={audioEngine}
        isCameraActive={isActive}
        isDemoMode={isDemoMode}
        resetToken={resetToken}
        onStringCountChange={onStringCountChange}
        onNotePlucked={onNotePlucked}
      />

      {!isActive && !isDemoMode && (
        <div className="stage-placeholder">
          {errorMessage ? (
            <>
              <h2>Camera Unavailable</h2>
              <p>{errorMessage}</p>
            </>
          ) : (
            <>
              <h2>Ready to Track Both Hands</h2>
              <p>
                Click <strong>Start Camera</strong> to enable MediaPipe Hand Landmarker
                tracking, or switch to <strong>Demo Mode</strong> to pluck virtual
                strings with your mouse or touch screen.
              </p>
            </>
          )}
        </div>
      )}

      {isDemoMode && (
        <div className="demo-banner" role="note">
          Demo Mode &middot; Sweep across any string to pluck it
        </div>
      )}
    </div>
  );
}
