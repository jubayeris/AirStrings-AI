# AirStrings AI

Real-time AI-powered virtual musical instrument built with **TypeScript**, **React**, **Vite**, **Google MediaPipe Hand Landmarker**, **HTML Canvas 2D**, and a genuine **Karplus–Strong (1983)** physical-modeling audio engine via the **Web Audio API**.

Create floating musical strings in mid-air by pinching with both hands, tune their pitch by stretching their length, and pluck them by sweeping your fingertips through them — with **zero prerecorded instrument samples**.

## Features

- **Dual-Hand Tracking**: Real-time 21-landmark detection per hand via MediaPipe `HandLandmarker` (`@mediapipe/tasks-vision`), mirrored camera view, skeleton overlay, GPU delegate with CPU fallback, and tracking-loss handling.
- **Two-Hand String Creation**: Simultaneous thumb-index pinches (with hysteresis) create and stretch virtual strings; releasing pinches leaves them floating in mid-air with their assigned pitch.
- **24-Note Equal-Tempered Scale**: Discrete mapping across `C, D, Eb, G, Ab` (`C2` to `G6`, A4 = 440 Hz). Longer strings play lower notes; shorter strings play higher notes.
- **Exact Crossing Detection**: Line-segment intersection math between consecutive timestamped fingertip positions and virtual strings, with crossing direction, cooldown (`140 ms`), and hysteresis clearance.
- **Velocity-Mapped Expression**: Fingertip speed drives excitation amplitude, harmonic brightness, and visual pluck intensity.
- **Karplus–Strong Audio Synthesis**: Shaped noise excitation burst, DC-offset removal, frequency-sized feedback delay line, two-point averaging filter with damping decay, logarithmic lowpass `BiquadFilterNode`, `DynamicsCompressorNode` anti-clipping limiter, and 16-voice polyphony.
- **Camera-Disabled Demo Mode**: Five pre-tuned virtual strings playable immediately with mouse or touch sweeps using real geometric crossing detection and Karplus–Strong synthesis.
- **Responsive Neon UI**: Modular controls for Start/Stop Camera, Demo Mode, Reset Instrument, Master Volume, Brightness, Mute, Tracking Sensitivity, Mirror Camera, and live telemetry.

## Technology Stack

- **Frontend**: React 18, TypeScript (strict), Vite 5, HTML Canvas 2D
- **Computer Vision**: `@mediapipe/tasks-vision` (Hand Landmarker)
- **Audio**: Web Audio API + custom Karplus–Strong synthesis
- **Testing & Quality**: Vitest, Playwright, ESLint, Prettier, GitHub Actions CI

## Installation & Quick Start

```bash
git clone https://github.com/jubayeris/AirStrings-AI.git
cd AirStrings-AI
npm install
npm run dev
```

Open `http://localhost:5173` in a modern Chromium/Chrome browser.

### Available Scripts

| Command                | Description                                        |
| ---------------------- | -------------------------------------------------- |
| `npm run dev`          | Start Vite development server                      |
| `npm run build`        | Type-check and build production bundle to `dist/`  |
| `npm run preview`      | Preview production build locally                   |
| `npm run typecheck`    | Run strict TypeScript checking (`tsc -b --noEmit`) |
| `npm run lint`         | Run ESLint across the repository                   |
| `npm run format`       | Format code with Prettier                          |
| `npm run format:check` | Verify Prettier formatting                         |
| `npm test`             | Run Vitest unit tests                              |
| `npm run test:e2e`     | Run Playwright E2E tests (requires Node.js 20+)    |

## Gesture Usage Instructions

1. Click **Start Camera** and grant webcam access (or click **Demo Mode** to play without a camera).
2. Pinch your **thumb and index finger** together on both hands simultaneously.
3. Pull your hands apart or bring them closer to adjust the **string length and musical note** (displayed on the string badge).
4. Release the pinches to leave the string **floating** in space.
5. Sweep any fingertip through a floating string to **pluck** it. Faster sweeps produce louder, brighter sounds.
6. Use **Reset Instrument** to clear all strings, or **Mute Audio** / **Master Volume** / **Brightness** to shape your sound.

## Architecture Overview

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the complete module breakdown and data-flow diagram.

```text
src/
  components/   CameraView, InstrumentCanvas, ControlPanel, AudioControls, GestureTutorial, StatusIndicator
  vision/       handTracker, landmarkProcessor, gestureDetector
  gestures/     pinchDetector, stringManager, crossingDetector, velocityCalculator
  audio/        karplusStrong, audioEngine, audioEffects, noteMapper
  graphics/     canvasRenderer, stringRenderer, handRenderer, particleEffects
  hooks/        useWebcam, useHandTracking
  utils/        geometry
  types/        shared strict domain types
  tests/        Vitest unit test suites
e2e/            Playwright E2E tests
```

## Screenshots

### Demo Mode (Active Plucking & Particles)

![AirStrings AI Demo Mode with vibrating strings, ripples, particle sparks, and live C4 readout](./docs/screenshots/demo-mode.png)

### Camera Mode (Ready Workspace)

![AirStrings AI Camera Mode ready workspace showing controls, audio synthesis sliders, telemetry, and gesture guide](./docs/screenshots/camera-mode.png)

_This screenshot shows the Camera Mode ready state before enabling a physical webcam; swap it with a live webcam hand-tracking capture once tested locally._

## Demo Video

_Add a short walkthrough link (YouTube / GitHub release asset) showing two-hand string creation, stretching pitch changes, and polyphonic plucking._

## Testing

Unit tests cover geometry intersections, pinch hysteresis, string lifecycle, crossing direction/cooldown, velocity calculation, 24-note equal-tempered mapping, Karplus–Strong buffer generation, filter mapping, particle limits, and audio engine lifecycle.

```bash
npm test
```

Playwright E2E tests (`e2e/app.spec.ts`) run automatically on **Node.js 20** in GitHub Actions CI.

## License

Released under the [MIT License](./LICENSE).
