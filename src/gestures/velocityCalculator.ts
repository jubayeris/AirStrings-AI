import type { TimestampedPoint } from '../types';
import { clamp, distance2D } from '../utils/geometry';

export interface VelocitySample {
  /** Speed in coordinate units per second (e.g., normalized units/s or px/s). */
  speed: number;
  /** Clamped intensity mapped to [0, 1] for volume/brightness/plucking. */
  normalized: number;
  /** Time delta in milliseconds between samples. */
  dtMs: number;
}

export interface VelocityCalculatorOptions {
  minSpeed: number;
  maxSpeed: number;
}

export const DEFAULT_VELOCITY_OPTIONS: VelocityCalculatorOptions = {
  minSpeed: 0.15,
  maxSpeed: 2.8,
};

/**
 * Computes instantaneous velocity from consecutive timestamped coordinates
 * and maps speed into a normalized [0, 1] pluck intensity.
 */
export function calculateVelocity(
  prev: TimestampedPoint,
  curr: TimestampedPoint,
  options: Partial<VelocityCalculatorOptions> = {},
): VelocitySample {
  const minSpeed = options.minSpeed ?? DEFAULT_VELOCITY_OPTIONS.minSpeed;
  const maxSpeed = options.maxSpeed ?? DEFAULT_VELOCITY_OPTIONS.maxSpeed;
  const dtMs = curr.timestamp - prev.timestamp;

  if (dtMs <= 0) {
    return { speed: 0, normalized: 0, dtMs: Math.max(0, dtMs) };
  }

  const dist = distance2D(prev, curr);
  const speed = dist / (dtMs / 1000);
  const range = Math.max(1e-6, maxSpeed - minSpeed);
  const normalized = clamp((speed - minSpeed) / range, 0, 1);

  return { speed, normalized, dtMs };
}
