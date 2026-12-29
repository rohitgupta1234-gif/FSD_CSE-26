const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required."],
      trim: true,
      minlength: [2, "Student name must be at least 2 characters long."],
      maxlength: [100, "Student name cannot exceed 100 characters."],
    },
    email: {
      type: String,
      required: [true, "Email address is required."],
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value) => EMAIL_REGEX.test(value),
        message: "Please provide a valid email address.",
      },
    },
    age: {
      type: Number,
      required: [true, "Student age is required."],
      min: [18, "Student age must be at least 18."],
      validate: {
        validator: (value) => Number.isInteger(value),
        message: "Student age must be a whole number.",
      },
    },
    course: {
      type: String,
      required: [true, "Course name is required."],
      trim: true,
      minlength: [2, "Course name must be at least 2 characters long."],
      maxlength: [100, "Course name cannot exceed 100 characters."],
    },
    enrollmentDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
