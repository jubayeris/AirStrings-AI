import type { Handedness, Point3D, TrackedHand } from '../types';

export const HAND_LANDMARK_INDEX = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
} as const;

export const FINGERTIP_INDICES = [
  HAND_LANDMARK_INDEX.THUMB_TIP,
  HAND_LANDMARK_INDEX.INDEX_TIP,
  HAND_LANDMARK_INDEX.MIDDLE_TIP,
  HAND_LANDMARK_INDEX.RING_TIP,
  HAND_LANDMARK_INDEX.PINKY_TIP,
] as const;

/**
 * Standard MediaPipe 21-landmark hand skeleton connections.
 */
export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  // Thumb
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  // Index
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  // Middle
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  // Ring
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  // Pinky
  [13, 17],
  [0, 17],
  [17, 18],
  [18, 19],
  [19, 20],
];

export function mirrorLandmarks(landmarks: Point3D[]): Point3D[] {
  return landmarks.map((pt) => ({ x: 1 - pt.x, y: pt.y, z: pt.z }));
}

export function extractFingertips(landmarks: Point3D[]): Point3D[] {
  return FINGERTIP_INDICES.map((idx) => landmarks[idx]).filter(
    (pt): pt is Point3D => pt !== undefined,
  );
}

export function extractWrist(landmarks: Point3D[]): Point3D | null {
  return landmarks[HAND_LANDMARK_INDEX.WRIST] ?? null;
}

/**
 * Maps raw MediaPipe handedness label to our domain Handedness type.
 * Note: MediaPipe reports handedness from the non-mirrored image perspective,
 * which matches the user's real left/right hand when displayed mirrored.
 */
export function normalizeHandedness(rawLabel: string | undefined): Handedness {
  return rawLabel === 'Left' ? 'Left' : 'Right';
}

export function toCanvasCoordinates(
  point: Point3D,
  width: number,
  height: number,
): { x: number; y: number } {
  return {
    x: point.x * width,
    y: point.y * height,
  };
}

export function applyMirrorToHand(hand: TrackedHand, mirror: boolean): TrackedHand {
  if (!mirror) return hand;
  return {
    ...hand,
    landmarks: mirrorLandmarks(hand.landmarks),
  };
}
