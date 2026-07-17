import mongoose from "mongoose";
import bcrypt from "bcryptjs";
const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      require: true,
    },

    email: {
      type: String,
      require: true,
      unique: true,
    },

    password: {
      type: String,
      require: true,
    },
    role: {
      type: String,
      require: true,
    },
    faceDescriptor: {
      type: [Number],
      required: false,
    },
    collegeCode: {
      type: String,
      default: '',
      uppercase: true,
      trim: true,
    },
    phone: {
      type: String,
      default: '',
    },
    college: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: '',
    },
    state: {
      type: String,
      default: '',
    },
    pincode: {
      type: String,
      default: '',
    },
    university: {
      type: String,
      default: '',
    },
    cgpa: {
      type: String,
      default: '',
    },
    twelfthPercentage: {
      type: String,
      default: '',
    },
    tenthPercentage: {
      type: String,
      default: '',
    },
    profileCompleted: {
      type: Boolean,
      default: false,
    },
    securityQuestion: {
      type: String,
      default: "",
    },
    securityAnswer: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);
// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  // this contain User Oject
  return await bcrypt.compare(enteredPassword, this.password);
};

// Match user entered security answer to hashed answer in database (case/whitespace insensitive)
userSchema.methods.matchSecurityAnswer = async function (enteredAnswer) {
  if (!this.securityAnswer || !enteredAnswer) return false;
  return await bcrypt.compare(enteredAnswer.trim().toLowerCase(), this.securityAnswer);
};

// Encrypt password using bcrypt
userSchema.pre("save", async function (next) {
  // if this user obj is not modified mode next
  // else if user obj is create or modified like during update then hash password
  if (this.isModified("password")) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }

  if (this.isModified("securityAnswer") && this.securityAnswer) {
    const salt = await bcrypt.genSalt(10);
    this.securityAnswer = await bcrypt.hash(this.securityAnswer.trim().toLowerCase(), salt);
  }

  next();
});

const User = mongoose.model("User", userSchema);

export default User;
