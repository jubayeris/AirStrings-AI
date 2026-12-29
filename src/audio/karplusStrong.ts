import { clamp } from '../utils/geometry';

export interface KarplusStrongParams {
  frequency: number;
  sampleRate: number;
  durationSec: number;
  /** Normalized pluck velocity [0, 1]. Higher = louder & sharper excitation. */
  velocity: number;
  /** Normalized brightness [0, 1]. Higher = slower high-frequency damping. */
  brightness: number;
  /** Optional explicit feedback decay coefficient [0.9, 0.9995]. */
  damping?: number;
  /** Optional PRNG seed for deterministic output in tests. */
  seed?: number;
}

function createPrng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let state = seed >>> 0 || 1;
  return () => {
    // Mulberry32 deterministic PRNG
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a plucked-string PCM buffer using the Karplus–Strong (1983)
 * physical-modeling feedback delay loop algorithm:
 *   1. Fill delay line of length N = round(sampleRate / frequency) with shaped noise burst.
 *   2. Iteratively average adjacent delay samples and multiply by damping factor.
 *   3. Apply gentle tail fade-out and peak limiting to prevent clicks/clipping.
 */
export function generateKarplusStrongBuffer(params: KarplusStrongParams): Float32Array {
  const sampleRate = Math.max(8000, Math.round(params.sampleRate));
  const frequency = clamp(params.frequency, 27.5, sampleRate / 4);
  const durationSec = clamp(params.durationSec, 0.1, 8.0);
  const velocity = clamp(params.velocity, 0, 1);
  const brightness = clamp(params.brightness, 0, 1);

  const totalSamples = Math.max(1, Math.floor(sampleRate * durationSec));
  const delayLength = Math.max(2, Math.round(sampleRate / frequency));
  const output = new Float32Array(totalSamples);
  const delayLine = new Float32Array(delayLength);
  const rand = createPrng(params.seed);

  // One-pole excitation smoothing: slower plucks sound warmer/softer,
  // faster plucks excite richer high-frequency harmonics.
  const excitationAlpha = 0.2 + velocity * 0.65 + brightness * 0.15;
  const alpha = clamp(excitationAlpha, 0.15, 1.0);
  const excitationGain = 0.25 + velocity * 0.72;

  let prevNoise = 0;
  for (let i = 0; i < delayLength; i += 1) {
    const white = rand() * 2 - 1;
    prevNoise = prevNoise + alpha * (white - prevNoise);
    delayLine[i] = prevNoise * excitationGain;
  }

  // Remove DC offset from the initial noise burst.
  let mean = 0;
  for (let i = 0; i < delayLength; i += 1) {
    mean += delayLine[i]!;
  }
  mean /= delayLength;
  for (let i = 0; i < delayLength; i += 1) {
    delayLine[i] = delayLine[i]! - mean;
  }

  // Map brightness and optional explicit damping to loop decay.
  // Slightly lower frequencies naturally ring slightly longer.
  const defaultDecay = clamp(0.988 + brightness * 0.0105, 0.96, 0.9985);
  const decay =
    params.damping !== undefined ? clamp(params.damping, 0.9, 0.9995) : defaultDecay;

  let index = 0;
  let peak = 0;
  const blend = 0.5; // classic Karplus–Strong two-point averaging filter

  for (let n = 0; n < totalSamples; n += 1) {
    const current = delayLine[index]!;
    const nextIndex = (index + 1) % delayLength;
    const next = delayLine[nextIndex]!;

    output[n] = current;
    const absVal = Math.abs(current);
    if (absVal > peak) peak = absVal;

    // Feedback update: averaging low-pass + damping factor.
    delayLine[index] = decay * (blend * (current + next));
    index = nextIndex;
  }

  // Apply short fade-out over the last 20ms to avoid end-of-buffer clicks.
  const fadeSamples = Math.min(totalSamples, Math.floor(sampleRate * 0.02));
  for (let i = 0; i < fadeSamples; i += 1) {
    const pos = totalSamples - fadeSamples + i;
    const gain = 1 - i / fadeSamples;
    output[pos] = output[pos]! * gain;
  }

  // Soft ceiling normalization to prevent clipping.
  const maxAllowed = 0.95;
  if (peak > maxAllowed) {
    const scale = maxAllowed / peak;
    for (let n = 0; n < totalSamples; n += 1) {
      output[n] = output[n]! * scale;
    }
  }

  return output;
}
