import asyncHandler from "express-async-handler";
import Result from "../models/resultModel.js";
import Question from "../models/quesModel.js";
import CodingQuestion from "../models/codingQuestionModel.js";
import Exam from "../models/examModel.js";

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
  let correctAnswers = 0;

  for (const question of questions) {
    const userAnswer = answers[question._id.toString()];
    if (userAnswer) {
      const correctOption = question.options.find((opt) => opt.isCorrect);
      if (correctOption && correctOption._id.toString() === userAnswer) {
        totalMarks += question.ansmarks || 1;
        correctAnswers++;
      }
    }
  }

  // Calculate percentage
  const totalQuestions = questions.length;
  const percentage =
    totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

  const result = await Result.create({
    examId,
    userId: req.user._id,
    answers: new Map(Object.entries(answers)),
    totalMarks,
    percentage,
    showToStudent: false, // Default to false, teacher can change this
  });

  res.status(201).json({
    success: true,
    data: result,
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
  const codingQuestions = await CodingQuestion.find({ examId }).populate(
    "submittedAnswer"
  );

  // Combine MCQ and coding results
  const combinedResults = results.map((result) => {
    const studentCodingSubmissions = codingQuestions
      .filter(
        (q) =>
          q.submittedAnswer &&
          q.submittedAnswer.userId?.toString() === result.userId._id.toString()
      )
      .map((q) => ({
        question: q.question,
        code: q.submittedAnswer.code,
        language: q.submittedAnswer.language,
        status: q.submittedAnswer.status,
        executionTime: q.submittedAnswer.executionTime,
      }));

    return {
      ...result.toObject(),
      codingSubmissions: studentCodingSubmissions,
    };
  });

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
        "submittedAnswer.userId": req.user._id,
      }).select("question submittedAnswer");

      return {
        ...result.toObject(),
        codingSubmissions: codingQuestions.map((q) => ({
          question: q.question,
          code: q.submittedAnswer.code,
          language: q.submittedAnswer.language,
          status: q.submittedAnswer.status,
        })),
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
  const codingQuestions = await CodingQuestion.find({ examId: { $in: collegeExamIds } }).populate(
    "submittedAnswer"
  );

  // Combine MCQ and coding results
  const combinedResults = results.map((result) => {
    const studentCodingSubmissions = codingQuestions
      .filter(
        (q) =>
          q.submittedAnswer &&
          q.submittedAnswer.userId?.toString() === result.userId._id.toString()
      )
      .map((q) => ({
        question: q.question,
        code: q.submittedAnswer.code,
        language: q.submittedAnswer.language,
        status: q.submittedAnswer.status,
        executionTime: q.submittedAnswer.executionTime,
      }));

    return {
      ...result.toObject(),
      codingSubmissions: studentCodingSubmissions,
    };
  });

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
