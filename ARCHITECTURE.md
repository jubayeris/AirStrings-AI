# AirStrings AI — Architecture

AirStrings AI separates **MediaPipe vision inference**, **geometry/gesture processing**, **Karplus–Strong audio synthesis**, and **HTML Canvas 2D rendering** from React state so real-time interaction never triggers per-frame React re-renders.

## Runtime Data Flow

```text
Webcam (<video>)
  -> useHandTracking (MediaPipe HandLandmarker, VIDEO mode, monotonic timestamps)
  -> handsRef (mutable ref; no per-frame React state updates)
  -> InstrumentCanvas requestAnimationFrame loop:
       1. PinchDetector.update(hands, now)        // hysteresis thumb-index pinch
       2. StringManager.updateFromPinches(...)    // active draft -> freeze on release
       3. CrossingDetector.update(hands, ...)     // exact 2D segment intersection + direction + cooldown
       4. VelocityCalculator                      // timestamped speed -> [0, 1] intensity
       5. KarplusStrongAudioEngine.pluck(...)     // PCM buffer -> BiquadFilter -> Compressor -> Gain
       6. ParticleSystem + renderInstrumentScene  // vibrating strings, sparks, ripples, hand skeletons
  -> Throttled React callbacks (only on status, hand count, string count, or plucked note change)
```

## Module Responsibilities

### `src/vision/`

- **`handTracker.ts`**: Wraps `@mediapipe/tasks-vision` `HandLandmarker` (2 hands, 21 landmarks/hand, GPU delegate with CPU fallback, strict monotonic timestamps, sensitivity adjustment, `dispose()`).
- **`landmarkProcessor.ts`**: Defines the 21 MediaPipe `HAND_CONNECTIONS`, fingertip/wrist extraction, handedness normalization, mirroring, and normalized-to-canvas projection.
- **`gestureDetector.ts`**: Bridges tracked hands to `PinchDetector`.

### `src/gestures/`

- **`pinchDetector.ts`**: Computes thumb-tip (`4`) to index-tip (`8`) distance with separate enter/exit hysteresis thresholds and resets state on tracking loss.
- **`stringManager.ts`**: Manages active two-hand string drafts, live stretching/note updates, freezing on release, minimum-length discard, `maxStrings` cap (`12`), `addFrozenString` (Demo Mode), and `reset()`.
- **`crossingDetector.ts`**: Detects exact segment intersections between consecutive timestamped fingertip positions and virtual strings, computes crossing direction via signed cross product, enforces cooldown (`140 ms`) and perpendicular clearance hysteresis (`0.015`), and supports `checkPointerMove` for Demo Mode.
- **`velocityCalculator.ts`**: Converts timestamped coordinates into instantaneous speed and normalized `[0, 1]` pluck intensity.

### `src/audio/`

- **`noteMapper.ts`**: Generates the 24 equal-tempered discrete notes (`C2`–`G6`, A4 = 440 Hz) on `C, D, Eb, G, Ab`. Maps longer strings to lower pitches and shorter strings to higher pitches.
- **`karplusStrong.ts`**: Implements the Karplus–Strong (1983) plucked-string feedback delay loop with shaped noise excitation, DC-offset removal, two-point averaging lowpass filter, damping decay, 20 ms fade-out, and `0.95` peak ceiling.
- **`audioEffects.ts`**: Builds the master `BiquadFilterNode` (logarithmic 900 Hz–11 kHz lowpass) → `DynamicsCompressorNode` (anti-clipping limiter) → `GainNode` chain.
- **`audioEngine.ts`**: Handles autoplay `unlock()`, 16-voice polyphony cap, `AudioBufferSourceNode` cleanup on `onended`, live settings updates, and `dispose()`.

### `src/graphics/`

- **`handRenderer.ts`**: Draws 21-landmark skeletons, wrist badges (`L`/`R`), joints, and glowing fingertips.
- **`stringRenderer.ts`**: Renders active draft strings (dashed glow) and frozen strings with damped sinusoidal vibration and centered note + octave badges.
- **`particleEffects.ts`**: Spawns pluck spark bursts and expanding sound-feedback ripples (capped at 180 particles).
- **`canvasRenderer.ts`**: Composes the unified Canvas 2D frame.

### `src/components/` & `src/hooks/`

- **`useWebcam.ts`**: Manages `getUserMedia`, permission denial, missing/busy device errors, disconnect listeners, and track teardown.
- **`useHandTracking.ts`**: Owns the MediaPipe tracker instance and inference loop.
- **`CameraView.tsx` & `InstrumentCanvas.tsx`**: Layered `<video>` + DPR-scaled `<canvas>` stage supporting both Webcam and Demo modes.
- **`ControlPanel.tsx`, `AudioControls.tsx`, `GestureTutorial.tsx`, `StatusIndicator.tsx`**: Stateless, accessible UI controls composed cleanly inside `App.tsx`.
