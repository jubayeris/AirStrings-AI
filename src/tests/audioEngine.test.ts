import { describe, expect, it, vi } from 'vitest';
import { KarplusStrongAudioEngine } from '../audio/audioEngine';
import { NOTE_TABLE } from '../audio/noteMapper';

function createMockAudioContext() {
  const closed = { value: false };
  const resumed = { value: false };
  const sources: Array<{
    onended: (() => void) | null;
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
    connect: ReturnType<typeof vi.fn>;
  }> = [];

  const mockParam = () => ({
    value: 0,
    setTargetAtTime: vi.fn(),
  });

  const ctx = {
    sampleRate: 44100,
    currentTime: 0,
    state: 'suspended' as AudioContextState,
    destination: {},
    resume: vi.fn(async () => {
      resumed.value = true;
      ctx.state = 'running';
    }),
    close: vi.fn(async () => {
      closed.value = true;
      ctx.state = 'closed';
    }),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass',
      frequency: mockParam(),
      Q: mockParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createDynamicsCompressor: vi.fn(() => ({
      threshold: mockParam(),
      knee: mockParam(),
      ratio: mockParam(),
      attack: mockParam(),
      release: mockParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: mockParam(),
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createBuffer: vi.fn((_channels: number, length: number) => ({
      length,
      copyToChannel: vi.fn(),
    })),
    createBufferSource: vi.fn(() => {
      const source = {
        buffer: null as unknown,
        onended: null as (() => void) | null,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      sources.push(source);
      return source;
    }),
  };

  return { ctx: ctx as unknown as AudioContext, sources, closed, resumed };
}

describe('KarplusStrongAudioEngine', () => {
  it('unlocks suspended AudioContext and triggers polyphonic voices', async () => {
    const mock = createMockAudioContext();
    const engine = new KarplusStrongAudioEngine(
      { masterVolume: 0.8, brightness: 0.7, isMuted: false },
      () => mock.ctx,
    );

    await engine.unlock();
    expect(mock.resumed.value).toBe(true);

    engine.pluck(NOTE_TABLE[0]!, 0.7);
    engine.pluck(NOTE_TABLE[5]!, 0.9);
    expect(engine.getActiveVoiceCount()).toBe(2);
    expect(mock.sources).toHaveLength(2);
    expect(mock.sources[0]?.start).toHaveBeenCalledTimes(1);

    // Simulate source ending and verify cleanup
    mock.sources[0]?.onended?.();
    expect(engine.getActiveVoiceCount()).toBe(1);
    expect(mock.sources[0]?.disconnect).toHaveBeenCalledTimes(1);

    engine.dispose();
    expect(engine.getActiveVoiceCount()).toBe(0);
    expect(mock.closed.value).toBe(true);
  });

  it('skips pluck generation while muted', () => {
    const mock = createMockAudioContext();
    const engine = new KarplusStrongAudioEngine({ isMuted: true }, () => mock.ctx);

    engine.pluck(NOTE_TABLE[0]!, 0.8);
    expect(engine.getActiveVoiceCount()).toBe(0);
    expect(mock.sources).toHaveLength(0);
  });
});
