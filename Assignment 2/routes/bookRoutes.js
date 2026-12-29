const express = require("express");
const bookController = require("../controllers/bookController");

const router = express.Router();

// GET /books - Display all books
router.get("/", bookController.getAllBooks);

// POST /books - Add a new book
router.post("/", bookController.createBook);

// PUT /books/:id - Update an existing book
router.put("/:id", bookController.updateBook);

// DELETE /books/:id - Delete a book
router.delete("/:id", bookController.deleteBook);

module.exports = router;
