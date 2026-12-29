import { describe, expect, it } from 'vitest';
import { brightnessToCutoffHz } from '../audio/audioEffects';

describe('brightnessToCutoffHz', () => {
  it('maps brightness bounds logarithmically from 900 Hz to 11 kHz', () => {
    expect(brightnessToCutoffHz(0)).toBeCloseTo(900, 1);
    expect(brightnessToCutoffHz(1)).toBeCloseTo(11000, 1);
  });

  it('clamps out-of-range values safely', () => {
    expect(brightnessToCutoffHz(-2)).toBeCloseTo(900, 1);
    expect(brightnessToCutoffHz(5)).toBeCloseTo(11000, 1);
  });

  it('increases monotonically with brightness', () => {
    expect(brightnessToCutoffHz(0.25)).toBeLessThan(brightnessToCutoffHz(0.5));
    expect(brightnessToCutoffHz(0.5)).toBeLessThan(brightnessToCutoffHz(0.75));
  });
});
