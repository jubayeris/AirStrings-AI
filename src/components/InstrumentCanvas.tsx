import { useEffect, useRef } from 'react';
import type { MusicalNote, TrackedHand, VirtualString } from '../types';
import { CrossingDetector, PinchDetector, StringManager } from '../gestures';
import { ParticleSystem, renderInstrumentScene } from '../graphics';
import type { AudioEngineService } from '../audio/audioEngine';

export interface InstrumentCanvasProps {
  handsRef: React.MutableRefObject<TrackedHand[]>;
  audioEngine: AudioEngineService;
  isCameraActive: boolean;
  isDemoMode: boolean;
  resetToken: number;
  onStringCountChange?: (count: number) => void;
  onNotePlucked?: (note: MusicalNote, velocity: number) => void;
}

function seedDemoStrings(manager: StringManager, now: number): void {
  manager.reset();
  // Five horizontal strings of progressively shorter length -> C, D, Eb, G, Ab palette.
  const layouts: Array<[number, number, number, number]> = [
    [0.12, 0.24, 0.88, 0.24],
    [0.18, 0.37, 0.82, 0.37],
    [0.24, 0.5, 0.76, 0.5],
    [0.3, 0.63, 0.7, 0.63],
    [0.36, 0.76, 0.64, 0.76],
  ];
  for (const [x1, y1, x2, y2] of layouts) {
    manager.addFrozenString({ x: x1, y: y1 }, { x: x2, y: y2 }, now);
  }
}

/**
 * Orchestrates gesture recognition, geometric crossing detection, Karplus–Strong
 * audio triggering, vibrating strings, and particles inside a single
 * requestAnimationFrame loop without causing per-frame React re-renders.
 */
export function InstrumentCanvas({
  handsRef,
  audioEngine,
  isCameraActive,
  isDemoMode,
  resetToken,
  onStringCountChange,
  onNotePlucked,
}: InstrumentCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stringManagerRef = useRef<StringManager>(new StringManager());
  const pinchDetectorRef = useRef<PinchDetector>(new PinchDetector());
  const crossingDetectorRef = useRef<CrossingDetector>(new CrossingDetector());
  const particlesRef = useRef<ParticleSystem>(new ParticleSystem());
  const pluckStateRef = useRef(
    new Map<string, { lastPluckedAt: number; amplitude: number }>(),
  );
  const onCountRef = useRef(onStringCountChange);
  const onNoteRef = useRef(onNotePlucked);

  onCountRef.current = onStringCountChange;
  onNoteRef.current = onNotePlucked;

  // Handle Reset Instrument button
  useEffect(() => {
    stringManagerRef.current.reset();
    pinchDetectorRef.current.reset();
    crossingDetectorRef.current.reset();
    particlesRef.current.clear();
    pluckStateRef.current.clear();
    if (isDemoMode) {
      seedDemoStrings(stringManagerRef.current, performance.now());
    }
    onCountRef.current?.(stringManagerRef.current.getStrings().length);
  }, [resetToken, isDemoMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastFrameTime = performance.now();
    let lastReportedCount = -1;

    const reportCount = (count: number) => {
      if (count !== lastReportedCount) {
        lastReportedCount = count;
        onCountRef.current?.(count);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const triggerCrossing = (
      stringList: VirtualString[],
      stringId: string,
      intersectionX: number,
      intersectionY: number,
      velocity: number,
      timestamp: number,
      rect: DOMRect,
    ) => {
      const target = stringList.find((s) => s.id === stringId);
      if (!target) return;

      const vel = Math.max(0.2, velocity);
      audioEngine.pluck(target.note, vel);
      pluckStateRef.current.set(stringId, {
        lastPluckedAt: timestamp,
        amplitude: 0.4 + vel * 0.6,
      });
      particlesRef.current.spawnPluckBurst(
        intersectionX * rect.width,
        intersectionY * rect.height,
        vel,
      );
      onNoteRef.current?.(target.note, vel);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDemoMode) return;
      const rect = canvas.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
      const now = performance.now();

      const strings = stringManagerRef.current.getStrings();
      const events = crossingDetectorRef.current.checkPointerMove(
        `pointer-${e.pointerId}`,
        'Right',
        8,
        { x: nx, y: ny },
        strings,
        now,
      );

      for (const evt of events) {
        triggerCrossing(
          strings,
          evt.stringId,
          evt.intersection.x,
          evt.intersection.y,
          evt.velocity,
          now,
          rect,
        );
      }
    };

    const handlePointerDown = () => {
      void audioEngine.unlock();
    };

    const drawFrame = (now: number) => {
      const dtSec = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const rect = canvas.getBoundingClientRect();

      let strings: VirtualString[];
      const hands = isCameraActive ? handsRef.current : [];

      if (isCameraActive) {
        const pinches = pinchDetectorRef.current.update(hands, now);
        strings = stringManagerRef.current.updateFromPinches(pinches, now);
        const crossings = crossingDetectorRef.current.update(hands, strings, now);

        for (const evt of crossings) {
          triggerCrossing(
            strings,
            evt.stringId,
            evt.intersection.x,
            evt.intersection.y,
            evt.velocity,
            now,
            rect,
          );
        }
      } else {
        strings = stringManagerRef.current.getStrings();
      }

      // Attach latest pluck vibration state for rendering
      const renderedStrings = strings.map((s) => {
        const pluck = pluckStateRef.current.get(s.id);
        if (!pluck) return s;
        return {
          ...s,
          lastPluckedAt: pluck.lastPluckedAt,
          vibrationAmplitude: pluck.amplitude,
        };
      });

      reportCount(renderedStrings.length);
      particlesRef.current.update(dtSec);
      renderInstrumentScene(ctx, hands, renderedStrings, particlesRef.current, {
        width: rect.width,
        height: rect.height,
        timeSec: now / 1000,
      });

      rafId = requestAnimationFrame(drawFrame);
    };

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [audioEngine, handsRef, isCameraActive, isDemoMode]);

  return (
    <canvas
      ref={canvasRef}
      className={`instrument-canvas ${isDemoMode ? 'interactive' : ''}`.trim()}
      aria-label="Virtual strings instrument canvas"
    />
  );
}
