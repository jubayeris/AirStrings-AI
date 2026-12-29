import type { PinchState, TrackedHand } from '../types';
import { DEFAULT_PINCH_OPTIONS, PinchDetector } from '../gestures/pinchDetector';

export interface FrameGestureSnapshot {
  pinches: PinchState[];
  timestamp: number;
}

export interface GestureDetectorOptions {
  pinchThreshold: number;
  pinchExitThreshold?: number;
}

export function createEmptyGestureSnapshot(
  timestamp: number,
  _hands: TrackedHand[] = [],
): FrameGestureSnapshot {
  return { pinches: [], timestamp };
}

export class GestureDetector {
  private readonly pinchDetector: PinchDetector;

  constructor(options?: Partial<GestureDetectorOptions>) {
    const enterThreshold =
      options?.pinchThreshold ?? DEFAULT_PINCH_OPTIONS.enterThreshold;
    const exitThreshold =
      options?.pinchExitThreshold ??
      Math.max(enterThreshold + 0.025, DEFAULT_PINCH_OPTIONS.exitThreshold);

    this.pinchDetector = new PinchDetector({
      enterThreshold,
      exitThreshold,
    });
  }

  processFrame(hands: TrackedHand[], timestamp: number): FrameGestureSnapshot {
    const pinches = this.pinchDetector.update(hands, timestamp);
    return { pinches, timestamp };
  }

  reset(): void {
    this.pinchDetector.reset();
  }
}
