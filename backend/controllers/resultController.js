import asyncHandler from "express-async-handler";
import Result from "../models/resultModel.js";
import Question from "../models/quesModel.js";
import CodingQuestion from "../models/codingQuestionModel.js";
import Exam from "../models/examModel.js";
import { recomputeResultScore } from "../utils/scoring.js";

// Picks out the one coding submission (if any) each question has for a given
// attempt (resultId), for display to that attempt's owner/teacher.
const buildCodingSubmissions = (codingQuestions, resultId) => {
  const submissions = [];
  for (const q of codingQuestions) {
    const submission = q.submissions.find(
      (s) => s.resultId.toString() === resultId.toString(),
    );
    if (submission) {
      submissions.push({
        question: q.question,
        marks: q.marks || 10,
        code: submission.code,
        language: submission.language,
        status: submission.status,
        testCasesPassed: submission.testCasesPassed,
        testCasesTotal: submission.testCasesTotal,
        marksAwarded: submission.marksAwarded,
        executionTime: submission.executionTime,
      });
    }
  }
  return submissions;
};

// @desc    Save exam result
// @route   POST /api/results
// @access  Private
const saveResult = asyncHandler(async (req, res) => {
  const { examId, answers } = req.body;

  if (!examId || !answers) {
    res.status(400);
    throw new Error("Please provide examId and answers");
  }

  // Enforce attempt limits on the backend
  if (req.user && req.user.role === "student") {
    const exam = await Exam.findOne({ examId });
    if (!exam) {
      res.status(404);
      throw new Error("Exam not found");
    }

    if (exam.collegeCode !== req.user.collegeCode) {
      res.status(403);
      throw new Error("Access Denied: This exam does not belong to your college");
    }

    const studentIdStr = req.user._id.toString();
    const studentEmail = req.user.email;
    const assignment = exam.assignedStudents && exam.assignedStudents.find(as =>
      (as.studentId && as.studentId.toString() === studentIdStr) ||
      (as.studentEmail && as.studentEmail.toLowerCase() === studentEmail.toLowerCase())
    );

    if (!assignment) {
      res.status(403);
      throw new Error("Access Denied: You are not assigned to this exam");
    }

    const attemptsCount = await Result.countDocuments({
      examId,
      userId: req.user._id
    });

    const allowed = (assignment.attemptsAllowed !== undefined && assignment.attemptsAllowed !== null) ? assignment.attemptsAllowed : 1;
    if (attemptsCount >= allowed) {
      res.status(403);
      throw new Error("Access Denied: You have reached the maximum attempts allowed for this exam");
    }
  }

  // Get all questions for this exam to calculate marks
  const questions = await Question.find({ examId });

  // Calculate marks
  let totalMarks = 0;

  for (const question of questions) {
    const userAnswer = answers[question._id.toString()];
    if (userAnswer) {
      const correctOption = question.options.find((opt) => opt.isCorrect);
      if (correctOption && correctOption._id.toString() === userAnswer) {
        totalMarks += question.ansmarks || 1;
      }
    }
  }

  const result = await Result.create({
    examId,
    userId: req.user._id,
    answers: new Map(Object.entries(answers)),
    totalMarks,
    showToStudent: false, // Default to false, teacher can change this
  });

  // Sets percentage/maxMarks against the combined MCQ+coding max (coding is
  // 0 at this point since the coding round hasn't happened yet).
  const scoredResult = await recomputeResultScore(result._id);

  res.status(201).json({
    success: true,
    data: scoredResult || result,
  });
});

// @desc    Get results for a specific exam (for teachers)
// @route   GET /api/results/exam/:examId
// @access  Private
const getResultsByExamId = asyncHandler(async (req, res) => {
  const { examId } = req.params;

  const exam = await Exam.findOne({ examId, collegeCode: req.user.collegeCode });
  if (!exam) {
    res.status(404);
    throw new Error("Exam not found");
  }

  // Get MCQ results
  const results = await Result.find({ examId })
    .populate("userId", "name email")
    .sort({ createdAt: -1 });

  // Get coding questions and submissions
  const codingQuestions = await CodingQuestion.find({ examId });

  // Combine MCQ and coding results - each result is one attempt, so
  // submissions are matched by that attempt's resultId, not just userId.
  const combinedResults = results.map((result) => ({
    ...result.toObject(),
    codingSubmissions: buildCodingSubmissions(codingQuestions, result._id),
  }));

  res.status(200).json({
    success: true,
    data: combinedResults,
  });
});

// @desc    Get results for current user
// @route   GET /api/results/user
// @access  Private
const getUserResults = asyncHandler(async (req, res) => {
  // Return every submission (so the student can see they took the exam / how many
  // attempts they've used), but strip score-revealing fields for any result the
  // teacher hasn't published yet (showToStudent: false).
  const results = await Result.find({
    userId: req.user._id,
  }).sort({
    createdAt: -1,
  });

  const resultsWithCoding = await Promise.all(
    results.map(async (result) => {
      if (!result.showToStudent) {
        return {
          _id: result._id,
          examId: result.examId,
          showToStudent: false,
          createdAt: result.createdAt,
        };
      }

      const codingQuestions = await CodingQuestion.find({
        examId: result.examId,
        "submissions.resultId": result._id,
      }).select("question marks submissions");

      return {
        ...result.toObject(),
        codingSubmissions: buildCodingSubmissions(codingQuestions, result._id),
      };
    })
  );

  res.status(200).json({
    success: true,
    data: resultsWithCoding,
  });
});

// @desc    Toggle showToStudent for a result
// @route   PUT /api/results/:resultId/toggle-visibility
// @access  Private (Teacher only)
const toggleResultVisibility = asyncHandler(async (req, res) => {
  const { resultId } = req.params;

  const result = await Result.findById(resultId);
  if (!result) {
    res.status(404);
    throw new Error("Result not found");
  }

  result.showToStudent = !result.showToStudent;
  await result.save();

  res.status(200).json({
    success: true,
    data: result,
  });
});

// @desc    Get all results (for teachers)
// @route   GET /api/results/all
// @access  Private (Teacher only)
const getAllResults = asyncHandler(async (req, res) => {
  // Check if user is a teacher
  if (req.user.role !== "teacher") {
    res.status(403);
    throw new Error("Not authorized to view all results");
  }

  const collegeExamIds = await Exam.find({ collegeCode: req.user.collegeCode }).distinct("examId");

  const results = await Result.find({ examId: { $in: collegeExamIds } })
    .populate("userId", "name email")
    .sort({ createdAt: -1 });

  // Get coding questions and submissions
  const codingQuestions = await CodingQuestion.find({ examId: { $in: collegeExamIds } });

  // Combine MCQ and coding results - matched per-attempt via resultId
  const combinedResults = results.map((result) => ({
    ...result.toObject(),
    codingSubmissions: buildCodingSubmissions(codingQuestions, result._id),
  }));

  res.status(200).json({
    success: true,
    data: combinedResults,
  });
});

export {
  saveResult,
  getResultsByExamId,
  getUserResults,
  toggleResultVisibility,
  getAllResults,
};
