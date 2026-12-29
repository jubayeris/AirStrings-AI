import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { Point3D, TrackedHand } from '../types';
import { normalizeHandedness } from './landmarkProcessor';

export interface HandTrackerOptions {
  maxHands?: number;
  minDetectionConfidence?: number;
  minTrackingConfidence?: number;
  minPresenceConfidence?: number;
  wasmBasePath?: string;
  modelAssetPath?: string;
}

export interface HandTrackerService {
  initialize(): Promise<void>;
  detect(video: HTMLVideoElement, timestampMs: number): TrackedHand[];
  updateSensitivity(sensitivity: number): void;
  isInitialized(): boolean;
  dispose(): void;
}

const DEFAULT_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm';
const DEFAULT_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function mapLandmarks(
  raw: Array<{ x: number; y: number; z: number }> | undefined,
): Point3D[] {
  if (!raw) return [];
  return raw.map((lm) => ({ x: lm.x, y: lm.y, z: lm.z }));
}

export class MediaPipeHandTracker implements HandTrackerService {
  private landmarker: HandLandmarker | null = null;
  private initializing: Promise<void> | null = null;
  private lastTimestampMs = -1;
  private readonly options: Required<HandTrackerOptions>;

  constructor(options: HandTrackerOptions = {}) {
    this.options = {
      maxHands: options.maxHands ?? 2,
      minDetectionConfidence: options.minDetectionConfidence ?? 0.55,
      minTrackingConfidence: options.minTrackingConfidence ?? 0.5,
      minPresenceConfidence: options.minPresenceConfidence ?? 0.5,
      wasmBasePath: options.wasmBasePath ?? DEFAULT_WASM_PATH,
      modelAssetPath: options.modelAssetPath ?? DEFAULT_MODEL_PATH,
    };
  }

  async initialize(): Promise<void> {
    if (this.landmarker) return;
    if (this.initializing) return this.initializing;

    this.initializing = (async () => {
      const vision = await FilesetResolver.forVisionTasks(this.options.wasmBasePath);

      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: this.options.modelAssetPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: this.options.maxHands,
          minHandDetectionConfidence: this.options.minDetectionConfidence,
          minTrackingConfidence: this.options.minTrackingConfidence,
          minHandPresenceConfidence: this.options.minPresenceConfidence,
        });
      } catch {
        // Fallback to CPU delegate when WebGL/GPU initialization fails.
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: this.options.modelAssetPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: this.options.maxHands,
          minHandDetectionConfidence: this.options.minDetectionConfidence,
          minTrackingConfidence: this.options.minTrackingConfidence,
          minHandPresenceConfidence: this.options.minPresenceConfidence,
        });
      }
      this.lastTimestampMs = -1;
    })();

    try {
      await this.initializing;
    } finally {
      this.initializing = null;
    }
  }

  isInitialized(): boolean {
    return this.landmarker !== null;
  }

  updateSensitivity(sensitivity: number): void {
    const clamped = Math.min(1, Math.max(0, sensitivity));
    // Higher sensitivity lowers confidence thresholds slightly for responsiveness.
    const confidence = 0.85 - clamped * 0.5;
    this.options.minDetectionConfidence = confidence;
    this.options.minTrackingConfidence = Math.max(0.25, confidence - 0.05);
    this.options.minPresenceConfidence = Math.max(0.25, confidence - 0.05);

    if (this.landmarker) {
      void this.landmarker.setOptions({
        minHandDetectionConfidence: this.options.minDetectionConfidence,
        minTrackingConfidence: this.options.minTrackingConfidence,
        minHandPresenceConfidence: this.options.minPresenceConfidence,
      });
    }
  }

  detect(video: HTMLVideoElement, timestampMs: number): TrackedHand[] {
    if (!this.landmarker) return [];
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return [];
    }

    // MediaPipe VIDEO mode requires strictly monotonically increasing timestamps.
    const safeTimestamp =
      timestampMs <= this.lastTimestampMs ? this.lastTimestampMs + 1 : timestampMs;
    this.lastTimestampMs = safeTimestamp;

    const result = this.landmarker.detectForVideo(video, safeTimestamp);
    if (!result.landmarks || result.landmarks.length === 0) {
      return [];
    }

    const hands: TrackedHand[] = [];
    for (let i = 0; i < result.landmarks.length; i += 1) {
      const landmarks = mapLandmarks(result.landmarks[i]);
      if (landmarks.length !== 21) continue;

      const worldLandmarks = mapLandmarks(result.worldLandmarks?.[i]);
      const rawLabel = result.handedness?.[i]?.[0]?.categoryName;

      hands.push({
        handedness: normalizeHandedness(rawLabel),
        landmarks,
        worldLandmarks,
        timestamp: safeTimestamp,
      });
    }

    return hands;
  }

  dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.lastTimestampMs = -1;
    this.initializing = null;
  }
}
