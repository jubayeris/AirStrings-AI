import type { Handedness, PinchState, TrackedHand } from '../types';
import { distance2D, midpoint2D } from '../utils/geometry';
import { HAND_LANDMARK_INDEX } from '../vision/landmarkProcessor';

export interface PinchDetectorOptions {
  enterThreshold: number;
  exitThreshold: number;
}

export const DEFAULT_PINCH_OPTIONS: PinchDetectorOptions = {
  enterThreshold: 0.055,
  exitThreshold: 0.085,
};

/**
 * Detects thumb-tip (4) to index-tip (8) pinches per hand using hysteresis
 * so minor landmark jitter around the threshold does not flicker pinch state.
 */
export class PinchDetector {
  private readonly options: PinchDetectorOptions;
  private readonly activeState: Record<Handedness, boolean> = {
    Left: false,
    Right: false,
  };

  constructor(options: Partial<PinchDetectorOptions> = {}) {
    const enterThreshold =
      options.enterThreshold ?? DEFAULT_PINCH_OPTIONS.enterThreshold;
    const exitThreshold = options.exitThreshold ?? DEFAULT_PINCH_OPTIONS.exitThreshold;

    this.options = {
      enterThreshold,
      exitThreshold: Math.max(enterThreshold, exitThreshold),
    };
  }

  update(hands: TrackedHand[], timestamp: number): PinchState[] {
    const seen = new Set<Handedness>();
    const results: PinchState[] = [];

    for (const hand of hands) {
      const thumb = hand.landmarks[HAND_LANDMARK_INDEX.THUMB_TIP];
      const index = hand.landmarks[HAND_LANDMARK_INDEX.INDEX_TIP];
      if (!thumb || !index) continue;

      seen.add(hand.handedness);
      const distance = distance2D(thumb, index);
      const wasPinching = this.activeState[hand.handedness];
      const isPinching = wasPinching
        ? distance <= this.options.exitThreshold
        : distance <= this.options.enterThreshold;

      this.activeState[hand.handedness] = isPinching;

      results.push({
        handedness: hand.handedness,
        isPinching,
        distance,
        position: midpoint2D(thumb, index),
        timestamp,
      });
    }

    // Clear pinch state for any hand lost during tracking.
    if (!seen.has('Left')) this.activeState.Left = false;
    if (!seen.has('Right')) this.activeState.Right = false;

    return results;
  }

  isHandPinching(handedness: Handedness): boolean {
    return this.activeState[handedness];
  }

  reset(): void {
    this.activeState.Left = false;
    this.activeState.Right = false;
  }
}
