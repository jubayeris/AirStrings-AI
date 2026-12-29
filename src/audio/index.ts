export {
  SCALE_NOTES,
  SCALE_SEMITONES,
  TOTAL_DISCRETE_NOTES,
  BASE_MIDI_NOTE,
  DEFAULT_NOTE_MAPPER_OPTIONS,
  NOTE_TABLE,
  midiToFrequency,
  buildNoteTable,
  mapLengthToNote,
  createNoteMapper,
} from './noteMapper';
export type { NoteMapperOptions, MappedNoteLookup } from './noteMapper';
export { generateKarplusStrongBuffer } from './karplusStrong';
export type { KarplusStrongParams } from './karplusStrong';
export { brightnessToCutoffHz, createMasterEffectsChain } from './audioEffects';
export type { EffectsChainOptions, MasterEffectsChain } from './audioEffects';
export { KarplusStrongAudioEngine, DEFAULT_AUDIO_SETTINGS } from './audioEngine';
export type { AudioEngineService } from './audioEngine';
