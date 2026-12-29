import type {
  CrossingDirection,
  CrossingEvent,
  Handedness,
  Point2D,
  TimestampedPoint,
  TrackedHand,
  VirtualString,
} from '../types';
import { segmentIntersection, signedDistanceToLine } from '../utils/geometry';
import { FINGERTIP_INDICES } from '../vision/landmarkProcessor';
import {
  calculateVelocity,
  type VelocityCalculatorOptions,
} from './velocityCalculator';

export interface CrossingDetectorOptions {
  /** Minimum time in ms before the same finger+string pair can re-trigger. */
  cooldownMs: number;
  /** Minimum perpendicular clearance distance before re-arming a string. */
  hysteresisDistance: number;
  /** Only trigger on frozen strings when true (default: true). */
  frozenOnly: boolean;
  /** Velocity normalization parameters (in normalized units/sec). */
  velocity?: Partial<VelocityCalculatorOptions>;
}

export const DEFAULT_CROSSING_OPTIONS: CrossingDetectorOptions = {
  cooldownMs: 140,
  hysteresisDistance: 0.015,
  frozenOnly: true,
};

interface TriggerRecord {
  lastTriggeredAt: number;
  armed: boolean;
  lastSide: CrossingDirection | null;
}

/**
 * Tracks consecutive timestamped fingertip coordinates and detects exact
 * line-segment intersections against virtual strings with direction, cooldown,
 * and hysteresis to guarantee one trigger per crossing.
 */
export class CrossingDetector {
  private readonly options: CrossingDetectorOptions;
  private readonly previousTips = new Map<string, TimestampedPoint>();
  private readonly triggers = new Map<string, TriggerRecord>();

  constructor(options: Partial<CrossingDetectorOptions> = {}) {
    this.options = {
      cooldownMs: options.cooldownMs ?? DEFAULT_CROSSING_OPTIONS.cooldownMs,
      hysteresisDistance:
        options.hysteresisDistance ?? DEFAULT_CROSSING_OPTIONS.hysteresisDistance,
      frozenOnly: options.frozenOnly ?? DEFAULT_CROSSING_OPTIONS.frozenOnly,
      velocity: options.velocity,
    };
  }

  private tipKey(handedness: Handedness, fingerIndex: number): string {
    return `${handedness}:${fingerIndex}`;
  }

  private triggerKey(tipKey: string, stringId: string): string {
    return `${tipKey}->${stringId}`;
  }

  /**
   * Processes a frame of tracked hands against the current virtual strings.
   * Returns all valid CrossingEvents detected during this frame.
   */
  update(
    hands: TrackedHand[],
    strings: VirtualString[],
    timestamp: number,
  ): CrossingEvent[] {
    const events: CrossingEvent[] = [];
    const seenTipKeys = new Set<string>();
    const playableStrings = this.options.frozenOnly
      ? strings.filter((s) => s.status === 'frozen')
      : strings;

    for (const hand of hands) {
      for (const fingerIndex of FINGERTIP_INDICES) {
        const landmark = hand.landmarks[fingerIndex];
        if (!landmark) continue;

        const tKey = this.tipKey(hand.handedness, fingerIndex);
        seenTipKeys.add(tKey);

        const curr: TimestampedPoint = {
          x: landmark.x,
          y: landmark.y,
          timestamp,
        };
        const prev = this.previousTips.get(tKey);
        this.previousTips.set(tKey, curr);

        if (!prev) continue;

        const eventList = this.checkSegmentAgainstStrings(
          tKey,
          hand.handedness,
          fingerIndex,
          prev,
          curr,
          playableStrings,
        );
        events.push(...eventList);
      }
    }

    // Clear previous tip positions for any lost hand/finger so re-appearance
    // does not synthesize a giant teleportation crossing.
    for (const key of this.previousTips.keys()) {
      if (!seenTipKeys.has(key)) {
        this.previousTips.delete(key);
      }
    }

    return events;
  }

  /**
   * Checks a single pointer segment (useful for mouse/touch Demo Mode).
   */
  checkPointerMove(
    pointerId: string,
    handedness: Handedness,
    fingerIndex: number,
    curr: Point2D,
    strings: VirtualString[],
    timestamp: number,
  ): CrossingEvent[] {
    const currentPoint: TimestampedPoint = {
      x: curr.x,
      y: curr.y,
      timestamp,
    };
    const prev = this.previousTips.get(pointerId);
    this.previousTips.set(pointerId, currentPoint);
    if (!prev) return [];

    const playableStrings = this.options.frozenOnly
      ? strings.filter((s) => s.status === 'frozen')
      : strings;

    return this.checkSegmentAgainstStrings(
      pointerId,
      handedness,
      fingerIndex,
      prev,
      currentPoint,
      playableStrings,
    );
  }

  private checkSegmentAgainstStrings(
    tipKey: string,
    handedness: Handedness,
    fingerIndex: number,
    prev: TimestampedPoint,
    curr: TimestampedPoint,
    strings: VirtualString[],
  ): CrossingEvent[] {
    const events: CrossingEvent[] = [];
    const velocitySample = calculateVelocity(prev, curr, this.options.velocity);

    for (const str of strings) {
      const k = this.triggerKey(tipKey, str.id);
      const record: TriggerRecord = this.triggers.get(k) ?? {
        lastTriggeredAt: -Infinity,
        armed: true,
        lastSide: null,
      };

      const signedDist = signedDistanceToLine(curr, str.start, str.end);
      const currentSide: CrossingDirection = signedDist >= 0 ? 'positive' : 'negative';

      // Re-arm once fingertip moves sufficiently clear of the string line.
      if (Math.abs(signedDist) >= this.options.hysteresisDistance) {
        record.armed = true;
      }

      const intersection = segmentIntersection(prev, curr, str.start, str.end);
      if (intersection) {
        const cooldownElapsed =
          curr.timestamp - record.lastTriggeredAt >= this.options.cooldownMs;

        if (record.armed && cooldownElapsed) {
          const direction: CrossingDirection =
            intersection.crossProduct >= 0 ? 'positive' : 'negative';

          events.push({
            stringId: str.id,
            direction,
            intersection: intersection.point,
            fingerIndex,
            handedness,
            velocity: velocitySample.normalized,
            timestamp: curr.timestamp,
          });

          record.lastTriggeredAt = curr.timestamp;
          record.armed = false;
          record.lastSide = direction;
        }
      } else {
        record.lastSide = currentSide;
      }

      this.triggers.set(k, record);
    }

    return events;
  }

  reset(): void {
    this.previousTips.clear();
    this.triggers.clear();
  }
}
