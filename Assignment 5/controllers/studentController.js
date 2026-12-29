const mongoose = require("mongoose");
const Student = require("../models/Student");

const ALLOWED_FIELDS = ["name", "email", "age", "course", "enrollmentDate"];

function isValidObjectId(id) {
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
    return false;
  }
  return String(new mongoose.Types.ObjectId(id)) === id;
}

function handleControllerError(res, err) {
  if (err && err.code === 11000) {
    return res.status(400).json({
      success: false,
      message: "A student with this email address already exists.",
    });
  }

  if (err && err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join(" "),
      errors: messages,
    });
  }

  if (err && err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid value provided for field "${err.path}".`,
    });
  }

  return res.status(500).json({
    success: false,
    message: "An unexpected database error occurred.",
  });
}

function extractPermittedFields(body) {
  const payload = {};

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a valid JSON object.", data: null };
  }

  for (const field of ALLOWED_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field) && body[field] !== undefined) {
      payload[field] = body[field];
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, "email") && typeof payload.email === "string") {
    payload.email = payload.email.trim().toLowerCase();
  }

  if (Object.prototype.hasOwnProperty.call(payload, "enrollmentDate")) {
    if (payload.enrollmentDate === "" || payload.enrollmentDate === null) {
      delete payload.enrollmentDate;
    } else {
      const parsedDate = new Date(payload.enrollmentDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return { error: "Please provide a valid enrollmentDate.", data: null };
      }
      payload.enrollmentDate = parsedDate;
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, "age")) {
    if (typeof payload.age !== "number" || !Number.isFinite(payload.age)) {
      return { error: "Student age must be a valid number.", data: null };
    }
  }

  return { error: null, data: payload };
}

// POST /students
async function createStudent(req, res) {
  try {
    const { error, data } = extractPermittedFields(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const student = await Student.create(data);
    return res.status(201).json({
      success: true,
      message: "Student created successfully.",
      data: student,
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
}

// GET /students (optional ?minAge=20)
async function getAllStudents(req, res) {
  try {
    const filter = {};

    if (req.query.minAge !== undefined && req.query.minAge !== "") {
      const rawMinAge = String(req.query.minAge).trim();
      const minAge = Number(rawMinAge);

      if (!/^\d+(\.\d+)?$/.test(rawMinAge) || !Number.isFinite(minAge) || minAge < 0) {
        return res.status(400).json({
          success: false,
          message: "minAge query parameter must be a valid non-negative number.",
        });
      }

      filter.age = { $gte: minAge };
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
}

// GET /students/:id
async function getStudentById(req, res) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID format.",
      });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: student,
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
}

// PUT /students/:id
async function updateStudent(req, res) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID format.",
      });
    }

    const { error, data } = extractPermittedFields(req.body);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide at least one valid field to update (name, email, age, course, enrollmentDate).",
      });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student updated successfully.",
      data: updatedStudent,
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
}

// DELETE /students/:id
async function deleteStudent(req, res) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID format.",
      });
    }

    const deletedStudent = await Student.findByIdAndDelete(id);
    if (!deletedStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student deleted successfully.",
      data: deletedStudent,
    });
  } catch (err) {
    return handleControllerError(res, err);
  }
}

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
  isValidObjectId,
};
