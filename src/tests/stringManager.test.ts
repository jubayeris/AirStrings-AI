import { describe, expect, it } from 'vitest';
import type { MusicalNote, PinchState } from '../types';
import { StringManager } from '../gestures/stringManager';

function makePinch(
  handedness: 'Left' | 'Right',
  isPinching: boolean,
  x: number,
  y: number,
  timestamp = 100,
): PinchState {
  return {
    handedness,
    isPinching,
    distance: isPinching ? 0.02 : 0.12,
    position: { x, y },
    timestamp,
  };
}

function mockNoteResolver(length: number): MusicalNote {
  const octave = length > 0.4 ? 3 : 4;
  return {
    name: 'C',
    octave,
    label: `C${octave}`,
    frequency: octave === 3 ? 130.81 : 261.63,
    midi: octave === 3 ? 48 : 60,
    index: octave === 3 ? 0 : 5,
  };
}

describe('StringManager', () => {
  it('creates an active string when both hands pinch and freezes it on release', () => {
    const manager = new StringManager({
      minLength: 0.05,
      maxStrings: 4,
      resolveNote: mockNoteResolver,
    });

    // Both hands pinch -> active draft string created
    let strings = manager.updateFromPinches(
      [makePinch('Left', true, 0.2, 0.5, 10), makePinch('Right', true, 0.5, 0.5, 10)],
      10,
    );
    expect(strings).toHaveLength(1);
    expect(strings[0]?.status).toBe('active');
    expect(strings[0]?.length).toBeCloseTo(0.3);
    expect(strings[0]?.note.label).toBe('C4');

    // Stretch wider while still pinching -> updates same string & note
    strings = manager.updateFromPinches(
      [makePinch('Left', true, 0.1, 0.5, 20), makePinch('Right', true, 0.7, 0.5, 20)],
      20,
    );
    expect(strings).toHaveLength(1);
    expect(strings[0]?.length).toBeCloseTo(0.6);
    expect(strings[0]?.note.label).toBe('C3');

    // Release -> freezes string at last coordinates and retains note
    strings = manager.updateFromPinches(
      [makePinch('Left', false, 0.1, 0.5, 30), makePinch('Right', false, 0.7, 0.5, 30)],
      30,
    );
    expect(strings).toHaveLength(1);
    expect(strings[0]?.status).toBe('frozen');
    expect(strings[0]?.note.label).toBe('C3');
  });

  it('discards accidental strings shorter than minLength on release', () => {
    const manager = new StringManager({
      minLength: 0.1,
      maxStrings: 4,
      resolveNote: mockNoteResolver,
    });

    manager.updateFromPinches(
      [makePinch('Left', true, 0.5, 0.5, 10), makePinch('Right', true, 0.53, 0.5, 10)],
      10,
    );
    const strings = manager.updateFromPinches(
      [
        makePinch('Left', false, 0.5, 0.5, 20),
        makePinch('Right', false, 0.53, 0.5, 20),
      ],
      20,
    );
    expect(strings).toHaveLength(0);
  });

  it('supports multiple frozen strings and drops oldest when maxStrings is reached', () => {
    const manager = new StringManager({
      minLength: 0.05,
      maxStrings: 2,
      resolveNote: mockNoteResolver,
    });

    const s1 = manager.addFrozenString({ x: 0.1, y: 0.2 }, { x: 0.5, y: 0.2 }, 1);
    const s2 = manager.addFrozenString({ x: 0.1, y: 0.5 }, { x: 0.5, y: 0.5 }, 2);
    const s3 = manager.addFrozenString({ x: 0.1, y: 0.8 }, { x: 0.5, y: 0.8 }, 3);

    expect(s1?.id).not.toBe(s2?.id);
    expect(s2?.id).not.toBe(s3?.id);

    const remaining = manager.getStrings();
    expect(remaining).toHaveLength(2);
    expect(remaining.map((s) => s.id)).toEqual([s2?.id, s3?.id]);

    manager.reset();
    expect(manager.getStrings()).toHaveLength(0);
  });
});
