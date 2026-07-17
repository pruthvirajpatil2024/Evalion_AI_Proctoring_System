import asyncHandler from "express-async-handler";
import User from "./../models/userModel.js";
import generateToken from "../utils/generateToken.js";
import { isValidCollegeCode, normalizeCollegeCode } from "../utils/collegeCodes.js";

const PROFILE_FIELDS = [
  "phone",
  "college",
  "city",
  "state",
  "pincode",
  "university",
  "cgpa",
  "twelfthPercentage",
  "tenthPercentage",
];

const computeProfileCompleted = (user) => {
  // Only students are required to fill in academic/personal details
  if (user.role !== "student") return true;
  return PROFILE_FIELDS.every((field) => (user[field] || "").toString().trim() !== "");
};

const buildUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  faceDescriptor: user.faceDescriptor,
  collegeCode: user.collegeCode,
  phone: user.phone,
  college: user.college,
  city: user.city,
  state: user.state,
  pincode: user.pincode,
  university: user.university,
  cgpa: user.cgpa,
  twelfthPercentage: user.twelfthPercentage,
  tenthPercentage: user.tenthPercentage,
  profileCompleted: user.profileCompleted,
  // Only the question is safe to expose - never the hashed answer
  securityQuestion: user.securityQuestion,
});

const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    generateToken(res, user._id);

    res.status(201).json({
      ...buildUserResponse(user),
      password_encrypted: user.password,
      message: "User Successfully login with role: " + user.role,
    });
  } else {
    res.status(401);
    throw new Error("Invalid User email or password ");
  }
});

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, collegeCode, faceDescriptor } = req.body;

  if (!collegeCode || !isValidCollegeCode(collegeCode)) {
    res.status(400);
    throw new Error("Invalid college code");
  }

  const userExist = await User.findOne({ email });

  if (userExist) {
    res.status(400);
    throw new Error("User Already Exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    faceDescriptor,
    collegeCode: normalizeCollegeCode(collegeCode),
  });

  if (user) {
    generateToken(res, user._id);

    res.status(201).json({
      ...buildUserResponse(user),
      password_encrypted: user.password,
      message: "User Successfully created with role: " + user.role,
    });
  } else {
    res.status(400);
    throw new Error("Invalid User Data");
  }
});

const logoutUser = asyncHandler(async (req, res) => {
  res.cookie("jwt", "", {
    httpOnly: true,
    secure: true,
    sameSite: "None",
    expires: new Date(0),
  });
  res.status(200).json({ message: " User logout User" });
});

const getUserProfile = asyncHandler(async (req, res) => {
  res.status(200).json(buildUserResponse(req.user));
});

const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    user.name = req.body.name || user.name;
    user.email = req.body.email || user.email;
    user.role = req.body.role || user.role;

    if (req.body.password) {
      if (req.body.oldPassword) {
        if (!(await user.matchPassword(req.body.oldPassword))) {
          res.status(401);
          throw new Error("Old password is incorrect");
        }
      } else if (req.body.securityAnswer) {
        if (!(await user.matchSecurityAnswer(req.body.securityAnswer))) {
          res.status(401);
          throw new Error("Security question answer is incorrect");
        }
      } else {
        res.status(400);
        throw new Error("Enter your old password, or verify your security question, to set a new password");
      }

      user.password = req.body.password;
    }

    if (req.body.securityQuestion !== undefined) {
      user.securityQuestion = req.body.securityQuestion;
    }
    if (req.body.newSecurityAnswer) {
      user.securityAnswer = req.body.newSecurityAnswer;
    }

    PROFILE_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    user.profileCompleted = computeProfileCompleted(user);

    const updatedUser = await user.save();
    res.status(200).json(buildUserResponse(updatedUser));
  } else {
    res.status(404);
    throw new Error("User Not Found");
  }
});
// @desc    Verify the logged-in user's security question answer (used to bypass
//          entering the old password when changing it from the profile page)
// @route   POST /api/users/verify-security-answer
// @access  Private
const verifySecurityAnswer = asyncHandler(async (req, res) => {
  const { securityAnswer } = req.body;
  const user = await User.findById(req.user._id);

  if (!user.securityQuestion || !user.securityAnswer) {
    res.status(400);
    throw new Error("You haven't set a security question yet");
  }

  const isMatch = await user.matchSecurityAnswer(securityAnswer);
  if (!isMatch) {
    res.status(401);
    throw new Error("Incorrect answer");
  }

  res.status(200).json({ success: true });
});

// @desc    Look up a user's security question by email (forgot password, step 1)
// @route   GET /api/users/security-question?email=
// @access  Public
const getSecurityQuestionByEmail = asyncHandler(async (req, res) => {
  const { email } = req.query;
  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }

  const user = await User.findOne({ email });
  if (!user || !user.securityQuestion) {
    res.status(404);
    throw new Error("No security question found for that email");
  }

  res.status(200).json({ securityQuestion: user.securityQuestion });
});

// @desc    Reset a forgotten password using the security question answer
// @route   POST /api/users/reset-password
// @access  Public
const resetPasswordWithSecurityAnswer = asyncHandler(async (req, res) => {
  const { email, securityAnswer, newPassword } = req.body;
  if (!email || !securityAnswer || !newPassword) {
    res.status(400);
    throw new Error("Email, security answer, and new password are all required");
  }

  const user = await User.findOne({ email });
  if (!user || !user.securityQuestion) {
    res.status(404);
    throw new Error("No security question found for that email");
  }

  const isMatch = await user.matchSecurityAnswer(securityAnswer);
  if (!isMatch) {
    res.status(401);
    throw new Error("Incorrect answer to security question");
  }

  user.password = newPassword;
  await user.save();

  res.status(200).json({ success: true, message: "Password reset successfully" });
});

const getStudents = asyncHandler(async (req, res) => {
  const students = await User.find({
    role: "student",
    collegeCode: req.user.collegeCode,
  }).select("name email _id");
  res.status(200).json(students);
});

export {
  authUser,
  registerUser,
  logoutUser,
  getUserProfile,
  updateUserProfile,
  getStudents,
  verifySecurityAnswer,
  getSecurityQuestionByEmail,
  resetPasswordWithSecurityAnswer,
};
