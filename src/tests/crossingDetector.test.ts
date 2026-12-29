import { describe, expect, it } from 'vitest';
import type { Point3D, TrackedHand, VirtualString } from '../types';
import { CrossingDetector } from '../gestures/crossingDetector';
import { segmentIntersection } from '../utils/geometry';
import { HAND_LANDMARK_INDEX } from '../vision/landmarkProcessor';

function makeFrozenString(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): VirtualString {
  return {
    id,
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
    length: Math.hypot(x2 - x1, y2 - y1),
    note: {
      name: 'C',
      octave: 4,
      label: 'C4',
      frequency: 261.63,
      midi: 60,
      index: 0,
    },
    createdAt: 0,
    status: 'frozen',
    vibrationAmplitude: 0,
  };
}

function makeHandWithIndex(x: number, y: number, timestamp: number): TrackedHand {
  const landmarks: Point3D[] = Array.from({ length: 21 }, () => ({
    x: 0.99,
    y: 0.99,
    z: 0,
  }));
  landmarks[HAND_LANDMARK_INDEX.INDEX_TIP] = { x, y, z: 0 };
  return {
    handedness: 'Right',
    landmarks,
    worldLandmarks: [],
    timestamp,
  };
}

describe('segmentIntersection & CrossingDetector', () => {
  it('computes exact intersection points and rejects disjoint segments', () => {
    const hit = segmentIntersection(
      { x: 0.5, y: 0.2 },
      { x: 0.5, y: 0.8 },
      { x: 0.2, y: 0.5 },
      { x: 0.8, y: 0.5 },
    );
    expect(hit).not.toBeNull();
    expect(hit?.point.x).toBeCloseTo(0.5);
    expect(hit?.point.y).toBeCloseTo(0.5);

    const miss = segmentIntersection(
      { x: 0.1, y: 0.2 },
      { x: 0.1, y: 0.8 },
      { x: 0.2, y: 0.5 },
      { x: 0.8, y: 0.5 },
    );
    expect(miss).toBeNull();
  });

  it('detects crossing direction and prevents duplicate triggers inside cooldown', () => {
    const detector = new CrossingDetector({
      cooldownMs: 150,
      hysteresisDistance: 0.02,
      frozenOnly: true,
    });
    const str = makeFrozenString('s1', 0.2, 0.5, 0.8, 0.5);

    // First sample primes previous position
    expect(detector.update([makeHandWithIndex(0.5, 0.4, 100)], [str], 100)).toEqual([]);

    // Cross downward (positive cross product for horizontal left-to-right string)
    const first = detector.update([makeHandWithIndex(0.5, 0.6, 150)], [str], 150);
    expect(first).toHaveLength(1);
    expect(first[0]?.stringId).toBe('s1');
    expect(first[0]?.direction).toBe('positive');

    // Immediate cross back upward inside cooldown should be ignored
    const blocked = detector.update([makeHandWithIndex(0.5, 0.4, 200)], [str], 200);
    expect(blocked).toHaveLength(0);

    // After cooldown expires and clearance exceeded, crossing upward triggers
    const second = detector.update([makeHandWithIndex(0.5, 0.6, 400)], [str], 400);
    expect(second).toHaveLength(1);
    expect(second[0]?.direction).toBe('positive');
  });

  it('detects opposite crossing direction', () => {
    const detector = new CrossingDetector({
      cooldownMs: 50,
      hysteresisDistance: 0.01,
    });
    const str = makeFrozenString('s1', 0.2, 0.5, 0.8, 0.5);

    detector.update([makeHandWithIndex(0.5, 0.6, 100)], [str], 100);
    const events = detector.update([makeHandWithIndex(0.5, 0.4, 160)], [str], 160);

    expect(events).toHaveLength(1);
    expect(events[0]?.direction).toBe('negative');
  });

  it('handles multiple strings crossed in a single sweep', () => {
    const detector = new CrossingDetector({
      cooldownMs: 50,
      hysteresisDistance: 0.01,
    });
    const s1 = makeFrozenString('s1', 0.2, 0.3, 0.8, 0.3);
    const s2 = makeFrozenString('s2', 0.2, 0.6, 0.8, 0.6);

    detector.update([makeHandWithIndex(0.5, 0.2, 100)], [s1, s2], 100);
    const events = detector.update([makeHandWithIndex(0.5, 0.7, 160)], [s1, s2], 160);

    expect(events).toHaveLength(2);
    expect(events.map((e) => e.stringId)).toEqual(['s1', 's2']);
  });
});
