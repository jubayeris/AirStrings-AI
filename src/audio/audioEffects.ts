import { clamp } from '../utils/geometry';

export interface EffectsChainOptions {
  brightness: number;
  masterVolume: number;
  isMuted?: boolean;
}

export interface MasterEffectsChain {
  input: AudioNode;
  filter: BiquadFilterNode;
  compressor: DynamicsCompressorNode;
  masterGain: GainNode;
  update(options: EffectsChainOptions, currentTime: number): void;
  dispose(): void;
}

export function brightnessToCutoffHz(brightness: number): number {
  const b = clamp(brightness, 0, 1);
  // Logarithmic mapping from warm 900 Hz to crisp 11 kHz.
  return 900 * Math.pow(11000 / 900, b);
}

export function createMasterEffectsChain(
  ctx: AudioContext,
  initial: EffectsChainOptions,
): MasterEffectsChain {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = brightnessToCutoffHz(initial.brightness);
  filter.Q.value = 0.85;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.knee.value = 12;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.12;

  const masterGain = ctx.createGain();
  masterGain.gain.value = initial.isMuted ? 0 : clamp(initial.masterVolume, 0, 1);

  filter.connect(compressor);
  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  return {
    input: filter,
    filter,
    compressor,
    masterGain,
    update(options: EffectsChainOptions, currentTime: number) {
      const targetCutoff = brightnessToCutoffHz(options.brightness);
      const targetGain = options.isMuted ? 0 : clamp(options.masterVolume, 0, 1);
      filter.frequency.setTargetAtTime(targetCutoff, currentTime, 0.02);
      masterGain.gain.setTargetAtTime(targetGain, currentTime, 0.015);
    },
    dispose() {
      filter.disconnect();
      compressor.disconnect();
      masterGain.disconnect();
    },
  };
}
