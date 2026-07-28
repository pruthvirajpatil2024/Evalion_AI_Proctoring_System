import mongoose from "mongoose";

const codingSchema = new mongoose.Schema(
  {
    examId: {
      type: String,
      required: [true, "Exam ID is required"],
    },
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Question description is required"],
      trim: true,
    },
    examples: [
      {
        input: { type: String, trim: true, default: "" },
        output: { type: String, trim: true, default: "" },
        explanation: { type: String, trim: true, default: "" },
        _id: false,
      },
    ],
    constraints: [{ type: String, trim: true }],
    testCases: [
      {
        input: { type: String, trim: true, default: "" },
        expectedOutput: { type: String, trim: true, default: "" },
        _id: false,
      },
    ],
    marks: {
      type: Number,
      default: 10,
      validate: {
        validator: (v) => v > 0 && v % 5 === 0,
        message: "Marks must be a positive multiple of 5",
      },
    },
    // One entry per student per exam attempt. Keyed by (userId, resultId) so
    // resubmissions within the same attempt overwrite that attempt's entry
    // without clobbering other students' or other attempts' submissions.
    submissions: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        resultId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Result",
          required: true,
        },
        code: {
          type: String,
          trim: true,
        },
        language: {
          type: String,
          enum: ["javascript", "typescript", "python", "java", "cpp"],
        },
        status: {
          type: String,
          enum: ["pending", "passed", "partial", "failed", "error"],
          default: "pending",
        },
        testCasesPassed: { type: Number, default: 0 },
        testCasesTotal: { type: Number, default: 0 },
        marksAwarded: { type: Number, default: 0 },
        executionTime: { type: Number, default: 0 },
        submittedAt: { type: Date, default: Date.now },
      },
    ],
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Teacher reference is required"],
    },
  },
  {
    timestamps: true,
  }
);

// Add any necessary indexes
codingSchema.index({ examId: 1 });

const CodingQuestion = mongoose.model("CodingQuestion", codingSchema);

export default CodingQuestion;
