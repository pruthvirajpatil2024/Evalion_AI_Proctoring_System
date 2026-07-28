// Every violation category counts toward one combined total, whether it came
// from webcam ML detection (WebCam.jsx), screen-share ML detection
// (ScreenShareContext.jsx), a browser-side heuristic (ProctoringEnforcer.jsx,
// useAntiCheatRestrictions.js), or anything else logged in the future - this
// is the single place that defines what counts as "a warning."
export const WARNING_CATEGORIES = [
  'noFaceCount',
  'multipleFaceCount',
  'cellPhoneCount',
  'prohibitedObjectCount',
  'tabSwitchCount',
  'screenshotAttemptCount',
  'identityMismatchCount',
  'screenShareViolationCount',
];

// Exceeding this many combined warnings auto-submits the exam.
export const WARNING_AUTO_SUBMIT_THRESHOLD = 5;

export const getTotalWarnings = (log) =>
  WARNING_CATEGORIES.reduce((sum, key) => sum + (Number(log?.[key]) || 0), 0);
