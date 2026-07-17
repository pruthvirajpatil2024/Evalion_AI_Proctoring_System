import asyncHandler from "express-async-handler";
import Exam from "./../models/examModel.js";
import Result from "./../models/resultModel.js";

// @desc Get all exams
// @route GET /api/exams
// @access Public
const getExams = asyncHandler(async (req, res) => {
  const exams = await Exam.find({ collegeCode: req.user.collegeCode });

  if (req.user && req.user.role === "student") {
    const studentIdStr = req.user._id.toString();
    const studentEmail = req.user.email;

    const filteredExams = exams.filter(exam =>
      exam.assignedStudents && exam.assignedStudents.some(as =>
        (as.studentId && as.studentId.toString() === studentIdStr) ||
        (as.studentEmail && as.studentEmail.toLowerCase() === studentEmail.toLowerCase())
      )
    );

    const examsWithAttempts = await Promise.all(filteredExams.map(async (exam) => {
      const attemptsCount = await Result.countDocuments({
        examId: exam.examId,
        userId: req.user._id
      });

      const assignment = exam.assignedStudents.find(as =>
        (as.studentId && as.studentId.toString() === studentIdStr) ||
        (as.studentEmail && as.studentEmail.toLowerCase() === studentEmail.toLowerCase())
      );

      const attemptsAllowed = (assignment && assignment.attemptsAllowed !== undefined && assignment.attemptsAllowed !== null) ? assignment.attemptsAllowed : 1;

      const examObj = exam.toObject();
      examObj.attemptsCount = attemptsCount;
      examObj.attemptsAllowed = attemptsAllowed;
      return examObj;
    }));

    return res.status(200).json(examsWithAttempts);
  }

  res.status(200).json(exams);
});

// @desc Create a new exam
// @route POST /api/exams
// @access Private (admin)
const createExam = asyncHandler(async (req, res) => {
  const { examName, totalQuestions, duration, codingDuration, liveDate, deadDate, assignedStudents } = req.body;

  const exam = new Exam({
    examName,
    totalQuestions,
    duration,
    codingDuration,
    liveDate,
    deadDate,
    assignedStudents: assignedStudents || [],
    // Always derived from the authenticated teacher, never trust a client-supplied value here
    collegeCode: req.user.collegeCode,
  });

  const createdExam = await exam.save();

  if (createdExam) {
    res.status(201).json(createdExam);
  } else {
    res.status(400);
    throw new Error("Invalid Exam Data");
  }
});

const DeleteExamById = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const exam = await Exam.findOneAndDelete({ examId, collegeCode: req.user.collegeCode });
  if (!exam) {
    res.status(404);
    throw new Error("Exam not found");
  }
  console.log("deleted exam", exam);
  res.status(200).json(exam);
});

// @desc Update an exam's details, schedule, and assigned students / attempt limits
// @route PUT /api/users/exam/:examId
// @access Private (teacher)
const updateExam = asyncHandler(async (req, res) => {
  const { examId } = req.params;
  const { examName, duration, codingDuration, liveDate, deadDate, assignedStudents } = req.body;

  const exam = await Exam.findOne({ examId, collegeCode: req.user.collegeCode });

  if (!exam) {
    res.status(404);
    throw new Error("Exam not found");
  }

  if (examName !== undefined) exam.examName = examName;
  if (duration !== undefined) exam.duration = duration;
  if (codingDuration !== undefined) exam.codingDuration = codingDuration;
  if (liveDate !== undefined) exam.liveDate = liveDate;
  if (deadDate !== undefined) exam.deadDate = deadDate;
  if (assignedStudents !== undefined) exam.assignedStudents = assignedStudents;

  const updatedExam = await exam.save();
  res.status(200).json(updatedExam);
});

export { getExams, createExam, DeleteExamById, updateExam };
