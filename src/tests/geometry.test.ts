import { describe, expect, it } from 'vitest';
import { clamp, distance2D, midpoint2D } from '../utils/geometry';
import { mirrorLandmarks } from '../vision/landmarkProcessor';

describe('Phase 1 core utilities', () => {
  it('computes Euclidean 2D distance', () => {
    expect(distance2D({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(distance2D({ x: 2, y: 2 }, { x: 2, y: 2 })).toBe(0);
  });

  it('computes midpoint between two points', () => {
    expect(midpoint2D({ x: 0, y: 10 }, { x: 4, y: 20 })).toEqual({
      x: 2,
      y: 15,
    });
  });

  it('clamps numeric values within bounds', () => {
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(2.5, 0, 1)).toBe(1);
  });

  it('mirrors normalized hand landmarks horizontally', () => {
    const mirrored = mirrorLandmarks([{ x: 0.25, y: 0.6, z: -0.1 }]);
    expect(mirrored).toEqual([{ x: 0.75, y: 0.6, z: -0.1 }]);
  });
});
