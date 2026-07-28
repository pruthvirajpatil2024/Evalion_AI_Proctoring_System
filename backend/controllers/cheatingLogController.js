import asyncHandler from "express-async-handler";
import CheatingLog from "../models/cheatingLogModel.js";
import Exam from "../models/examModel.js";

// @desc Save cheating log data
// @route POST /api/cheatingLogs
// @access Private
const saveCheatingLog = asyncHandler(async (req, res) => {
  const {
    noFaceCount,
    multipleFaceCount,
    cellPhoneCount,
    prohibitedObjectCount,
    tabSwitchCount,
    screenshotAttemptCount,
    identityMismatchCount,
    screenShareViolationCount,
    screenShareGranted,
    examId,
    username,
    email,
    screenshots,
    resultId,
  } = req.body;

  console.log("Received cheating log data:", {
    noFaceCount,
    multipleFaceCount,
    cellPhoneCount,
    prohibitedObjectCount,
    tabSwitchCount,
    screenshotAttemptCount,
    identityMismatchCount,
    screenShareViolationCount,
    screenShareGranted,
    examId,
    username,
    email,
    screenshots,
    resultId,
  });

  const cheatingLog = new CheatingLog({
    noFaceCount,
    multipleFaceCount,
    cellPhoneCount,
    prohibitedObjectCount,
    tabSwitchCount,
    screenshotAttemptCount,
    identityMismatchCount,
    screenShareViolationCount,
    screenShareGranted,
    examId,
    username,
    email,
    screenshots: screenshots || [],
    resultId: resultId || undefined,
  });

  const savedLog = await cheatingLog.save();
  console.log("Saved cheating log:", savedLog);

  if (savedLog) {
    res.status(201).json(savedLog);
  } else {
    res.status(400);
    throw new Error("Invalid Cheating Log Data");
  }
});

// @desc Get all cheating log data for a specific exam
// @route GET /api/cheatingLogs/:examId
// @access Private
const getCheatingLogsByExamId = asyncHandler(async (req, res) => {
  const examId = req.params.examId;

  const exam = await Exam.findOne({ examId, collegeCode: req.user.collegeCode });
  if (!exam) {
    res.status(404);
    throw new Error("Exam not found");
  }

  const cheatingLogs = await CheatingLog.find({ examId });

  res.status(200).json(cheatingLogs);
});

export { saveCheatingLog, getCheatingLogsByExamId };
