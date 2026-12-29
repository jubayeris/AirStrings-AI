export interface ControlPanelProps {
  isCameraActive: boolean;
  isDemoMode: boolean;
  mirrorCamera: boolean;
  sensitivity: number;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onToggleDemo: () => void;
  onReset: () => void;
  onSensitivityChange: (value: number) => void;
  onMirrorChange: (value: boolean) => void;
}

export function ControlPanel({
  isCameraActive,
  isDemoMode,
  mirrorCamera,
  sensitivity,
  onStartCamera,
  onStopCamera,
  onToggleDemo,
  onReset,
  onSensitivityChange,
  onMirrorChange,
}: ControlPanelProps) {
  return (
    <div className="panel-card">
      <h2 className="panel-title">Instrument Controls</h2>

      <div className="control-buttons">
        {!isCameraActive ? (
          <button type="button" className="btn btn-primary" onClick={onStartCamera}>
            Start Camera
          </button>
        ) : (
          <button type="button" className="btn btn-danger" onClick={onStopCamera}>
            Stop Camera
          </button>
        )}
        <button type="button" className="btn btn-secondary" onClick={onToggleDemo}>
          {isDemoMode ? 'Exit Demo Mode' : 'Demo Mode'}
        </button>
      </div>

      <button type="button" className="btn btn-secondary btn-full" onClick={onReset}>
        Reset Instrument
      </button>

      <label className="control-field">
        <div className="control-label-row">
          <span>Tracking Sensitivity</span>
          <span className="metric-value">{Math.round(sensitivity * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={sensitivity}
          aria-label="Tracking Sensitivity"
          onChange={(e) => onSensitivityChange(Number(e.target.value))}
        />
      </label>

      <label className="toggle-row">
        <span>Mirror Camera</span>
        <input
          type="checkbox"
          checked={mirrorCamera}
          onChange={(e) => onMirrorChange(e.target.checked)}
        />
      </label>
    </div>
  );
}
