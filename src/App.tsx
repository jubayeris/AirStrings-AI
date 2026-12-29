import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_AUDIO_SETTINGS, KarplusStrongAudioEngine } from './audio/audioEngine';
import {
  AudioControls,
  CameraView,
  ControlPanel,
  GestureTutorial,
  StatusIndicator,
} from './components';
import { useHandTracking, useWebcam } from './hooks';
import type { AppMode, AudioSettings, MusicalNote, TrackingStatus } from './types';

function BrandLogo() {
  return (
    <svg
      className="brand-mark-svg"
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="as-grad" x1="0" y1="0" x2="36" y2="36">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#as-grad)" opacity="0.2" />
      <rect
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="url(#as-grad)"
        strokeWidth="1.5"
      />
      <path
        d="M8 12C14 8 22 16 28 12"
        stroke="#22d3ee"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8 18C14 23 22 13 28 18"
        stroke="#f8fafc"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8 24C14 20 22 28 28 24"
        stroke="#a855f7"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function App() {
  const audioEngineRef = useRef<KarplusStrongAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new KarplusStrongAudioEngine(DEFAULT_AUDIO_SETTINGS);
  }

  const [mode, setMode] = useState<AppMode>('camera');
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [sensitivity, setSensitivity] = useState(0.6);
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>('idle');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [detectedHands, setDetectedHands] = useState(0);
  const [activeStrings, setActiveStrings] = useState(0);
  const [lastNote, setLastNote] = useState<MusicalNote | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const [audioSettings, setAudioSettings] =
    useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);

  useEffect(() => {
    const engine = audioEngineRef.current;
    return () => {
      engine?.dispose();
    };
  }, []);

  useEffect(() => {
    audioEngineRef.current?.updateSettings(audioSettings);
  }, [audioSettings]);

  const { videoRef, isStreaming, errorStatus, errorMessage, startWebcam, stopWebcam } =
    useWebcam();

  const handleStatusChange = useCallback(
    (status: TrackingStatus, message?: string | null) => {
      setTrackingStatus(status);
      setTrackingError(message ?? null);
    },
    [],
  );

  const { handsRef } = useHandTracking({
    videoRef,
    isActive: mode === 'camera' && isStreaming,
    mirrorCamera,
    sensitivity,
    onStatusChange: handleStatusChange,
    onHandCountChange: setDetectedHands,
  });

  const handleStartCamera = useCallback(async () => {
    void audioEngineRef.current?.unlock();
    setMode('camera');
    setTrackingError(null);
    setTrackingStatus('initializing');
    const started = await startWebcam();
    if (!started) {
      setTrackingStatus('error');
    }
  }, [startWebcam]);

  const handleStopCamera = useCallback(() => {
    stopWebcam();
    setTrackingStatus('idle');
    setTrackingError(null);
    setDetectedHands(0);
  }, [stopWebcam]);

  const handleToggleDemo = useCallback(() => {
    void audioEngineRef.current?.unlock();
    if (mode === 'camera') {
      stopWebcam();
      setMode('demo');
      setTrackingStatus('idle');
      setTrackingError(null);
      setDetectedHands(0);
    } else {
      setMode('camera');
    }
  }, [mode, stopWebcam]);

  const handleReset = useCallback(() => {
    setResetToken((prev) => prev + 1);
    setLastNote(null);
  }, []);

  const handleNotePlucked = useCallback((note: MusicalNote) => {
    setLastNote(note);
  }, []);

  const displayStatus: TrackingStatus =
    errorStatus && mode === 'camera' && !isStreaming ? errorStatus : trackingStatus;
  const displayError = mode === 'camera' ? (errorMessage ?? trackingError) : null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <BrandLogo />
          <div>
            <h1 className="brand-title">AirStrings AI</h1>
            <p className="brand-subtitle">
              Real-Time Virtual Instrument &middot; Karplus&ndash;Strong Engine
            </p>
          </div>
        </div>
        <div className="header-meta">
          <span className="note-chip" aria-live="polite">
            {lastNote
              ? `${lastNote.label} · ${Math.round(lastNote.frequency)} Hz`
              : 'No note yet'}
          </span>
          <StatusIndicator status={displayStatus} />
        </div>
      </header>

      <main className="workspace-grid">
        <section className="stage-panel" aria-label="Instrument Stage">
          <CameraView
            videoRef={videoRef}
            handsRef={handsRef}
            audioEngine={audioEngineRef.current}
            isActive={mode === 'camera' && isStreaming}
            mirrorCamera={mirrorCamera}
            isDemoMode={mode === 'demo'}
            errorMessage={displayError}
            resetToken={resetToken}
            onStringCountChange={setActiveStrings}
            onNotePlucked={handleNotePlucked}
          />
        </section>

        <aside className="sidebar">
          <ControlPanel
            isCameraActive={isStreaming}
            isDemoMode={mode === 'demo'}
            mirrorCamera={mirrorCamera}
            sensitivity={sensitivity}
            onStartCamera={() => void handleStartCamera()}
            onStopCamera={handleStopCamera}
            onToggleDemo={handleToggleDemo}
            onReset={handleReset}
            onSensitivityChange={setSensitivity}
            onMirrorChange={setMirrorCamera}
          />

          <AudioControls settings={audioSettings} onChange={setAudioSettings} />

          <div className="panel-card">
            <h2 className="panel-title">Telemetry</h2>
            <div className="metric-row">
              <span>Hands Tracked</span>
              <span className="metric-value">{detectedHands} / 2</span>
            </div>
            <div className="metric-row">
              <span>Active Strings</span>
              <span className="metric-value">{activeStrings}</span>
            </div>
            <div className="metric-row">
              <span>Scale (24 notes)</span>
              <span className="metric-value">C D Eb G Ab</span>
            </div>
          </div>

          <GestureTutorial />
        </aside>
      </main>
    </div>
  );
}
