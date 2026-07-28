import * as cocossd from '@tensorflow-models/coco-ssd';

// Hosted locally (frontend/public/models/coco-ssd/), not a CDN.
const MODEL_URL = `${window.location.origin}/models/coco-ssd/model.json`;

let modelPromise = null;

// Idempotent - safe to call from multiple components (webcam monitoring,
// screen-share monitoring) without fetching/loading the ~6MB model twice.
export const loadCocoModel = () => {
  if (!modelPromise) {
    modelPromise = cocossd.load({ modelUrl: MODEL_URL }).catch((error) => {
      modelPromise = null; // allow retry on next call
      throw error;
    });
  }
  return modelPromise;
};
