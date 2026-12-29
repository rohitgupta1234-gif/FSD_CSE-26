const express = require("express");
const studentController = require("../controllers/studentController");

const router = express.Router();

// POST /students - Create a new student
router.post("/", studentController.createStudent);

// GET /students - Get all students (supports optional ?minAge=20)
router.get("/", studentController.getAllStudents);

// GET /students/:id - Get a student by MongoDB ObjectId
router.get("/:id", studentController.getStudentById);

// PUT /students/:id - Update student details using $set
router.put("/:id", studentController.updateStudent);

// DELETE /students/:id - Delete a student from MongoDB
router.delete("/:id", studentController.deleteStudent);

module.exports = router;
