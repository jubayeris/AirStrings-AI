import { describe, expect, it } from 'vitest';
import { generateKarplusStrongBuffer } from '../audio/karplusStrong';

function rms(samples: Float32Array, start: number, end: number): number {
  let sum = 0;
  const count = Math.max(1, end - start);
  for (let i = start; i < end; i += 1) {
    const v = samples[i]!;
    sum += v * v;
  }
  return Math.sqrt(sum / count);
}

describe('generateKarplusStrongBuffer', () => {
  it('generates expected length with finite samples bounded to prevent clipping', () => {
    const buffer = generateKarplusStrongBuffer({
      frequency: 261.63,
      sampleRate: 44100,
      durationSec: 1.0,
      velocity: 0.9,
      brightness: 0.7,
      seed: 42,
    });

    expect(buffer.length).toBe(44100);
    for (let i = 0; i < buffer.length; i += 1) {
      const sample = buffer[i]!;
      expect(Number.isFinite(sample)).toBe(true);
      expect(Math.abs(sample)).toBeLessThanOrEqual(0.9501);
    }
  });

  it('exhibits natural plucked-string energy decay over time', () => {
    const buffer = generateKarplusStrongBuffer({
      frequency: 220,
      sampleRate: 44100,
      durationSec: 1.5,
      velocity: 0.8,
      brightness: 0.5,
      seed: 123,
    });

    const earlyRms = rms(buffer, 0, 4000);
    const lateRms = rms(buffer, 50000, 54000);
    expect(earlyRms).toBeGreaterThan(0.05);
    expect(lateRms).toBeLessThan(earlyRms);
  });

  it('produces louder excitation for higher finger velocity', () => {
    const soft = generateKarplusStrongBuffer({
      frequency: 330,
      sampleRate: 44100,
      durationSec: 0.5,
      velocity: 0.15,
      brightness: 0.6,
      seed: 7,
    });
    const hard = generateKarplusStrongBuffer({
      frequency: 330,
      sampleRate: 44100,
      durationSec: 0.5,
      velocity: 0.95,
      brightness: 0.6,
      seed: 7,
    });

    expect(rms(hard, 0, 2000)).toBeGreaterThan(rms(soft, 0, 2000));
  });

  it('retains more energy longer with higher brightness', () => {
    const dark = generateKarplusStrongBuffer({
      frequency: 220,
      sampleRate: 44100,
      durationSec: 1.2,
      velocity: 0.7,
      brightness: 0.1,
      seed: 99,
    });
    const bright = generateKarplusStrongBuffer({
      frequency: 220,
      sampleRate: 44100,
      durationSec: 1.2,
      velocity: 0.7,
      brightness: 0.95,
      seed: 99,
    });

    expect(rms(bright, 30000, 36000)).toBeGreaterThan(rms(dark, 30000, 36000));
  });
});
