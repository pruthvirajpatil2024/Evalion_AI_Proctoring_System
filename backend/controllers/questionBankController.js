import asyncHandler from "express-async-handler";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "seed", "data");

const readJson = (filename) => {
  const filePath = path.join(DATA_DIR, filename);
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw);
};

// @desc    Get the static MCQ + coding question bank used to import questions into an exam
// @route   GET /api/users/question-bank
// @access  Private
const getQuestionBank = asyncHandler(async (req, res) => {
  const mcq = readJson("mcqBank.json");
  const coding = readJson("codingBank.json");
  res.status(200).json({ mcq, coding });
});

export { getQuestionBank };
