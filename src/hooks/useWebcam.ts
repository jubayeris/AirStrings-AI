import { useCallback, useEffect, useRef, useState } from 'react';
import type { TrackingStatus } from '../types';

export interface UseWebcamResult {
  videoRef: React.RefObject<HTMLVideoElement>;
  isStreaming: boolean;
  errorStatus: TrackingStatus | null;
  errorMessage: string | null;
  startWebcam: () => Promise<boolean>;
  stopWebcam: () => void;
}

function classifyMediaError(err: unknown): {
  status: TrackingStatus;
  message: string;
} {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return {
        status: 'permission_denied',
        message:
          'Camera permission was denied. Enable webcam access or switch to Demo Mode.',
      };
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return {
        status: 'error',
        message: 'No webcam device found. Connect a camera or use Demo Mode.',
      };
    }
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      return {
        status: 'error',
        message:
          'Camera is already in use by another application or could not be opened.',
      };
    }
  }
  return {
    status: 'error',
    message:
      err instanceof Error
        ? err.message
        : 'Unable to access webcam. Check browser permissions.',
  };
}

export function useWebcam(): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorStatus, setErrorStatus] = useState<TrackingStatus | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stopWebcam = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.onended = null;
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  }, []);

  const startWebcam = useCallback(async (): Promise<boolean> => {
    stopWebcam();
    setErrorStatus(null);
    setErrorMessage(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorStatus('error');
      setErrorMessage(
        'Webcam API is unavailable in this browser. Try HTTPS or localhost, or use Demo Mode.',
      );
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const [videoTrack] = stream.getVideoTracks();
      if (videoTrack) {
        videoTrack.onended = () => {
          stopWebcam();
          setErrorStatus('error');
          setErrorMessage('Camera was disconnected during the session.');
        };
      }

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setIsStreaming(true);
      return true;
    } catch (err) {
      const classified = classifyMediaError(err);
      setErrorStatus(classified.status);
      setErrorMessage(classified.message);
      return false;
    }
  }, [stopWebcam]);

  useEffect(() => {
    return () => {
      stopWebcam();
    };
  }, [stopWebcam]);

  return {
    videoRef,
    isStreaming,
    errorStatus,
    errorMessage,
    startWebcam,
    stopWebcam,
  };
}
