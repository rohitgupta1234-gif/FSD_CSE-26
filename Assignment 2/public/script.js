const API_BASE = "/books";
const MAX_YEAR = new Date().getFullYear() + 1;

let books = [];
let searchQuery = "";
let selectedCategory = "";
let editingBookId = null;
let pendingDeleteBook = null;

// DOM Elements
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const navLinkItems = document.querySelectorAll(".nav-link");
const navAddBook = document.getElementById("navAddBook");

const statTotalTitles = document.getElementById("statTotalTitles");
const statTotalCopies = document.getElementById("statTotalCopies");
const statTotalCategories = document.getElementById("statTotalCategories");
const statInStockTitles = document.getElementById("statInStockTitles");

const refreshBtn = document.getElementById("refreshBtn");
const retryBtn = document.getElementById("retryBtn");
const openAddModalBtn = document.getElementById("openAddModalBtn");
const tableAddBtn = document.getElementById("tableAddBtn");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const clearFilterBtn = document.getElementById("clearFilterBtn");
const bookCountBadge = document.getElementById("bookCountBadge");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const errorStateMessage = document.getElementById("errorStateMessage");
const tableWrapper = document.getElementById("tableWrapper");
const bookTableBody = document.getElementById("bookTableBody");
const emptyState = document.getElementById("emptyState");
const emptyStateTitle = document.getElementById("emptyStateTitle");
const emptyStateMessage = document.getElementById("emptyStateMessage");

const bookModal = document.getElementById("bookModal");
const bookModalTitle = document.getElementById("bookModalTitle");
const bookForm = document.getElementById("bookForm");
const bookIdInput = document.getElementById("bookIdInput");
const bookTitleInput = document.getElementById("bookTitleInput");
const bookAuthorInput = document.getElementById("bookAuthorInput");
const bookCategoryInput = document.getElementById("bookCategoryInput");
const bookIsbnInput = document.getElementById("bookIsbnInput");
const bookYearInput = document.getElementById("bookYearInput");
const bookQuantityInput = document.getElementById("bookQuantityInput");
const saveBookBtn = document.getElementById("saveBookBtn");
const closeBookModalBtn = document.getElementById("closeBookModalBtn");
const cancelBookBtn = document.getElementById("cancelBookBtn");

const deleteModal = document.getElementById("deleteModal");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const closeDeleteModalBtn = document.getElementById("closeDeleteModalBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

const toastContainer = document.getElementById("toastContainer");

// Utility Helpers
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const text = document.createElement("span");
  text.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Dismiss notification");
  closeBtn.innerHTML = "&times;";
  closeBtn.addEventListener("click", () => toast.remove());

  toast.append(text, closeBtn);
  toastContainer.appendChild(toast);

  window.setTimeout(() => {
    if (toast.isConnected) {
      toast.remove();
    }
  }, 4200);
}

function setLoading(isLoading) {
  loadingState.classList.toggle("hidden", !isLoading);
  if (isLoading) {
    errorState.classList.add("hidden");
    tableWrapper.classList.add("hidden");
    emptyState.classList.add("hidden");
  }
}

function showErrorState(message) {
  errorStateMessage.textContent = message;
  errorState.classList.remove("hidden");
  tableWrapper.classList.add("hidden");
  emptyState.classList.add("hidden");
}

// API Wrapper
async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}.`;
    if (payload && payload.error) {
      message = payload.details
        ? `${payload.error} ${payload.details.join(" ")}`
        : payload.error;
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload;
}

// Stats & Category Dropdown
function updateStats() {
  const totalTitles = books.length;
  const totalCopies = books.reduce((sum, b) => sum + b.quantity, 0);
  const categories = new Set(books.map((b) => b.category.trim().toLowerCase()));
  const inStockTitles = books.filter((b) => b.quantity > 0).length;

  statTotalTitles.textContent = totalTitles.toLocaleString("en-IN");
  statTotalCopies.textContent = totalCopies.toLocaleString("en-IN");
  statTotalCategories.textContent = categories.size.toLocaleString("en-IN");
  statInStockTitles.textContent = inStockTitles.toLocaleString("en-IN");
}

function updateCategoryFilter() {
  const categoryMap = new Map();
  books.forEach((book) => {
    const key = book.category.trim().toLowerCase();
    if (!categoryMap.has(key)) {
      categoryMap.set(key, book.category.trim());
    }
  });

  const sorted = Array.from(categoryMap.values()).sort((a, b) =>
    a.localeCompare(b)
  );

  categoryFilter.innerHTML = '<option value="">All Categories</option>';
  sorted.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    categoryFilter.appendChild(option);
  });

  const matched = sorted.find(
    (cat) => cat.toLowerCase() === selectedCategory.toLowerCase()
  );

  if (matched) {
    selectedCategory = matched;
    categoryFilter.value = matched;
  } else {
    selectedCategory = "";
    categoryFilter.value = "";
  }
}

// Render Books Table
function renderBooks() {
  const query = searchQuery.trim().toLowerCase();
  const filtered = books.filter((book) => {
    const matchesCategory =
      !selectedCategory ||
      book.category.trim().toLowerCase() === selectedCategory.toLowerCase();

    const matchesSearch =
      !query ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.isbn.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });

  const label = filtered.length === 1 ? "book" : "books";
  bookCountBadge.textContent = `${filtered.length} ${label}`;

  if (filtered.length === 0) {
    tableWrapper.classList.add("hidden");
    emptyState.classList.remove("hidden");
    bookTableBody.innerHTML = "";

    if (query || selectedCategory) {
      emptyStateTitle.textContent = "No matching books";
      emptyStateMessage.textContent =
        "Try clearing your search or category filter to view all books.";
    } else {
      emptyStateTitle.textContent = "The library catalog is empty";
      emptyStateMessage.textContent =
        "Click \"Add Book\" to add your first book record.";
    }
    return;
  }

  emptyState.classList.add("hidden");
  tableWrapper.classList.remove("hidden");

  bookTableBody.innerHTML = filtered
    .map((book) => {
      const availabilityClass =
        book.quantity > 0 ? "status-pill status-available" : "status-pill status-out";
      const availabilityText =
        book.quantity > 0 ? `${book.quantity} available` : "Out of stock";

      return `
        <tr>
          <td class="book-id">#${book.id}</td>
          <td>
            <div class="book-title">${escapeHtml(book.title)}</div>
            <div class="book-author">by ${escapeHtml(book.author)}</div>
          </td>
          <td><span class="category-badge">${escapeHtml(book.category)}</span></td>
          <td class="book-isbn">${escapeHtml(book.isbn)}</td>
          <td class="text-center">${book.publicationYear}</td>
          <td class="text-center"><span class="${availabilityClass}">${availabilityText}</span></td>
          <td class="text-center">
            <div class="action-buttons">
              <button type="button" class="btn btn-sm btn-edit" data-action="edit" data-id="${book.id}">
                Edit
              </button>
              <button type="button" class="btn btn-sm btn-delete-outline" data-action="delete" data-id="${book.id}">
                Delete
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

// Fetch Books
async function loadBooks() {
  setLoading(true);
  try {
    books = await apiRequest(API_BASE);
    updateStats();
    updateCategoryFilter();
    setLoading(false);
    renderBooks();
  } catch (err) {
    setLoading(false);
    showErrorState(err.message || "Unable to connect to the backend server.");
    showToast(err.message || "Failed to load books.", "error");
  }
}

// Form Validation
function clearFormErrors() {
  ["Title", "Author", "Category", "Isbn", "Year", "Quantity"].forEach((name) => {
    document.getElementById(`book${name}Error`).textContent = "";
    document.getElementById(`book${name}Input`).classList.remove("is-invalid");
  });
}

function setFieldError(name, message) {
  document.getElementById(`book${name}Error`).textContent = message;
  document.getElementById(`book${name}Input`).classList.add("is-invalid");
}

function validateAndCollectForm() {
  clearFormErrors();
  let isValid = true;

  const title = bookTitleInput.value.trim();
  const author = bookAuthorInput.value.trim();
  const category = bookCategoryInput.value.trim();
  const isbn = bookIsbnInput.value.trim();
  const rawYear = bookYearInput.value.trim();
  const rawQuantity = bookQuantityInput.value.trim();

  if (!title) {
    setFieldError("Title", "Book title is required.");
    isValid = false;
  }

  if (!author) {
    setFieldError("Author", "Author name is required.");
    isValid = false;
  }

  if (!category) {
    setFieldError("Category", "Category is required.");
    isValid = false;
  }

  if (!isbn) {
    setFieldError("Isbn", "ISBN is required.");
    isValid = false;
  } else if (!/^[0-9Xx]{10,13}$/.test(isbn.replace(/[\s-]/g, ""))) {
    setFieldError("Isbn", "Enter 10 to 13 digits (hyphens allowed).");
    isValid = false;
  }

  const publicationYear = Number(rawYear);
  if (
    rawYear === "" ||
    !Number.isInteger(publicationYear) ||
    publicationYear < 1000 ||
    publicationYear > MAX_YEAR
  ) {
    setFieldError("Year", `Enter a year between 1000 and ${MAX_YEAR}.`);
    isValid = false;
  }

  const quantity = Number(rawQuantity);
  if (rawQuantity === "" || !Number.isInteger(quantity) || quantity < 0) {
    setFieldError("Quantity", "Enter a non-negative whole number.");
    isValid = false;
  }

  if (!isValid) {
    return null;
  }

  return { title, author, category, isbn, publicationYear, quantity };
}

// Add / Edit Modal Controls
function openAddModal() {
  editingBookId = null;
  bookModalTitle.textContent = "Add New Book";
  saveBookBtn.textContent = "Add Book";
  bookForm.reset();
  bookIdInput.value = "";
  clearFormErrors();
  bookModal.classList.remove("hidden");
  bookTitleInput.focus();
}

function openEditModal(book) {
  editingBookId = book.id;
  bookModalTitle.textContent = `Edit Book #${book.id}`;
  saveBookBtn.textContent = "Save Changes";
  clearFormErrors();
  bookIdInput.value = String(book.id);
  bookTitleInput.value = book.title;
  bookAuthorInput.value = book.author;
  bookCategoryInput.value = book.category;
  bookIsbnInput.value = book.isbn;
  bookYearInput.value = String(book.publicationYear);
  bookQuantityInput.value = String(book.quantity);
  bookModal.classList.remove("hidden");
  bookTitleInput.focus();
}

function closeBookModal() {
  bookModal.classList.add("hidden");
  editingBookId = null;
  clearFormErrors();
}

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = validateAndCollectForm();
  if (!payload) return;

  const isEditing = editingBookId !== null;
  saveBookBtn.disabled = true;
  saveBookBtn.textContent = isEditing ? "Saving..." : "Adding...";

  try {
    if (isEditing) {
      const updated = await apiRequest(
        `${API_BASE}/${encodeURIComponent(editingBookId)}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );
      closeBookModal();
      showToast(`Updated "${updated.title}" (ID #${updated.id}) successfully.`);
    } else {
      const created = await apiRequest(API_BASE, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      closeBookModal();
      showToast(`Added "${created.title}" (ID #${created.id}) to the library.`);
    }
    await loadBooks();
  } catch (err) {
    showToast(err.message || "Could not save book record.", "error");
  } finally {
    saveBookBtn.disabled = false;
    saveBookBtn.textContent = isEditing ? "Save Changes" : "Add Book";
  }
});

// Delete Modal Controls
function openDeleteModal(book) {
  pendingDeleteBook = book;
  deleteModalMessage.textContent = `Are you sure you want to delete "${book.title}" by ${book.author} (ID #${book.id})?`;
  deleteModal.classList.remove("hidden");
  confirmDeleteBtn.focus();
}

function closeDeleteModal() {
  pendingDeleteBook = null;
  deleteModal.classList.add("hidden");
}

confirmDeleteBtn.addEventListener("click", async () => {
  if (!pendingDeleteBook) return;
  const { id } = pendingDeleteBook;

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting...";

  try {
    const result = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    closeDeleteModal();
    showToast(result.message || `Book #${id} deleted successfully.`);
    await loadBooks();
  } catch (err) {
    closeDeleteModal();
    showToast(err.message || "Could not delete book.", "error");
    await loadBooks();
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete Book";
  }
});

// Table Action Delegation
bookTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const book = books.find((item) => item.id === id);
  if (!book) {
    showToast(`Book #${id} could not be found.`, "error");
    return;
  }

  if (button.dataset.action === "edit") {
    openEditModal(book);
  } else if (button.dataset.action === "delete") {
    openDeleteModal(book);
  }
});

// Event Listeners
openAddModalBtn.addEventListener("click", openAddModal);
tableAddBtn.addEventListener("click", openAddModal);
navAddBook.addEventListener("click", (event) => {
  event.preventDefault();
  navLinks.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
  openAddModal();
});

closeBookModalBtn.addEventListener("click", closeBookModal);
cancelBookBtn.addEventListener("click", closeBookModal);
bookModal.addEventListener("click", (event) => {
  if (event.target === bookModal) closeBookModal();
});

closeDeleteModalBtn.addEventListener("click", closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderBooks();
});

categoryFilter.addEventListener("change", () => {
  selectedCategory = categoryFilter.value;
  renderBooks();
});

clearFilterBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  categoryFilter.value = "";
  selectedCategory = "";
  renderBooks();
});

refreshBtn.addEventListener("click", loadBooks);
retryBtn.addEventListener("click", loadBooks);

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinkItems.forEach((link) => {
  if (link === navAddBook) return;
  link.addEventListener("click", () => {
    navLinkItems.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!bookModal.classList.contains("hidden")) closeBookModal();
    if (!deleteModal.classList.contains("hidden")) closeDeleteModal();
  }
});

// Set max publication year attribute dynamically
bookYearInput.setAttribute("max", String(MAX_YEAR));

// Initial Load via GET /books
loadBooks();
