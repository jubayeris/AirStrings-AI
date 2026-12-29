import type { TrackedHand, VirtualString } from '../types';
import { renderHands } from './handRenderer';
import { ParticleSystem } from './particleEffects';
import { renderStrings } from './stringRenderer';

export interface RenderContextOptions {
  width: number;
  height: number;
  timeSec: number;
}

export function renderInstrumentScene(
  ctx: CanvasRenderingContext2D,
  hands: TrackedHand[],
  strings: VirtualString[],
  particles: ParticleSystem,
  options: RenderContextOptions,
): void {
  const { width, height, timeSec } = options;
  ctx.clearRect(0, 0, width, height);

  renderStrings(ctx, strings, width, height, timeSec);
  particles.render(ctx);
  if (hands.length > 0) {
    renderHands(ctx, hands, width, height);
  }
}
