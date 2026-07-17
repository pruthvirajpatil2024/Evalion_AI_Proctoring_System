import { useEffect } from 'react';
import { toast } from 'react-toastify';

const isInsideEditor = (target) => Boolean(target?.closest?.('.monaco-editor'));

// Speed-bump measures used by most online exam platforms. None of these can truly stop a
// determined user (browsers can't block OS-level screenshot tools or fully disable devtools),
// but they deter casual attempts and, for PrintScreen, log the attempt to the proctoring record.
export const useAntiCheatRestrictions = ({ onScreenshotAttempt } = {}) => {
  useEffect(() => {
    const blockClipboard = (e) => {
      if (isInsideEditor(e.target)) return; // copy/paste stays allowed inside the code editor
      e.preventDefault();
      toast.warning('Copy/paste is disabled during the exam.', { toastId: 'clipboard-block' });
    };

    const blockContextMenu = (e) => {
      if (isInsideEditor(e.target)) return;
      e.preventDefault();
    };

    const blockKeys = (e) => {
      if (e.key === 'PrintScreen') {
        toast.warning('Screenshot attempt detected and logged.', { toastId: 'screenshot-block' });
        onScreenshotAttempt?.();
        return;
      }

      const isDevToolsShortcut =
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase())) ||
        (e.ctrlKey && e.key.toUpperCase() === 'U');

      if (isDevToolsShortcut) {
        e.preventDefault();
        toast.warning('Developer tools are disabled during the exam.', { toastId: 'devtools-block' });
      }
    };

    document.addEventListener('copy', blockClipboard);
    document.addEventListener('cut', blockClipboard);
    document.addEventListener('paste', blockClipboard);
    document.addEventListener('contextmenu', blockContextMenu);
    document.addEventListener('keydown', blockKeys);

    return () => {
      document.removeEventListener('copy', blockClipboard);
      document.removeEventListener('cut', blockClipboard);
      document.removeEventListener('paste', blockClipboard);
      document.removeEventListener('contextmenu', blockContextMenu);
      document.removeEventListener('keydown', blockKeys);
    };
  }, [onScreenshotAttempt]);
};
