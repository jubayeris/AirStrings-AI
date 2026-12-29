import { describe, expect, it } from 'vitest';
import {
  mapLengthToNote,
  midiToFrequency,
  NOTE_TABLE,
  SCALE_NOTES,
  TOTAL_DISCRETE_NOTES,
} from '../audio/noteMapper';

describe('noteMapper', () => {
  it('generates exactly 24 discrete notes across C, D, Eb, G, Ab', () => {
    expect(NOTE_TABLE).toHaveLength(TOTAL_DISCRETE_NOTES);
    expect(TOTAL_DISCRETE_NOTES).toBe(24);
    for (const note of NOTE_TABLE) {
      expect(SCALE_NOTES).toContain(note.name);
      expect(note.label).toBe(`${note.name}${note.octave}`);
    }
    expect(NOTE_TABLE[0]?.label).toBe('C2');
    expect(NOTE_TABLE[23]?.label).toBe('G6');
  });

  it('produces strictly increasing equal-tempered frequencies', () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 5);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);

    for (let i = 1; i < NOTE_TABLE.length; i += 1) {
      expect(NOTE_TABLE[i]!.frequency).toBeGreaterThan(NOTE_TABLE[i - 1]!.frequency);
    }
  });

  it('maps longer strings to lower notes and shorter strings to higher notes', () => {
    const longest = mapLengthToNote(0.95, { minLength: 0.1, maxLength: 0.9 });
    const middle = mapLengthToNote(0.5, { minLength: 0.1, maxLength: 0.9 });
    const shortest = mapLengthToNote(0.05, { minLength: 0.1, maxLength: 0.9 });

    expect(longest.index).toBe(0);
    expect(shortest.index).toBe(23);
    expect(longest.frequency).toBeLessThan(middle.frequency);
    expect(middle.frequency).toBeLessThan(shortest.frequency);
  });
});
