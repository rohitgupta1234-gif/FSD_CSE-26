const bookModel = require("../models/bookModel");

const MIN_PUBLICATION_YEAR = 1000;
const MAX_PUBLICATION_YEAR = new Date().getFullYear() + 1;

function parseBookId(rawId) {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return null;
  }
  return id;
}

function validateBookPayload(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      errors: ["Request body must be a valid JSON object."],
      data: null,
    };
  }

  const { title, author, category, isbn, publicationYear, quantity } = body;

  if (typeof title !== "string" || title.trim().length === 0) {
    errors.push("Book title is required and must be a non-empty string.");
  }

  if (typeof author !== "string" || author.trim().length === 0) {
    errors.push("Author name is required and must be a non-empty string.");
  }

  if (typeof category !== "string" || category.trim().length === 0) {
    errors.push("Category is required and must be a non-empty string.");
  }

  if (typeof isbn !== "string" || isbn.trim().length === 0) {
    errors.push("ISBN is required and must be a non-empty string.");
  } else {
    const cleanedIsbn = isbn.replace(/[\s-]/g, "");
    if (!/^[0-9Xx]{10,13}$/.test(cleanedIsbn)) {
      errors.push("ISBN must contain 10 to 13 digits (hyphens allowed).");
    }
  }

  if (
    typeof publicationYear !== "number" ||
    !Number.isFinite(publicationYear) ||
    !Number.isInteger(publicationYear) ||
    publicationYear < MIN_PUBLICATION_YEAR ||
    publicationYear > MAX_PUBLICATION_YEAR
  ) {
    errors.push(
      `Publication year must be an integer between ${MIN_PUBLICATION_YEAR} and ${MAX_PUBLICATION_YEAR}.`
    );
  }

  if (
    typeof quantity !== "number" ||
    !Number.isFinite(quantity) ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    errors.push("Quantity is required and must be a finite non-negative integer.");
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: {
      title: title.trim(),
      author: author.trim(),
      category: category.trim(),
      isbn: isbn.trim(),
      publicationYear,
      quantity,
    },
  };
}

function getAllBooks(req, res) {
  const books = bookModel.getAllBooks();
  return res.status(200).json(books);
}

function createBook(req, res) {
  const { errors, data } = validateBookPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const duplicate = bookModel.findBookByIsbn(data.isbn);
  if (duplicate) {
    return res.status(409).json({
      error: `A book with ISBN "${data.isbn}" already exists ("${duplicate.title}").`,
    });
  }

  const createdBook = bookModel.createBook(data);
  return res.status(201).json(createdBook);
}

function updateBook(req, res) {
  const id = parseBookId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: `Invalid book ID "${req.params.id}". ID must be a positive integer.`,
    });
  }

  const existing = bookModel.getBookById(id);
  if (!existing) {
    return res.status(404).json({
      error: `Book with ID ${id} not found.`,
    });
  }

  const { errors, data } = validateBookPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const duplicate = bookModel.findBookByIsbn(data.isbn, id);
  if (duplicate) {
    return res.status(409).json({
      error: `Another book with ISBN "${data.isbn}" already exists ("${duplicate.title}").`,
    });
  }

  const updatedBook = bookModel.updateBook(id, data);
  return res.status(200).json(updatedBook);
}

function deleteBook(req, res) {
  const id = parseBookId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: `Invalid book ID "${req.params.id}". ID must be a positive integer.`,
    });
  }

  const deletedBook = bookModel.deleteBook(id);
  if (!deletedBook) {
    return res.status(404).json({
      error: `Book with ID ${id} not found.`,
    });
  }

  return res.status(200).json({
    message: `Book "${deletedBook.title}" (ID: ${deletedBook.id}) deleted successfully.`,
    book: deletedBook,
  });
}

module.exports = {
  getAllBooks,
  createBook,
  updateBook,
  deleteBook,
};
