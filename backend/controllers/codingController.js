import CodingQuestion from "../models/codingQuestionModel.js";
import asyncHandler from "express-async-handler";
import Exam from "../models/examModel.js";
import Result from "../models/resultModel.js";
import { runAgainstTestCases } from "../utils/codeRunner.js";
import { recomputeResultScore } from "../utils/scoring.js";

// Languages that grade themselves in the browser (Coder.jsx's
// gradeAgainstHiddenTests via a Web Worker) - their reported pass/total is
// trusted. Every other language is graded authoritatively here, since no
// client-side interpreter exists for it.
const BROWSER_GRADED_LANGUAGES = ["javascript", "typescript"];

// @desc    Submit a coding answer
// @route   POST /api/coding/submit
// @access  Private (Student)
const submitCodingAnswer = asyncHandler(async (req, res) => {
  const { questionId, code, language, resultId, testCasesPassed, testCasesTotal } = req.body;

  if (!code || !language || !questionId || !resultId) {
    res.status(400);
    throw new Error("Please provide all required fields");
  }

  // Find the existing question
  const question = await CodingQuestion.findById(questionId);
  if (!question) {
    res.status(404);
    throw new Error("Question not found");
  }

  // The attempt this submission belongs to must actually be this student's.
  const result = await Result.findOne({
    _id: resultId,
    userId: req.user._id,
    examId: question.examId,
  });
  if (!result) {
    res.status(403);
    throw new Error("Access Denied: Invalid or unrecognized exam attempt");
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

  const totalTestCases = question.testCases?.length || 0;
  let passed = 0;
  let total = totalTestCases;

  if (totalTestCases > 0) {
    if (BROWSER_GRADED_LANGUAGES.includes(language)) {
      // Trust the browser's grading, but clamp to sane bounds - the client
      // reports counts, not proof, so a malformed/tampered total shouldn't
      // be able to award more than 100% credit.
      total = totalTestCases;
      passed = Math.max(0, Math.min(Number(testCasesPassed) || 0, total));
    } else {
      // No client-side interpreter for this language - grade it here.
      const graded = await runAgainstTestCases(language, code, question.testCases);
      passed = graded.passed;
      total = graded.total;
    }
  }

  const status =
    total === 0 ? "pending" : passed === total ? "passed" : passed > 0 ? "partial" : "failed";
  const marksAwarded =
    total > 0 ? Math.round((question.marks || 10) * (passed / total) * 100) / 100 : 0;

  const submissionEntry = {
    userId: req.user._id,
    resultId,
    code,
    language,
    status,
    testCasesPassed: passed,
    testCasesTotal: total,
    marksAwarded,
    executionTime: 0,
    submittedAt: new Date(),
  };

  const existingIndex = question.submissions.findIndex(
    (s) => s.userId.toString() === req.user._id.toString() && s.resultId.toString() === resultId,
  );
  if (existingIndex >= 0) {
    question.submissions[existingIndex] = submissionEntry;
  } else {
    question.submissions.push(submissionEntry);
  }

  await question.save();
  await recomputeResultScore(resultId);

  res.status(200).json({
    success: true,
    data: { status, testCasesPassed: passed, testCasesTotal: total, marksAwarded },
  });
});

// @desc    Create a new coding question
// @route   POST /api/coding/question
// @access  Private (Teacher)
const createCodingQuestion = asyncHandler(async (req, res) => {
  const { question, description, examId, examples, constraints, testCases, marks } = req.body;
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

  const resolvedMarks = marks === undefined || marks === null ? 10 : Number(marks);
  if (!(resolvedMarks > 0) || resolvedMarks % 5 !== 0) {
    res.status(400);
    throw new Error("Marks must be a positive multiple of 5");
  }

  try {
    const newQuestion = await CodingQuestion.create({
      question,
      description,
      examples: examples || [],
      constraints: constraints || [],
      testCases: testCases || [],
      marks: resolvedMarks,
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
    .select("-submissions") // Don't send other students' submissions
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
    }).select("-submissions"); // Students must never see other students' code/marks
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
