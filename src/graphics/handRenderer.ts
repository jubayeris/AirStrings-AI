import type { TrackedHand } from '../types';
import {
  FINGERTIP_INDICES,
  HAND_CONNECTIONS,
  HAND_LANDMARK_INDEX,
  toCanvasCoordinates,
} from '../vision/landmarkProcessor';

export interface HandRenderStyle {
  boneColor: string;
  jointColor: string;
  fingertipColor: string;
  leftHandAccent: string;
  rightHandAccent: string;
}

export const DEFAULT_HAND_STYLE: HandRenderStyle = {
  boneColor: 'rgba(148, 163, 184, 0.55)',
  jointColor: 'rgba(226, 232, 240, 0.85)',
  fingertipColor: '#22d3ee',
  leftHandAccent: '#22d3ee',
  rightHandAccent: '#a855f7',
};

const FINGERTIP_SET = new Set<number>(FINGERTIP_INDICES);

export function renderHands(
  ctx: CanvasRenderingContext2D,
  hands: TrackedHand[],
  width: number,
  height: number,
  style: HandRenderStyle = DEFAULT_HAND_STYLE,
): void {
  for (const hand of hands) {
    const accent =
      hand.handedness === 'Left' ? style.leftHandAccent : style.rightHandAccent;

    // Draw skeleton bones
    ctx.save();
    ctx.strokeStyle = style.boneColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [aIdx, bIdx] of HAND_CONNECTIONS) {
      const a = hand.landmarks[aIdx];
      const b = hand.landmarks[bIdx];
      if (!a || !b) continue;
      const pa = toCanvasCoordinates(a, width, height);
      const pb = toCanvasCoordinates(b, width, height);
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
    }
    ctx.stroke();

    // Draw joints & glowing fingertips
    for (let i = 0; i < hand.landmarks.length; i += 1) {
      const lm = hand.landmarks[i];
      if (!lm) continue;
      const p = toCanvasCoordinates(lm, width, height);

      if (FINGERTIP_SET.has(i)) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
        ctx.fillStyle =
          hand.handedness === 'Left'
            ? 'rgba(34, 211, 238, 0.25)'
            : 'rgba(168, 85, 247, 0.25)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
      } else if (i === HAND_LANDMARK_INDEX.WRIST) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.font = '600 10px ui-monospace, monospace';
        ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
        ctx.fillText(hand.handedness[0] ?? '?', p.x + 8, p.y + 4);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = style.jointColor;
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
