import Question from "../models/quesModel.js";
import CodingQuestion from "../models/codingQuestionModel.js";
import Result from "../models/resultModel.js";

// Sum of every question's marks for an exam (MCQ ansmarks + coding marks).
// Falls back to the pre-marks defaults (1 / 10) for legacy documents that
// predate these fields, so older exams don't silently compute maxMarks: 0.
export const computeMaxMarks = async (examId) => {
  const [mcqQuestions, codingQuestions] = await Promise.all([
    Question.find({ examId }).select("ansmarks"),
    CodingQuestion.find({ examId }).select("marks"),
  ]);

  const mcqMax = mcqQuestions.reduce((sum, q) => sum + (q.ansmarks || 1), 0);
  const codingMax = codingQuestions.reduce((sum, q) => sum + (q.marks || 10), 0);

  return mcqMax + codingMax;
};

// Recomputes and persists a Result's coding/total/percentage after MCQ
// submission or any coding-question grading event for that attempt.
export const recomputeResultScore = async (resultId) => {
  const result = await Result.findById(resultId);
  if (!result) return null;

  const codingQuestions = await CodingQuestion.find({
    examId: result.examId,
    "submissions.resultId": resultId,
  }).select("submissions");

  let codingMarks = 0;
  for (const question of codingQuestions) {
    const submission = question.submissions.find(
      (s) => s.resultId.toString() === resultId.toString(),
    );
    if (submission) {
      codingMarks += submission.marksAwarded || 0;
    }
  }

  const maxMarks = await computeMaxMarks(result.examId);
  const totalScore = (result.totalMarks || 0) + codingMarks;

  result.codingMarks = codingMarks;
  result.totalScore = totalScore;
  result.maxMarks = maxMarks;
  result.percentage = maxMarks > 0 ? (totalScore / maxMarks) * 100 : 0;

  await result.save();
  return result;
};
