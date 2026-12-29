import type { MusicalNote, PinchState, Point2D, VirtualString } from '../types';
import { mapLengthToNote } from '../audio/noteMapper';
import { distance2D } from '../utils/geometry';

export interface StringManagerState {
  strings: VirtualString[];
  activeDraftId: string | null;
}

export interface StringManagerOptions {
  minLength: number;
  maxStrings: number;
  resolveNote: (length: number) => MusicalNote;
}

export const DEFAULT_STRING_MANAGER_OPTIONS: StringManagerOptions = {
  minLength: 0.06,
  maxStrings: 12,
  resolveNote: mapLengthToNote,
};

/**
 * Manages the lifecycle of virtual strings created by simultaneous two-hand
 * pinches: create active draft -> stretch/update note -> freeze on release.
 */
export class StringManager {
  private readonly options: StringManagerOptions;
  private strings: VirtualString[] = [];
  private activeDraftId: string | null = null;
  private idCounter = 1;

  constructor(options: Partial<StringManagerOptions> = {}) {
    this.options = {
      minLength: options.minLength ?? DEFAULT_STRING_MANAGER_OPTIONS.minLength,
      maxStrings: options.maxStrings ?? DEFAULT_STRING_MANAGER_OPTIONS.maxStrings,
      resolveNote: options.resolveNote ?? DEFAULT_STRING_MANAGER_OPTIONS.resolveNote,
    };
  }

  private nextId(): string {
    const id = `str-${this.idCounter}`;
    this.idCounter += 1;
    return id;
  }

  updateFromPinches(pinches: PinchState[], timestamp: number): VirtualString[] {
    const left = pinches.find((p) => p.handedness === 'Left' && p.isPinching);
    const right = pinches.find((p) => p.handedness === 'Right' && p.isPinching);

    if (left && right) {
      this.upsertActiveString(left.position, right.position, timestamp);
    } else if (this.activeDraftId !== null) {
      this.freezeActiveString();
    }

    return this.getStrings();
  }

  private upsertActiveString(start: Point2D, end: Point2D, timestamp: number): void {
    const length = distance2D(start, end);
    const note = this.options.resolveNote(length);

    if (this.activeDraftId !== null) {
      const idx = this.strings.findIndex((s) => s.id === this.activeDraftId);
      if (idx !== -1) {
        const existing = this.strings[idx]!;
        this.strings[idx] = {
          ...existing,
          start: { ...start },
          end: { ...end },
          length,
          note,
          status: 'active',
        };
        return;
      }
    }

    // Drop the oldest frozen string when exceeding maxStrings.
    if (this.strings.length >= this.options.maxStrings) {
      const oldestFrozenIdx = this.strings.findIndex((s) => s.status === 'frozen');
      if (oldestFrozenIdx !== -1) {
        this.strings.splice(oldestFrozenIdx, 1);
      }
    }

    const id = this.nextId();
    this.activeDraftId = id;
    this.strings.push({
      id,
      start: { ...start },
      end: { ...end },
      length,
      note,
      createdAt: timestamp,
      status: 'active',
      vibrationAmplitude: 0,
    });
  }

  private freezeActiveString(): void {
    const idx = this.strings.findIndex((s) => s.id === this.activeDraftId);
    this.activeDraftId = null;
    if (idx === -1) return;

    const current = this.strings[idx]!;
    if (current.length < this.options.minLength) {
      // Discard accidental tiny strings below minimum playable length.
      this.strings.splice(idx, 1);
      return;
    }

    this.strings[idx] = {
      ...current,
      status: 'frozen',
    };
  }

  /**
   * Manually creates a frozen string (used by Demo Mode and tests).
   */
  addFrozenString(
    start: Point2D,
    end: Point2D,
    timestamp: number,
  ): VirtualString | null {
    const length = distance2D(start, end);
    if (length < this.options.minLength) return null;

    if (this.strings.length >= this.options.maxStrings) {
      const oldestFrozenIdx = this.strings.findIndex((s) => s.status === 'frozen');
      if (oldestFrozenIdx !== -1) {
        this.strings.splice(oldestFrozenIdx, 1);
      }
    }

    const created: VirtualString = {
      id: this.nextId(),
      start: { ...start },
      end: { ...end },
      length,
      note: this.options.resolveNote(length),
      createdAt: timestamp,
      status: 'frozen',
      vibrationAmplitude: 0,
    };
    this.strings.push(created);
    return created;
  }

  getStrings(): VirtualString[] {
    return this.strings.map((s) => ({
      ...s,
      start: { ...s.start },
      end: { ...s.end },
    }));
  }

  getState(): StringManagerState {
    return {
      strings: this.getStrings(),
      activeDraftId: this.activeDraftId,
    };
  }

  reset(): void {
    this.strings = [];
    this.activeDraftId = null;
  }
}
