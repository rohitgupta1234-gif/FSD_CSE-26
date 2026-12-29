const INITIAL_BOOKS = [
  {
    id: 1,
    title: "The Alchemist",
    author: "Paulo Coelho",
    category: "Fiction",
    isbn: "9780061122415",
    publicationYear: 1988,
    quantity: 5,
  },
  {
    id: 2,
    title: "Atomic Habits",
    author: "James Clear",
    category: "Self-Help",
    isbn: "9780735211292",
    publicationYear: 2018,
    quantity: 8,
  },
  {
    id: 3,
    title: "Clean Code",
    author: "Robert C. Martin",
    category: "Programming",
    isbn: "9780132350884",
    publicationYear: 2008,
    quantity: 4,
  },
  {
    id: 4,
    title: "The Psychology of Money",
    author: "Morgan Housel",
    category: "Finance",
    isbn: "9780857197689",
    publicationYear: 2020,
    quantity: 6,
  },
];

let books = INITIAL_BOOKS.map((book) => ({ ...book }));
let nextId = INITIAL_BOOKS.length + 1;

function normalizeIsbn(isbn) {
  return String(isbn).replace(/[\s-]/g, "").toUpperCase();
}

function getAllBooks() {
  return books.map((book) => ({ ...book }));
}

function getBookById(id) {
  const book = books.find((item) => item.id === id);
  return book ? { ...book } : null;
}

function findBookByIsbn(isbn, excludeId = null) {
  const normalizedTarget = normalizeIsbn(isbn);
  const match = books.find(
    (item) =>
      normalizeIsbn(item.isbn) === normalizedTarget &&
      (excludeId === null || item.id !== excludeId)
  );
  return match ? { ...match } : null;
}

function createBook({ title, author, category, isbn, publicationYear, quantity }) {
  const newBook = {
    id: nextId++,
    title,
    author,
    category,
    isbn,
    publicationYear,
    quantity,
  };
  books.push(newBook);
  return { ...newBook };
}

function updateBook(
  id,
  { title, author, category, isbn, publicationYear, quantity }
) {
  const index = books.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }

  const updatedBook = {
    id,
    title,
    author,
    category,
    isbn,
    publicationYear,
    quantity,
  };
  books[index] = updatedBook;
  return { ...updatedBook };
}

function deleteBook(id) {
  const index = books.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }

  const [removed] = books.splice(index, 1);
  return { ...removed };
}

function resetBooks() {
  books = INITIAL_BOOKS.map((book) => ({ ...book }));
  nextId = INITIAL_BOOKS.length + 1;
}

function clearBooks() {
  books = [];
  nextId = 1;
}

module.exports = {
  INITIAL_BOOKS,
  getAllBooks,
  getBookById,
  findBookByIsbn,
  createBook,
  updateBook,
  deleteBook,
  resetBooks,
  clearBooks,
};
