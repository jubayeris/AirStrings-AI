import { describe, expect, it } from 'vitest';
import { calculateVelocity } from '../gestures/velocityCalculator';

describe('calculateVelocity', () => {
  it('computes speed and normalized intensity from timestamped coordinates', () => {
    const sample = calculateVelocity(
      { x: 0.2, y: 0.5, timestamp: 100 },
      { x: 0.4, y: 0.5, timestamp: 200 },
      { minSpeed: 0, maxSpeed: 4 },
    );

    expect(sample.dtMs).toBe(100);
    expect(sample.speed).toBeCloseTo(2);
    expect(sample.normalized).toBeCloseTo(0.5);
  });

  it('clamps normalized velocity between 0 and 1', () => {
    const slow = calculateVelocity(
      { x: 0.5, y: 0.5, timestamp: 0 },
      { x: 0.501, y: 0.5, timestamp: 1000 },
      { minSpeed: 0.5, maxSpeed: 2 },
    );
    expect(slow.normalized).toBe(0);

    const fast = calculateVelocity(
      { x: 0, y: 0, timestamp: 0 },
      { x: 1, y: 0, timestamp: 100 },
      { minSpeed: 0.5, maxSpeed: 2 },
    );
    expect(fast.normalized).toBe(1);
  });

  it('returns zero velocity for non-positive time delta', () => {
    const sample = calculateVelocity(
      { x: 0.2, y: 0.5, timestamp: 100 },
      { x: 0.5, y: 0.5, timestamp: 100 },
    );
    expect(sample.speed).toBe(0);
    expect(sample.normalized).toBe(0);
  });
});
