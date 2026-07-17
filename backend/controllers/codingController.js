import CodingQuestion from "../models/codingQuestionModel.js";
import asyncHandler from "express-async-handler";
import Exam from "../models/examModel.js";
import Result from "../models/resultModel.js";

// @desc    Submit a coding answer
// @route   POST /api/coding/submit
// @access  Private (Student)
const submitCodingAnswer = asyncHandler(async (req, res) => {
  const { questionId, code, language, status } = req.body;

  if (!code || !language || !questionId) {
    res.status(400);
    throw new Error("Please provide all required fields");
  }

  // Find the existing question
  const question = await CodingQuestion.findById(questionId);
  if (!question) {
    res.status(404);
    throw new Error("Question not found");
  }

  // Enforce attempt limits on coding submissions
  if (req.user && req.user.role === "student") {
    const examId = question.examId;
    const exam = await Exam.findOne({ examId });
    if (!exam) {
      res.status(404);
      throw new Error("Exam not found");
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
    if (attemptsCount > allowed) {
      res.status(403);
      throw new Error("Access Denied: You have reached the maximum attempts allowed for this exam");
    }
  }

  const allowedStatuses = ["pending", "passed", "failed", "error"];

  // Update the question with the submitted answer
  question.submittedAnswer = {
    code,
    language,
    status: allowedStatuses.includes(status) ? status : "pending",
    executionTime: 0, // Will be updated after execution
  };

  // Save the updated question
  const updatedQuestion = await question.save();

  res.status(200).json({
    success: true,
    data: updatedQuestion,
  });
});

// @desc    Create a new coding question
// @route   POST /api/coding/question
// @access  Private (Teacher)
const createCodingQuestion = asyncHandler(async (req, res) => {
  const { question, description, examId, examples, constraints, testCases } = req.body;
  console.log("Received coding question data:", {
    question,
    description,
    examId,
  });

  if (!question || !description || !examId) {
    const missingFields = [];
    if (!question) missingFields.push("question");
    if (!description) missingFields.push("description");
    if (!examId) missingFields.push("examId");

    res.status(400);
    throw new Error(`Missing required fields: ${missingFields.join(", ")}`);
  }

  try {
    const newQuestion = await CodingQuestion.create({
      question,
      description,
      examples: examples || [],
      constraints: constraints || [],
      testCases: testCases || [],
      examId: examId.toString(),
      teacher: req.user._id,
    });

    console.log("Created new question:", newQuestion);

    res.status(201).json({
      success: true,
      data: newQuestion,
    });
  } catch (error) {
    console.error("Error creating coding question:", error);
    res.status(500).json({
      success: false,
      message: error.message,
      details: error.stack,
    });
  }
});

// @desc    Get all coding questions
// @route   GET /api/coding/questions
// @access  Private
const getCodingQuestions = asyncHandler(async (req, res) => {
  const questions = await CodingQuestion.find()
    .select("-submittedAnswer") // Don't send other submissions
    .populate("teacher", "name email");

  res.status(200).json({
    success: true,
    count: questions.length,
    data: questions,
  });
});

// @desc    Get a single coding question
// @route   GET /api/coding/questions/:id
// @access  Private
const getCodingQuestion = asyncHandler(async (req, res) => {
  const question = await CodingQuestion.findById(req.params.id).populate(
    "teacher",
    "name email"
  );

  if (!question) {
    res.status(404);
    throw new Error("Question not found");
  }

  res.status(200).json({
    success: true,
    data: question,
  });
});

// @desc    Get coding questions by exam ID
// @route   GET /api/coding/questions/exam/:examId
// @access  Private
const getCodingQuestionsByExamId = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  console.log("Fetching question for examId:", examId);

  if (!examId) {
    res.status(400);
    throw new Error("Exam ID is required");
  }

  try {
    // Enforce attempt limits for students
    if (req.user && req.user.role === "student") {
      const exam = await Exam.findOne({ examId });
      if (!exam) {
        res.status(404);
        throw new Error("Exam not found");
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
      if (attemptsCount > allowed) {
        res.status(403);
        throw new Error("Access Denied: You have reached the maximum attempts allowed for this exam");
      }
    }

    const questions = await CodingQuestion.find({
      examId: examId.toString(),
    });
    console.log("Found questions:", questions.length);

    if (!questions || questions.length === 0) {
      res.status(404);
      throw new Error(`No coding question found for exam: ${examId}`);
    }

    res.status(200).json({
      success: true,
      data: questions,
    });
  } catch (error) {
    console.error("Error fetching coding question:", error);
    res.status(500).json({
      success: false,
      message: error.message,
      details: error.stack,
    });
  }
});

export {
  submitCodingAnswer,
  createCodingQuestion,
  getCodingQuestions,
  getCodingQuestion,
  getCodingQuestionsByExamId,
};
