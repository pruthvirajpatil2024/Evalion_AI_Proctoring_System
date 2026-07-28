import React, { createContext, useContext, useRef, useState } from 'react';
import { useCheatingLog } from './CheatingLogContext';
import { loadCocoModel } from 'src/utils/cocoDetector';

const ScreenShareContext = createContext();

// Spot-check cadence for the screen feed - much less frequent than the
// webcam's 1s loop, since this is a periodic check, not continuous
// monitoring, to keep CPU load reasonable on a student's machine.
const DETECTION_INTERVAL_MS = 10000;
// An object detector trained on natural photos applied to arbitrary desktop/
// browser content is failure-prone - require 2 consecutive positive frames
// before logging a violation, so one odd frame can't falsely flag a student.
const CONSECUTIVE_DETECTIONS_REQUIRED = 2;

export const ScreenShareProvider = ({ children }) => {
  const { updateCheatingLog } = useCheatingLog();
  const [isSharing, setIsSharing] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const consecutiveDetectionsRef = useRef(0);
  const hasWarnedNonMonitorRef = useRef(false);

  const logScreenShareViolation = () => {
    updateCheatingLog((prev) => ({
      screenShareViolationCount: (prev.screenShareViolationCount || 0) + 1,
    }));
  };

  const runDetectionTick = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState !== 4) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      const model = await loadCocoModel();
      const predictions = await model.detect(canvas);
      // Frame is analyzed in memory only and discarded here - never uploaded
      // or persisted anywhere.

      const cellPhoneVisible = predictions.some((p) => p.class === 'cell phone');
      const personCount = predictions.filter((p) => p.class === 'person').length;
      const suspicious = cellPhoneVisible || personCount >= 2;

      if (suspicious) {
        consecutiveDetectionsRef.current += 1;
        if (consecutiveDetectionsRef.current >= CONSECUTIVE_DETECTIONS_REQUIRED) {
          consecutiveDetectionsRef.current = 0;
          logScreenShareViolation();
        }
      } else {
        consecutiveDetectionsRef.current = 0;
      }
    } catch (error) {
      console.error('Error analyzing screen frame:', error);
    }
  };

  const stopSharing = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsSharing(false);
  };

  const startSharing = async () => {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'monitor' },
      audio: false,
    });

    streamRef.current = stream;
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => {});
    }

    const [track] = stream.getVideoTracks();
    const displaySurface = track?.getSettings?.().displaySurface;

    updateCheatingLog({ screenShareGranted: true });

    if (displaySurface && displaySurface !== 'monitor' && !hasWarnedNonMonitorRef.current) {
      hasWarnedNonMonitorRef.current = true;
      logScreenShareViolation();
    }

    track?.addEventListener('ended', () => {
      // Student stopped sharing mid-exam via the browser's native control -
      // a serious integrity break, logged once; we can't force a re-prompt
      // without another user gesture on this page.
      logScreenShareViolation();
      stopSharing();
    });

    setIsSharing(true);
    intervalRef.current = setInterval(runDetectionTick, DETECTION_INTERVAL_MS);
  };

  return (
    <ScreenShareContext.Provider value={{ isSharing, startSharing, stopSharing }}>
      {/* Hidden - only used as a frame source for in-memory analysis, never shown or stored. */}
      <video ref={videoRef} muted playsInline style={{ display: 'none' }} />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {children}
    </ScreenShareContext.Provider>
  );
};

export const useScreenShare = () => {
  const context = useContext(ScreenShareContext);
  if (!context) {
    throw new Error('useScreenShare must be used within a ScreenShareProvider');
  }
  return context;
};
