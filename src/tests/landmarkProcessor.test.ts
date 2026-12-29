import { describe, expect, it } from 'vitest';
import type { Point3D, TrackedHand } from '../types';
import {
  applyMirrorToHand,
  extractFingertips,
  extractWrist,
  FINGERTIP_INDICES,
  HAND_CONNECTIONS,
  HAND_LANDMARK_INDEX,
  normalizeHandedness,
  toCanvasCoordinates,
} from '../vision/landmarkProcessor';

function createMockLandmarks(): Point3D[] {
  return Array.from({ length: 21 }, (_, idx) => ({
    x: idx / 20,
    y: idx / 40,
    z: -idx * 0.01,
  }));
}

describe('landmarkProcessor', () => {
  it('defines valid bone connection indices for all 21 landmarks', () => {
    expect(HAND_CONNECTIONS.length).toBe(21);
    for (const [a, b] of HAND_CONNECTIONS) {
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(21);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(21);
    }
  });

  it('extracts all 5 fingertip landmarks in order', () => {
    const landmarks = createMockLandmarks();
    const tips = extractFingertips(landmarks);
    expect(tips).toHaveLength(5);
    expect(tips[0]).toEqual(landmarks[HAND_LANDMARK_INDEX.THUMB_TIP]);
    expect(tips[1]).toEqual(landmarks[HAND_LANDMARK_INDEX.INDEX_TIP]);
    expect(tips[4]).toEqual(landmarks[HAND_LANDMARK_INDEX.PINKY_TIP]);
    expect(FINGERTIP_INDICES).toEqual([4, 8, 12, 16, 20]);
  });

  it('extracts the wrist landmark and handles empty arrays', () => {
    const landmarks = createMockLandmarks();
    expect(extractWrist(landmarks)).toEqual(landmarks[0]);
    expect(extractWrist([])).toBeNull();
  });

  it('normalizes MediaPipe handedness labels', () => {
    expect(normalizeHandedness('Left')).toBe('Left');
    expect(normalizeHandedness('Right')).toBe('Right');
    expect(normalizeHandedness(undefined)).toBe('Right');
  });

  it('converts normalized coordinates to canvas pixel coordinates', () => {
    expect(toCanvasCoordinates({ x: 0.25, y: 0.5, z: 0 }, 1280, 720)).toEqual({
      x: 320,
      y: 360,
    });
  });

  it('mirrors hand landmarks only when mirror is enabled', () => {
    const hand: TrackedHand = {
      handedness: 'Left',
      landmarks: [{ x: 0.2, y: 0.4, z: -0.1 }],
      worldLandmarks: [],
      timestamp: 100,
    };
    expect(applyMirrorToHand(hand, false).landmarks[0]?.x).toBe(0.2);
    expect(applyMirrorToHand(hand, true).landmarks[0]?.x).toBeCloseTo(0.8);
  });
});
