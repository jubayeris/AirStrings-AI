import type { AudioSettings, MusicalNote } from '../types';
import { clamp } from '../utils/geometry';
import { createMasterEffectsChain, type MasterEffectsChain } from './audioEffects';
import { generateKarplusStrongBuffer } from './karplusStrong';

export interface AudioEngineService {
  unlock(): Promise<void>;
  pluck(note: MusicalNote, velocity: number): void;
  updateSettings(settings: AudioSettings): void;
  getActiveVoiceCount(): number;
  dispose(): void;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 0.75,
  brightness: 0.65,
  isMuted: false,
};

interface ActiveVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const MAX_POLYPHONY = 16;

export class KarplusStrongAudioEngine implements AudioEngineService {
  private ctx: AudioContext | null = null;
  private chain: MasterEffectsChain | null = null;
  private settings: AudioSettings;
  private readonly activeVoices = new Set<ActiveVoice>();
  private readonly createContext: () => AudioContext;

  constructor(
    initialSettings: Partial<AudioSettings> = {},
    createContext?: () => AudioContext,
  ) {
    this.settings = {
      masterVolume: initialSettings.masterVolume ?? DEFAULT_AUDIO_SETTINGS.masterVolume,
      brightness: initialSettings.brightness ?? DEFAULT_AUDIO_SETTINGS.brightness,
      isMuted: initialSettings.isMuted ?? DEFAULT_AUDIO_SETTINGS.isMuted,
    };
    this.createContext =
      createContext ??
      (() => {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        return new AudioCtx();
      });
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.chain) return this.ctx;
    if (typeof window === 'undefined' && !this.createContext) return null;

    const ctx = this.createContext();
    this.ctx = ctx;
    this.chain = createMasterEffectsChain(ctx, this.settings);
    return ctx;
  }

  async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  }

  pluck(note: MusicalNote, velocity: number): void {
    if (this.settings.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.chain) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    // Enforce polyphony cap by stopping the oldest active voice.
    if (this.activeVoices.size >= MAX_POLYPHONY) {
      const oldest = this.activeVoices.values().next().value as ActiveVoice | undefined;
      if (oldest) {
        this.cleanupVoice(oldest);
      }
    }

    const vel = clamp(velocity, 0.08, 1);
    const effectiveBrightness = clamp(
      this.settings.brightness * (0.6 + vel * 0.4),
      0,
      1,
    );
    // Lower notes ring longer than high notes.
    const durationSec = clamp(2.8 - (note.midi - 36) * 0.025, 1.2, 3.0);

    const pcm = generateKarplusStrongBuffer({
      frequency: note.frequency,
      sampleRate: ctx.sampleRate,
      durationSec,
      velocity: vel,
      brightness: effectiveBrightness,
    });

    const buffer = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
    buffer.copyToChannel(pcm as Float32Array<ArrayBuffer>, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0.25 + vel * 0.55;

    source.connect(voiceGain);
    voiceGain.connect(this.chain.input);

    const voice: ActiveVoice = { source, gain: voiceGain };
    this.activeVoices.add(voice);

    source.onended = () => {
      this.activeVoices.delete(voice);
      source.disconnect();
      voiceGain.disconnect();
    };

    source.start(ctx.currentTime);
  }

  private cleanupVoice(voice: ActiveVoice): void {
    this.activeVoices.delete(voice);
    try {
      voice.source.stop();
    } catch {
      // Ignore if already stopped.
    }
    voice.source.disconnect();
    voice.gain.disconnect();
  }

  updateSettings(settings: AudioSettings): void {
    this.settings = {
      masterVolume: clamp(settings.masterVolume, 0, 1),
      brightness: clamp(settings.brightness, 0, 1),
      isMuted: settings.isMuted,
    };

    if (this.ctx && this.chain) {
      this.chain.update(this.settings, this.ctx.currentTime);
    }
  }

  getActiveVoiceCount(): number {
    return this.activeVoices.size;
  }

  dispose(): void {
    for (const voice of Array.from(this.activeVoices)) {
      this.cleanupVoice(voice);
    }
    if (this.chain) {
      this.chain.dispose();
      this.chain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
