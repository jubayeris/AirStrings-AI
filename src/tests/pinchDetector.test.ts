import { describe, expect, it } from 'vitest';
import type { Handedness, Point3D, TrackedHand } from '../types';
import { PinchDetector } from '../gestures/pinchDetector';
import { HAND_LANDMARK_INDEX } from '../vision/landmarkProcessor';

function makeHand(
  handedness: Handedness,
  thumb: Point3D,
  index: Point3D,
  timestamp = 100,
): TrackedHand {
  const landmarks: Point3D[] = Array.from({ length: 21 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
  }));
  landmarks[HAND_LANDMARK_INDEX.THUMB_TIP] = thumb;
  landmarks[HAND_LANDMARK_INDEX.INDEX_TIP] = index;
  return { handedness, landmarks, worldLandmarks: [], timestamp };
}

describe('PinchDetector', () => {
  it('detects pinch enter and computes midpoint position', () => {
    const detector = new PinchDetector({
      enterThreshold: 0.05,
      exitThreshold: 0.09,
    });

    const hand = makeHand('Left', { x: 0.4, y: 0.5, z: 0 }, { x: 0.43, y: 0.5, z: 0 });
    const [state] = detector.update([hand], 16);

    expect(state?.isPinching).toBe(true);
    expect(state?.distance).toBeCloseTo(0.03);
    expect(state?.position.x).toBeCloseTo(0.415);
    expect(state?.position.y).toBeCloseTo(0.5);
  });

  it('applies hysteresis between enter and exit thresholds', () => {
    const detector = new PinchDetector({
      enterThreshold: 0.05,
      exitThreshold: 0.09,
    });

    // Enter pinch (0.04 <= 0.05)
    detector.update(
      [makeHand('Right', { x: 0.5, y: 0.5, z: 0 }, { x: 0.54, y: 0.5, z: 0 })],
      16,
    );
    expect(detector.isHandPinching('Right')).toBe(true);

    // Stay pinching inside hysteresis band (0.07 between 0.05 and 0.09)
    detector.update(
      [makeHand('Right', { x: 0.5, y: 0.5, z: 0 }, { x: 0.57, y: 0.5, z: 0 })],
      32,
    );
    expect(detector.isHandPinching('Right')).toBe(true);

    // Exit pinch once distance exceeds exitThreshold (0.11 > 0.09)
    detector.update(
      [makeHand('Right', { x: 0.5, y: 0.5, z: 0 }, { x: 0.61, y: 0.5, z: 0 })],
      48,
    );
    expect(detector.isHandPinching('Right')).toBe(false);
  });

  it('clears pinch state when a hand is lost from tracking', () => {
    const detector = new PinchDetector({
      enterThreshold: 0.05,
      exitThreshold: 0.09,
    });

    detector.update(
      [makeHand('Left', { x: 0.2, y: 0.5, z: 0 }, { x: 0.22, y: 0.5, z: 0 })],
      10,
    );
    expect(detector.isHandPinching('Left')).toBe(true);

    detector.update([], 20);
    expect(detector.isHandPinching('Left')).toBe(false);
  });
});
