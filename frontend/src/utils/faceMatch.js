import * as faceapi from '@vladmandic/face-api';

// Hosted locally (frontend/public/models/face-api/), not the jsdelivr CDN -
// a blocked/flaky connection at exam time must not be able to stop a
// student from starting, the way a CDN dependency could.
const MODEL_URL = '/models/face-api/';

// Tightened from face-api's generic "same person" default of 0.6. This is an
// identity gate, not a photo-tagging feature - a false accept (letting the
// wrong person through) is worse than a false reject (costing a legitimate
// student a few seconds to retry), so we bias the threshold accordingly.
export const MATCH_THRESHOLD = 0.5;

let modelsLoadedPromise = null;

// Idempotent - safe to call from multiple components without double-loading.
export const loadFaceModels = () => {
  if (!modelsLoadedPromise) {
    modelsLoadedPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]).catch((error) => {
      modelsLoadedPromise = null; // allow retry on next call
      throw error;
    });
  }
  return modelsLoadedPromise;
};

// Captures up to `frames` detections spaced `intervalMs` apart, keeping only
// frames where a face was actually found. Averaging several frames (instead
// of trusting one) smooths out a single blink, motion blur, or bad angle.
export const captureBurst = async (videoEl, { frames = 3, intervalMs = 350 } = {}) => {
  const detections = [];
  for (let i = 0; i < frames; i++) {
    const detection = await faceapi
      .detectSingleFace(videoEl, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (detection) {
      detections.push(detection);
    }
    if (i < frames - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
  return detections;
};

export const averageDescriptors = (descriptors) => {
  const length = descriptors[0].length;
  const sum = new Array(length).fill(0);
  for (const descriptor of descriptors) {
    for (let i = 0; i < length; i++) {
      sum[i] += descriptor[i];
    }
  }
  return sum.map((value) => value / descriptors.length);
};

export const matchDescriptor = (liveDescriptor, storedDescriptor) => {
  const distance = faceapi.euclideanDistance(liveDescriptor, storedDescriptor);
  return { distance, isMatch: distance < MATCH_THRESHOLD };
};

const average = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;
const variance = (values) => {
  const mean = average(values);
  return average(values.map((v) => (v - mean) ** 2));
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Standard eye-aspect-ratio: higher when open, drops toward 0 on a blink.
const eyeAspectRatio = (eyePoints) => {
  const vertical1 = dist(eyePoints[1], eyePoints[5]);
  const vertical2 = dist(eyePoints[2], eyePoints[4]);
  const horizontal = dist(eyePoints[0], eyePoints[3]);
  return horizontal === 0 ? 0 : (vertical1 + vertical2) / (2 * horizontal);
};

// Heuristic liveness check, no extra model required: a live face captured
// over ~1s shows small but nonzero movement (blinking, micro head motion,
// camera sensor noise); a printed photo held perfectly still doesn't. We
// deliberately keep the epsilon low so we only catch a near-perfectly-static
// image - a false "liveness failed" on a real, attentive student is far
// worse than occasionally missing a very steady photo.
export const checkLiveness = (detections) => {
  if (detections.length < 2) {
    // Not enough frames to judge movement - don't block on inconclusive data.
    return { livenessFailed: false };
  }

  const earSeries = detections.map((d) => {
    const left = eyeAspectRatio(d.landmarks.getLeftEye());
    const right = eyeAspectRatio(d.landmarks.getRightEye());
    return (left + right) / 2;
  });

  const noseSeries = detections.map((d) => {
    const nosePoints = d.landmarks.getNose();
    const centroid = nosePoints.reduce(
      (acc, p) => ({ x: acc.x + p.x / nosePoints.length, y: acc.y + p.y / nosePoints.length }),
      { x: 0, y: 0 },
    );
    // Normalize by face box width so distance-from-camera doesn't skew this.
    const faceWidth = d.detection.box.width || 1;
    return { x: centroid.x / faceWidth, y: centroid.y / faceWidth };
  });

  const noseXVariance = variance(noseSeries.map((p) => p.x));
  const noseYVariance = variance(noseSeries.map((p) => p.y));
  const earVariance = variance(earSeries);

  const EAR_EPSILON = 0.00005;
  const NOSE_EPSILON = 0.0000005;

  const livenessFailed =
    earVariance < EAR_EPSILON && noseXVariance < NOSE_EPSILON && noseYVariance < NOSE_EPSILON;

  return { livenessFailed };
};
