import type { TrackingStatus } from '../types';

interface StatusIndicatorProps {
  status: TrackingStatus;
}

const STATUS_META: Record<TrackingStatus, { label: string; dotClass: string }> = {
  idle: { label: 'Camera Idle', dotClass: '' },
  initializing: { label: 'Initializing…', dotClass: 'warn' },
  active: { label: 'Tracking Active', dotClass: 'active' },
  no_hands: { label: 'No Hands Detected', dotClass: 'warn' },
  permission_denied: { label: 'Permission Denied', dotClass: 'error' },
  error: { label: 'Tracking Error', dotClass: 'error' },
};

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const { label, dotClass } = STATUS_META[status];

  return (
    <div className="status-pill" role="status" aria-live="polite">
      <span className={`status-dot ${dotClass}`.trim()} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
