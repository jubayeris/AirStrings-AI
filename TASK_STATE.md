# AirStrings AI — Task State

## Current Phase

- **Phase 10: GitHub documentation and release** — Completed (All 10 roadmap phases complete)

## Project Identity

- Repository: `AirStrings-AI` (GitHub: `jubayeris`)
- Stack: TypeScript (strict), React 18, Vite 5, `@mediapipe/tasks-vision` (`0.10.35`), HTML Canvas 2D, Web Audio API (Karplus–Strong), Vitest, Playwright, ESLint, Prettier.
- Environment: Node `v18.20.4`, npm `9.2.0`, git `2.39.5`.

## Implemented Functionality

- **Phase 1**: Project initialization, strict TS, Vitest, Playwright config, ESLint, Prettier, `.gitignore`, modular `src/` layout.
- **Phase 2**: Real MediaPipe `HandLandmarker` tracking (`src/vision/handTracker.ts`), landmark processor, skeleton renderer, `useWebcam`, `useHandTracking`, `CameraView`, Demo Mode toggle.
- **Phase 3**: `PinchDetector` with hysteresis and `StringManager` two-hand string creation/stretching/freezing/reset.
- **Phase 4**: Exact 2D `segmentIntersection`, `VelocityCalculator`, and `CrossingDetector` (direction, cooldown, hysteresis).
- **Phase 5**: 24-note equal-tempered `C, D, Eb, G, Ab` scale mapper (`C2`–`G6`) wired into `StringManager`.
- **Phase 6**: Genuine Karplus–Strong (1983) synthesis buffer generator, master filter/limiter effects chain, and polyphonic `KarplusStrongAudioEngine`.
- **Phase 7**: `ParticleSystem`, `renderStrings`, `renderInstrumentScene`, `InstrumentCanvas`, and Demo Mode pointer sweeps.
- **Phase 8**: Modular `ControlPanel`, `AudioControls`, `GestureTutorial`, SVG `BrandLogo`, live note chip, and responsive dark neon CSS.
- **Phase 9**: Expanded Vitest suite (11 files, 37 tests), `e2e/app.spec.ts` Playwright spec, and production bundle verification (`300.77 kB` JS / `95.15 kB` gzip).
- **Phase 10**: `README.md`, `ARCHITECTURE.md`, `LICENSE` (MIT), `.github/workflows/ci.yml` (Node 20 CI with Vitest + Playwright).

## Known Notes / Warnings

- `@playwright/test@1.66.1` requires Node.js `>=20`; local sandbox runs `Node.js 18.20.4`, so `e2e/app.spec.ts` was not executed locally (CI workflow runs on Node 20).
- Live webcam + MediaPipe WASM/model loading from jsDelivr / Google Storage requires a browser with network access and webcam permissions.
- `README.md` includes placeholder references for browser-captured screenshots and a demo video link.

## Next Recommended Action

- Push the repository to `https://github.com/jubayeris/AirStrings-AI` and capture real screenshots + demo video in a local browser.
