import type { Point2D } from '../types';

export function distance2D(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

export function midpoint2D(a: Point2D, b: Point2D): Point2D {
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function cross2D(a: Point2D, b: Point2D): number {
  return a.x * b.y - a.y * b.x;
}

export interface SegmentIntersectionResult {
  point: Point2D;
  t: number; // parameter along segment AB [0, 1]
  u: number; // parameter along segment CD [0, 1]
  crossProduct: number; // signed cross((D - C), (B - A)) for direction
}

/**
 * Computes exact intersection between segment AB (e.g., fingertip movement)
 * and segment CD (e.g., virtual string). Returns null if parallel or disjoint.
 */
export function segmentIntersection(
  a: Point2D,
  b: Point2D,
  c: Point2D,
  d: Point2D,
  epsilon = 1e-9,
): SegmentIntersectionResult | null {
  const ab = { x: b.x - a.x, y: b.y - a.y };
  const cd = { x: d.x - c.x, y: d.y - c.y };
  const ac = { x: c.x - a.x, y: c.y - a.y };

  const denom = cross2D(ab, cd);
  if (Math.abs(denom) <= epsilon) {
    return null; // Parallel or collinear
  }

  const t = cross2D(ac, cd) / denom;
  const u = cross2D(ac, ab) / denom;

  if (t >= -epsilon && t <= 1 + epsilon && u >= -epsilon && u <= 1 + epsilon) {
    const clampedT = clamp(t, 0, 1);
    return {
      point: {
        x: a.x + clampedT * ab.x,
        y: a.y + clampedT * ab.y,
      },
      t: clampedT,
      u: clamp(u, 0, 1),
      crossProduct: cross2D(cd, ab),
    };
  }

  return null;
}

/**
 * Signed perpendicular distance from point P to the infinite line through AB.
 * Positive when P lies on the left side of AB (standard 2D orientation).
 */
export function signedDistanceToLine(p: Point2D, a: Point2D, b: Point2D): number {
  const len = distance2D(a, b);
  if (len === 0) return 0;
  return cross2D({ x: b.x - a.x, y: b.y - a.y }, { x: p.x - a.x, y: p.y - a.y }) / len;
}
