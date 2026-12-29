import { describe, expect, it, vi } from 'vitest';
import { ParticleSystem } from '../graphics/particleEffects';

describe('ParticleSystem', () => {
  it('spawns pluck bursts, updates lifetimes, and clears cleanly', () => {
    const system = new ParticleSystem();
    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      strokeStyle: '',
      fillStyle: '',
      globalAlpha: 1,
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D;

    system.spawnPluckBurst(200, 150, 0.8);
    system.render(mockCtx);
    expect(mockCtx.arc).toHaveBeenCalled();

    // Advance past max particle lifetime so all particles expire
    for (let i = 0; i < 40; i += 1) {
      system.update(0.05);
    }
    vi.mocked(mockCtx.arc).mockClear();
    system.render(mockCtx);
    expect(mockCtx.arc).not.toHaveBeenCalled();

    // Clear resets immediately
    system.spawnPluckBurst(100, 100, 1);
    system.clear();
    vi.mocked(mockCtx.arc).mockClear();
    system.render(mockCtx);
    expect(mockCtx.arc).not.toHaveBeenCalled();
  });

  it('caps particle count under heavy repeated plucks', () => {
    const system = new ParticleSystem();
    for (let i = 0; i < 40; i += 1) {
      system.spawnPluckBurst(100, 100, 1);
    }

    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      strokeStyle: '',
      fillStyle: '',
      globalAlpha: 1,
      lineWidth: 1,
    } as unknown as CanvasRenderingContext2D;

    system.render(mockCtx);
    // 180 max particles + 40 ripples = 220 total arcs
    expect(vi.mocked(mockCtx.arc).mock.calls.length).toBeLessThanOrEqual(220);
  });
});
