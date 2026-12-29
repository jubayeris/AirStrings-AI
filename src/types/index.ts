export type Handedness = 'Left' | 'Right';

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z: number;
}

export interface TimestampedPoint extends Point2D {
  timestamp: number;
}

export interface TrackedHand {
  handedness: Handedness;
  landmarks: Point3D[];
  worldLandmarks: Point3D[];
  timestamp: number;
}

export interface PinchState {
  handedness: Handedness;
  isPinching: boolean;
  distance: number;
  position: Point2D;
  timestamp: number;
}

export type NoteName = 'C' | 'D' | 'Eb' | 'G' | 'Ab';

export interface MusicalNote {
  name: NoteName;
  octave: number;
  label: string;
  frequency: number;
  midi: number;
  index: number;
}

export type StringStatus = 'active' | 'frozen';

export interface VirtualString {
  id: string;
  start: Point2D;
  end: Point2D;
  length: number;
  note: MusicalNote;
  createdAt: number;
  status: StringStatus;
  lastPluckedAt?: number;
  vibrationAmplitude: number;
}

export type CrossingDirection = 'positive' | 'negative';

export interface CrossingEvent {
  stringId: string;
  direction: CrossingDirection;
  intersection: Point2D;
  fingerIndex: number;
  handedness: Handedness;
  velocity: number;
  timestamp: number;
}

export interface AudioSettings {
  masterVolume: number;
  brightness: number;
  isMuted: boolean;
}

export interface TrackingSettings {
  sensitivity: number;
  mirrorCamera: boolean;
}

export type TrackingStatus =
  'idle' | 'initializing' | 'active' | 'no_hands' | 'permission_denied' | 'error';

export type AppMode = 'camera' | 'demo';

export interface InstrumentState {
  trackingStatus: TrackingStatus;
  mode: AppMode;
  activeStringCount: number;
  lastNote: MusicalNote | null;
  errorMessage: string | null;
}
