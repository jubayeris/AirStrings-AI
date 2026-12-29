import { useEffect, useRef } from 'react';
import type { TrackedHand, TrackingStatus } from '../types';
import { MediaPipeHandTracker } from '../vision/handTracker';
import { applyMirrorToHand } from '../vision/landmarkProcessor';

export interface UseHandTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  isActive: boolean;
  mirrorCamera: boolean;
  sensitivity: number;
  onStatusChange?: (status: TrackingStatus, message?: string | null) => void;
  onHandCountChange?: (count: number) => void;
}

export interface UseHandTrackingResult {
  handsRef: React.MutableRefObject<TrackedHand[]>;
}

/**
 * Runs MediaPipe HandLandmarker inference on incoming video frames, storing
 * latest results in a ref so consumers can render via requestAnimationFrame
 * without triggering React re-renders every frame.
 */
export function useHandTracking({
  videoRef,
  isActive,
  mirrorCamera,
  sensitivity,
  onStatusChange,
  onHandCountChange,
}: UseHandTrackingOptions): UseHandTrackingResult {
  const handsRef = useRef<TrackedHand[]>([]);
  const trackerRef = useRef<MediaPipeHandTracker | null>(null);
  const mirrorRef = useRef(mirrorCamera);
  const onStatusRef = useRef(onStatusChange);
  const onCountRef = useRef(onHandCountChange);

  mirrorRef.current = mirrorCamera;
  onStatusRef.current = onStatusChange;
  onCountRef.current = onHandCountChange;

  useEffect(() => {
    trackerRef.current?.updateSensitivity(sensitivity);
  }, [sensitivity]);

  useEffect(() => {
    if (!isActive) {
      handsRef.current = [];
      onCountRef.current?.(0);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastVideoTime = -1;
    let lastStatus: TrackingStatus | null = null;
    let lastCount = -1;

    const emitStatus = (status: TrackingStatus, message?: string | null) => {
      if (status !== lastStatus) {
        lastStatus = status;
        onStatusRef.current?.(status, message ?? null);
      }
    };

    const emitCount = (count: number) => {
      if (count !== lastCount) {
        lastCount = count;
        onCountRef.current?.(count);
      }
    };

    const tracker = trackerRef.current ?? new MediaPipeHandTracker();
    trackerRef.current = tracker;
    tracker.updateSensitivity(sensitivity);

    const runLoop = () => {
      if (cancelled) return;
      const video = videoRef.current;

      if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const rawHands = tracker.detect(video, performance.now());
        const processed = mirrorRef.current
          ? rawHands.map((hand) => applyMirrorToHand(hand, true))
          : rawHands;

        handsRef.current = processed;
        emitCount(processed.length);
        emitStatus(processed.length > 0 ? 'active' : 'no_hands');
      }

      rafId = requestAnimationFrame(runLoop);
    };

    emitStatus('initializing');
    tracker
      .initialize()
      .then(() => {
        if (cancelled) return;
        emitStatus('no_hands');
        rafId = requestAnimationFrame(runLoop);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Failed to load MediaPipe Hand Landmarker model.';
        emitStatus('error', msg);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      handsRef.current = [];
      emitCount(0);
    };
  }, [isActive, videoRef, sensitivity]);

  useEffect(() => {
    return () => {
      trackerRef.current?.dispose();
      trackerRef.current = null;
    };
  }, []);

  return { handsRef };
}
