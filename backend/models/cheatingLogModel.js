import mongoose from "mongoose";

// Define a schema for the cheating log
const cheatingLogSchema = new mongoose.Schema(
  {
    noFaceCount: { type: Number, default: 0 },
    multipleFaceCount: { type: Number, default: 0 },
    cellPhoneCount: { type: Number, default: 0 },
    prohibitedObjectCount: { type: Number, default: 0 },
    tabSwitchCount: { type: Number, default: 0 },
    screenshotAttemptCount: { type: Number, default: 0 },
    identityMismatchCount: { type: Number, default: 0 },
    screenShareViolationCount: { type: Number, default: 0 },
    screenShareGranted: { type: Boolean, default: false },

    examId: { type: String, required: true },
    email: { type: String, required: true },
    username: { type: String, required: true },
    // Ties this log to one specific exam attempt (Result), so a student with
    // multiple attempts of the same exam gets distinct proctoring records
    // instead of every attempt being indistinguishable by email+examId alone.
    // Optional for backward compatibility with logs saved before this field existed.
    resultId: { type: mongoose.Schema.Types.ObjectId, ref: "Result", required: false },

    screenshots: [
      {
        url: { type: String, required: true },
        type: {
          type: String,
          enum: ["noFace", "multipleFace", "cellPhone", "prohibitedObject", "identityMismatch"],
          required: true,
        },
        detectedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Create a model using the schema
const CheatingLog = mongoose.model("CheatingLog", cheatingLogSchema);

export default CheatingLog;
