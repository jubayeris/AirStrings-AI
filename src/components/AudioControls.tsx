import type { AudioSettings } from '../types';

export interface AudioControlsProps {
  settings: AudioSettings;
  onChange: (next: AudioSettings) => void;
}

export function AudioControls({ settings, onChange }: AudioControlsProps) {
  return (
    <div className="panel-card">
      <h2 className="panel-title">Sound &amp; Synthesis</h2>

      <label className="control-field">
        <div className="control-label-row">
          <span>Master Volume</span>
          <span className="metric-value">
            {settings.isMuted ? 'Muted' : `${Math.round(settings.masterVolume * 100)}%`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={settings.masterVolume}
          aria-label="Master Volume"
          onChange={(e) =>
            onChange({
              ...settings,
              masterVolume: Number(e.target.value),
            })
          }
        />
      </label>

      <label className="control-field">
        <div className="control-label-row">
          <span>Brightness</span>
          <span className="metric-value">{Math.round(settings.brightness * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={settings.brightness}
          aria-label="Brightness"
          onChange={(e) =>
            onChange({
              ...settings,
              brightness: Number(e.target.value),
            })
          }
        />
      </label>

      <button
        type="button"
        className={`btn btn-full ${settings.isMuted ? 'btn-danger' : 'btn-secondary'}`}
        onClick={() => onChange({ ...settings, isMuted: !settings.isMuted })}
        aria-pressed={settings.isMuted}
      >
        {settings.isMuted ? 'Unmute Audio' : 'Mute Audio'}
      </button>
    </div>
  );
}
