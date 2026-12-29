import type { MusicalNote, NoteName } from '../types';
import { clamp } from '../utils/geometry';

export const SCALE_NOTES: readonly NoteName[] = ['C', 'D', 'Eb', 'G', 'Ab'];
export const SCALE_SEMITONES: readonly number[] = [0, 2, 3, 7, 8];
export const TOTAL_DISCRETE_NOTES = 24;
export const BASE_MIDI_NOTE = 36; // C2

export interface NoteMapperOptions {
  minLength: number;
  maxLength: number;
}

export const DEFAULT_NOTE_MAPPER_OPTIONS: NoteMapperOptions = {
  minLength: 0.08,
  maxLength: 0.85,
};

export type MappedNoteLookup = (length: number) => MusicalNote;

/**
 * Equal-tempered frequency (A4 = 440 Hz).
 */
export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Generates the 24 discrete notes across the C, D, Eb, G, Ab scale
 * starting from C2 (MIDI 36) through G6 (MIDI 91).
 */
export function buildNoteTable(
  count: number = TOTAL_DISCRETE_NOTES,
  baseMidi: number = BASE_MIDI_NOTE,
): MusicalNote[] {
  const table: MusicalNote[] = [];

  for (let i = 0; i < count; i += 1) {
    const octaveOffset = Math.floor(i / SCALE_NOTES.length);
    const scaleDegree = i % SCALE_NOTES.length;
    const name = SCALE_NOTES[scaleDegree]!;
    const semitone = SCALE_SEMITONES[scaleDegree]!;
    const midi = baseMidi + octaveOffset * 12 + semitone;
    const octave = Math.floor(midi / 12) - 1;
    const frequency = midiToFrequency(midi);

    table.push({
      name,
      octave,
      label: `${name}${octave}`,
      frequency,
      midi,
      index: i,
    });
  }

  return table;
}

export const NOTE_TABLE: readonly MusicalNote[] = buildNoteTable();

/**
 * Maps string length to one of the 24 discrete musical notes.
 * Longer strings produce lower notes; shorter strings produce higher notes.
 */
export function mapLengthToNote(
  length: number,
  options: Partial<NoteMapperOptions> = {},
): MusicalNote {
  const minLength = options.minLength ?? DEFAULT_NOTE_MAPPER_OPTIONS.minLength;
  const maxLength = options.maxLength ?? DEFAULT_NOTE_MAPPER_OPTIONS.maxLength;
  const span = Math.max(1e-6, maxLength - minLength);

  // Normalized 0 = shortest (highest note), 1 = longest (lowest note).
  const normalizedLength = clamp((length - minLength) / span, 0, 1);
  const inverted = 1 - normalizedLength;
  const rawIndex = Math.round(inverted * (NOTE_TABLE.length - 1));
  const index = clamp(rawIndex, 0, NOTE_TABLE.length - 1);

  return NOTE_TABLE[index]!;
}

export function createNoteMapper(
  options: Partial<NoteMapperOptions> = {},
): MappedNoteLookup {
  return (length: number) => mapLengthToNote(length, options);
}
