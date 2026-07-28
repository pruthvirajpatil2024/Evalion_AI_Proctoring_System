import React, { useEffect, useRef, useState } from 'react';
import { Box, Typography, Button, Paper, Modal, Chip } from '@mui/material';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useCheatingLog } from '../context/CheatingLogContext';
import { getTotalWarnings, WARNING_AUTO_SUBMIT_THRESHOLD } from 'src/utils/warningTotal';

// Note: this component only counts and warns on "leaving the exam window."
// The actual decision to auto-submit once the combined warning total (across
// every violation category, not just this one) is exceeded lives in
// useWarningAutoSubmit - kept separate so the threshold is unified regardless
// of which violation type pushes it over.
export default function ProctoringEnforcer() {
  const { cheatingLog, updateCheatingLog } = useCheatingLog();
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [tabSwitchCount, setTabSwitchCount] = useState(() => {
    const saved = sessionStorage.getItem('tabSwitchCount');
    return saved ? parseInt(saved, 10) : 0;
  });
  // Guards against double-counting a single "left the exam" episode when
  // both visibilitychange and blur fire for the same transition (the common
  // case) - only the first of the two to fire counts it; the corresponding
  // return (visible/focus) resets this so the next departure counts again.
  const awayRef = useRef(false);

  // Track fullscreen status
  useEffect(() => {
    const checkFullscreen = () => {
      const fsElement = document.fullscreenElement ||
                        document.mozFullScreenElement ||
                        document.webkitFullscreenElement ||
                        document.msFullscreenElement;
      setIsFullscreen(!!fsElement);
    };

    document.addEventListener('fullscreenchange', checkFullscreen);
    document.addEventListener('webkitfullscreenchange', checkFullscreen);
    document.addEventListener('mozfullscreenchange', checkFullscreen);
    document.addEventListener('MSFullscreenChange', checkFullscreen);

    // Initial check
    checkFullscreen();

    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreen);
      document.removeEventListener('webkitfullscreenchange', checkFullscreen);
      document.removeEventListener('mozfullscreenchange', checkFullscreen);
      document.removeEventListener('MSFullscreenChange', checkFullscreen);
    };
  }, []);

  // Enter Full Screen Mode
  const enterFullscreen = async () => {
    try {
      const element = document.documentElement;
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.mozRequestFullScreen) {
        await element.mozRequestFullScreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      } else if (element.msRequestFullscreen) {
        await element.msRequestFullscreen();
      }
      setIsFullscreen(true);
    } catch (err) {
      console.error('Failed to enter fullscreen:', err);
      toast.error('Could not enter fullscreen. Please try again or check browser permissions.');
    }
  };

  // Monitor visibility (tab switching) and window focus (switching to
  // another native app) - visibilitychange alone misses some split-screen /
  // window-snap layouts where the page stays "visible" but loses OS focus.
  useEffect(() => {
    const recordDeparture = () => {
      if (awayRef.current) return; // already counted this departure
      awayRef.current = true;

      const newCount = tabSwitchCount + 1;
      setTabSwitchCount(newCount);
      sessionStorage.setItem('tabSwitchCount', newCount.toString());
      updateCheatingLog({ tabSwitchCount: newCount });

      const total = getTotalWarnings({ ...cheatingLog, tabSwitchCount: newCount });
      toast.warning(
        `Warning: you left the exam window (Total warnings: ${total}/${WARNING_AUTO_SUBMIT_THRESHOLD}). Exceeding the limit will automatically submit your exam.`,
      );
    };

    const recordReturn = () => {
      awayRef.current = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordDeparture();
      } else {
        recordReturn();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', recordDeparture);
    window.addEventListener('focus', recordReturn);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', recordDeparture);
      window.removeEventListener('focus', recordReturn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabSwitchCount, updateCheatingLog]);

  const totalWarnings = getTotalWarnings(cheatingLog);

  return (
    <>
      {isFullscreen && (
        <Chip
          icon={<AlertTriangle size={14} />}
          label={`Warnings: ${totalWarnings}/${WARNING_AUTO_SUBMIT_THRESHOLD}`}
          color={totalWarnings > 0 ? 'warning' : 'default'}
          size="small"
          sx={{ position: 'fixed', top: 8, right: 8, zIndex: 1300, fontWeight: 600 }}
        />
      )}

      {/* If not in fullscreen, show the overlay modal preventing exam interaction */}
      <Modal
        open={!isFullscreen}
        aria-labelledby="fullscreen-modal-title"
        aria-describedby="fullscreen-modal-description"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backdropFilter: 'blur(10px)',
        }}
        disableEscapeKeyDown
      >
        <Paper
          elevation={24}
          sx={{
            p: 5,
            maxWidth: 500,
            mx: 2,
            textAlign: 'center',
            borderRadius: 3,
            border: '2px solid',
            borderColor: 'primary.main',
          }}
        >
          <Typography id="fullscreen-modal-title" variant="h3" color="error" fontWeight="bold" gutterBottom>
            ⚠️ Full Screen Required
          </Typography>
          <Typography id="fullscreen-modal-description" variant="body1" sx={{ mt: 2, mb: 4, color: 'text.secondary' }}>
            To ensure the integrity of this exam, you must take it in Full Screen mode at all times. Switching tabs or exiting full screen is strictly monitored.
          </Typography>
          <Button variant="contained" color="primary" size="large" onClick={enterFullscreen} sx={{ px: 4, py: 1.5, fontSize: '1.1rem', fontWeight: 'bold' }}>
            Enter Full Screen Mode
          </Button>
        </Paper>
      </Modal>
    </>
  );
}
