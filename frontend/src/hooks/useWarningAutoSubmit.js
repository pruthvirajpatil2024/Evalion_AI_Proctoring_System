import { useEffect, useRef } from 'react';
import { useCheatingLog } from 'src/context/CheatingLogContext';
import { getTotalWarnings, WARNING_AUTO_SUBMIT_THRESHOLD } from 'src/utils/warningTotal';

// Single source of truth for "when do we end the exam automatically" -
// watches the combined warning total across every violation category and
// fires onAutoSubmit exactly once when it exceeds the threshold. Mounted
// wherever an exam attempt can be actively in progress (TestPage, Coder,
// CodeDetails) so the decision is unified regardless of which round the
// student is in or which violation type pushed the total over the line.
export const useWarningAutoSubmit = (onAutoSubmit) => {
  const { cheatingLog } = useCheatingLog();
  const hasFiredRef = useRef(false);

  useEffect(() => {
    if (hasFiredRef.current) return;
    if (getTotalWarnings(cheatingLog) > WARNING_AUTO_SUBMIT_THRESHOLD) {
      hasFiredRef.current = true;
      onAutoSubmit?.();
    }
  }, [cheatingLog, onAutoSubmit]);
};
