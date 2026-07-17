import mongoose from "mongoose";
import { v4 as uuidv4 } from "uuid";

const examSchema = mongoose.Schema(
  {
    examName: {
      type: String,
      required: true,
    },
    totalQuestions: {
      type: Number,
      required: true,
    },
    // MCQ round duration, in minutes
    duration: {
      type: Number,
      required: true,
    },
    // Coding round duration, in minutes - defaults to the MCQ duration for exams
    // created before this field existed, and can be overridden per exam.
    codingDuration: {
      type: Number,
      default: 30,
    },
    liveDate: {
      type: Date,
      required: true,
    },
    deadDate: {
      type: Date,
      required: true,
    },
    // Define examId field with UUID generation
    examId: {
      type: String,
      default: uuidv4, // Generate a new UUID for each document
      unique: true, // Ensure uniqueness of UUIDs
    },
    // The college this exam belongs to, taken from the creating teacher's account.
    // Scopes exam visibility/editing/results/logs to teachers and students of the same college.
    collegeCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    assignedStudents: [
      {
        studentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        studentEmail: {
          type: String,
          required: true,
        },
        studentName: {
          type: String,
          required: true,
        },
        attemptsAllowed: {
          type: Number,
          default: 1,
        },
      }
    ],
  },
  {
    timestamps: true,
  }
);

const Exam = mongoose.model("Exam", examSchema);

export default Exam;
