import type { VirtualString } from '../types';

export interface StringRenderStyle {
  activeColor: string;
  frozenColor: string;
  accentColor: string;
  labelColor: string;
}

export const DEFAULT_STRING_STYLE: StringRenderStyle = {
  activeColor: '#a855f7',
  frozenColor: '#22d3ee',
  accentColor: '#c084fc',
  labelColor: '#f8fafc',
};

/**
 * Renders floating and active virtual strings with damped sinusoidal pluck
 * vibrations, glowing anchor points, and musical note + octave badges.
 */
export function renderStrings(
  ctx: CanvasRenderingContext2D,
  strings: VirtualString[],
  width: number,
  height: number,
  timeSec: number,
  style: StringRenderStyle = DEFAULT_STRING_STYLE,
): void {
  for (const str of strings) {
    const x1 = str.start.x * width;
    const y1 = str.start.y * height;
    const x2 = str.end.x * width;
    const y2 = str.end.y * height;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;

    // Perpendicular unit normal for string vibration offset
    const nx = -dy / len;
    const ny = dx / len;

    const isActive = str.status === 'active';
    const elapsedSincePluck =
      str.lastPluckedAt !== undefined
        ? Math.max(0, timeSec - str.lastPluckedAt / 1000)
        : 999;
    const decay = Math.exp(-elapsedSincePluck * 3.8);
    const freqFactor = Math.min(48, Math.max(14, str.note.frequency / 12));
    const amp = isActive
      ? 0
      : str.vibrationAmplitude *
        18 *
        decay *
        Math.sin(elapsedSincePluck * freqFactor * Math.PI * 2);

    ctx.save();
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    if (isActive) {
      gradient.addColorStop(0, style.activeColor);
      gradient.addColorStop(1, style.frozenColor);
    } else {
      gradient.addColorStop(0, style.frozenColor);
      gradient.addColorStop(0.5, decay > 0.08 ? '#f8fafc' : style.accentColor);
      gradient.addColorStop(1, style.activeColor);
    }

    // Outer glow pass
    ctx.beginPath();
    ctx.strokeStyle = isActive ? style.activeColor : style.frozenColor;
    ctx.globalAlpha = isActive ? 0.35 : 0.25 + decay * 0.45;
    ctx.lineWidth = isActive ? 7 : 6 + decay * 4;
    ctx.lineCap = 'round';
    if (isActive) {
      ctx.setLineDash([8, 6]);
    }
    const midX = (x1 + x2) / 2 + nx * amp;
    const midY = (y1 + y2) / 2 + ny * amp;
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();

    // Crisp inner core string
    ctx.beginPath();
    ctx.setLineDash(isActive ? [6, 5] : []);
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = gradient;
    ctx.lineWidth = isActive ? 2.5 : 2 + decay * 1.4;
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Anchor nodes
    for (const [ax, ay] of [
      [x1, y1],
      [x2, y2],
    ] as const) {
      ctx.beginPath();
      ctx.arc(ax, ay, isActive ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? style.activeColor : style.frozenColor;
      ctx.fill();
    }

    // Note label badge at string midpoint
    const label = str.note.label;
    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    const textWidth = ctx.measureText(label).width;
    const padX = 7;
    const boxW = textWidth + padX * 2;
    const boxH = 22;
    const bx = (x1 + x2) / 2 - boxW / 2;
    const by = (y1 + y2) / 2 - boxH / 2;

    ctx.fillStyle = 'rgba(6, 8, 15, 0.86)';
    ctx.strokeStyle = isActive ? 'rgba(168, 85, 247, 0.7)' : 'rgba(34, 211, 238, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.labelColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 + 0.5);

    ctx.restore();
  }
}
