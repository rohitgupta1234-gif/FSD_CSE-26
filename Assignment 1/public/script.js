const API_BASE = "/products";

let allProducts = [];
let displayedProducts = [];
let activeCategory = "";
let searchQuery = "";
let pendingDeleteProduct = null;

// DOM Elements
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const navLinkItems = document.querySelectorAll(".nav-link");

const statTotalProducts = document.getElementById("statTotalProducts");
const statTotalCategories = document.getElementById("statTotalCategories");
const statTotalQuantity = document.getElementById("statTotalQuantity");
const statTotalValue = document.getElementById("statTotalValue");

const refreshBtn = document.getElementById("refreshBtn");
const retryBtn = document.getElementById("retryBtn");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const resetFilterBtn = document.getElementById("resetFilterBtn");
const activeFilterNotice = document.getElementById("activeFilterNotice");
const productCountBadge = document.getElementById("productCountBadge");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const errorStateMessage = document.getElementById("errorStateMessage");
const tableWrapper = document.getElementById("tableWrapper");
const productTableBody = document.getElementById("productTableBody");
const emptyState = document.getElementById("emptyState");
const emptyStateTitle = document.getElementById("emptyStateTitle");
const emptyStateMessage = document.getElementById("emptyStateMessage");

const addProductForm = document.getElementById("addProductForm");
const addNameInput = document.getElementById("addName");
const addCategoryInput = document.getElementById("addCategory");
const addPriceInput = document.getElementById("addPrice");
const addQuantityInput = document.getElementById("addQuantity");
const addSubmitBtn = document.getElementById("addSubmitBtn");

const editModal = document.getElementById("editModal");
const editProductForm = document.getElementById("editProductForm");
const editIdInput = document.getElementById("editId");
const editNameInput = document.getElementById("editName");
const editCategoryInput = document.getElementById("editCategory");
const editPriceInput = document.getElementById("editPrice");
const editQuantityInput = document.getElementById("editQuantity");
const saveEditBtn = document.getElementById("saveEditBtn");
const closeEditModalBtn = document.getElementById("closeEditModal");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const deleteModal = document.getElementById("deleteModal");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const closeDeleteModalBtn = document.getElementById("closeDeleteModal");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

const toastContainer = document.getElementById("toastContainer");

// Formatting Helpers
const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatCurrency(value) {
  return currencyFormatter.format(value);
}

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
  }, 4000);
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

// API Request Helper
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
    err.payload = payload;
    throw err;
  }

  return payload;
}

// Dashboard Statistics & Category Options
function updateStats(products) {
  const totalProducts = products.length;
  const uniqueCategories = new Set(products.map((p) => p.category.trim().toLowerCase()));
  const totalQuantity = products.reduce((sum, p) => sum + p.quantity, 0);
  const totalValue = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

  statTotalProducts.textContent = totalProducts.toLocaleString("en-IN");
  statTotalCategories.textContent = uniqueCategories.size.toLocaleString("en-IN");
  statTotalQuantity.textContent = totalQuantity.toLocaleString("en-IN");
  statTotalValue.textContent = formatCurrency(totalValue);
}

function updateCategoryDropdown(products) {
  const categoryMap = new Map();
  products.forEach((product) => {
    const key = product.category.trim().toLowerCase();
    if (!categoryMap.has(key)) {
      categoryMap.set(key, product.category.trim());
    }
  });

  const sortedCategories = Array.from(categoryMap.values()).sort((a, b) =>
    a.localeCompare(b)
  );

  const previousValue = activeCategory;
  categoryFilter.innerHTML = '<option value="">All Categories</option>';
  sortedCategories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryFilter.appendChild(option);
  });

  const stillExists = sortedCategories.some(
    (cat) => cat.toLowerCase() === previousValue.toLowerCase()
  );

  if (previousValue && stillExists) {
    const matched = sortedCategories.find(
      (cat) => cat.toLowerCase() === previousValue.toLowerCase()
    );
    categoryFilter.value = matched;
    activeCategory = matched;
  } else {
    categoryFilter.value = "";
    activeCategory = "";
  }
}

function updateFilterNotice() {
  if (!activeCategory) {
    activeFilterNotice.classList.add("hidden");
    activeFilterNotice.textContent = "";
    return;
  }
  activeFilterNotice.classList.remove("hidden");
  activeFilterNotice.textContent = `Filtered by category "${activeCategory}" via GET /products/category/${encodeURIComponent(activeCategory)}`;
}

// Render Table
function getCategoryBadgeClass(category) {
  const normalized = category.trim().toLowerCase();
  if (normalized === "accessories") return "category-badge accessories";
  if (normalized === "stationery") return "category-badge stationery";
  return "category-badge";
}

function renderProducts() {
  const query = searchQuery.trim().toLowerCase();
  const filtered = query
    ? displayedProducts.filter((p) => p.name.toLowerCase().includes(query))
    : displayedProducts;

  const itemLabel = filtered.length === 1 ? "item" : "items";
  productCountBadge.textContent = `${filtered.length} ${itemLabel}`;

  if (filtered.length === 0) {
    tableWrapper.classList.add("hidden");
    emptyState.classList.remove("hidden");
    productTableBody.innerHTML = "";

    if (query) {
      emptyStateTitle.textContent = "No matching products";
      emptyStateMessage.textContent = `No products match "${searchQuery.trim()}". Try a different search term.`;
    } else if (activeCategory) {
      emptyStateTitle.textContent = "No products in this category";
      emptyStateMessage.textContent = `No products were found for "${activeCategory}". Reset the filter to view all products.`;
    } else {
      emptyStateTitle.textContent = "No products available";
      emptyStateMessage.textContent = "Add a new product using the form below to get started.";
    }
    return;
  }

  emptyState.classList.add("hidden");
  tableWrapper.classList.remove("hidden");

  productTableBody.innerHTML = filtered
    .map(
      (product) => `
      <tr>
        <td class="product-id">#${product.id}</td>
        <td class="product-name">${escapeHtml(product.name)}</td>
        <td><span class="${getCategoryBadgeClass(product.category)}">${escapeHtml(product.category)}</span></td>
        <td class="text-right">${escapeHtml(formatCurrency(product.price))}</td>
        <td class="text-right">${product.quantity.toLocaleString("en-IN")}</td>
        <td class="text-center">
          <div class="action-buttons">
            <button type="button" class="btn btn-sm btn-edit" data-action="edit" data-id="${product.id}">
              Edit
            </button>
            <button type="button" class="btn btn-sm btn-delete-outline" data-action="delete" data-id="${product.id}">
              Delete
            </button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

// Fetch All Products & Category Filter
async function loadProducts() {
  setLoading(true);
  try {
    allProducts = await apiRequest(API_BASE);
    updateStats(allProducts);
    updateCategoryDropdown(allProducts);

    if (activeCategory) {
      try {
        displayedProducts = await apiRequest(
          `${API_BASE}/category/${encodeURIComponent(activeCategory)}`
        );
      } catch (err) {
        if (err.status === 404) {
          displayedProducts = [];
        } else {
          throw err;
        }
      }
    } else {
      displayedProducts = [...allProducts];
    }

    updateFilterNotice();
    setLoading(false);
    renderProducts();
  } catch (err) {
    setLoading(false);
    showErrorState(err.message || "Failed to load products from the backend.");
    showToast(err.message || "Failed to load products.", "error");
  }
}

async function applyCategoryFilter(category) {
  activeCategory = category;
  updateFilterNotice();

  if (!category) {
    displayedProducts = [...allProducts];
    errorState.classList.add("hidden");
    renderProducts();
    return;
  }

  setLoading(true);
  try {
    displayedProducts = await apiRequest(
      `${API_BASE}/category/${encodeURIComponent(category)}`
    );
    setLoading(false);
    renderProducts();
  } catch (err) {
    setLoading(false);
    if (err.status === 404) {
      displayedProducts = [];
      renderProducts();
      showToast(err.message, "error");
    } else {
      showErrorState(err.message || "Failed to filter products by category.");
      showToast(err.message || "Category filter failed.", "error");
    }
  }
}

// Client-Side Form Validation
function clearFormErrors(prefix) {
  ["Name", "Category", "Price", "Quantity"].forEach((field) => {
    const errorEl = document.getElementById(`${prefix}${field}Error`);
    const inputEl = document.getElementById(`${prefix}${field}`);
    if (errorEl) errorEl.textContent = "";
    if (inputEl) inputEl.classList.remove("is-invalid");
  });
}

function setFieldError(prefix, field, message) {
  const errorEl = document.getElementById(`${prefix}${field}Error`);
  const inputEl = document.getElementById(`${prefix}${field}`);
  if (errorEl) errorEl.textContent = message;
  if (inputEl) inputEl.classList.add("is-invalid");
}

function validateAndBuildPayload(prefix, inputs) {
  clearFormErrors(prefix);
  let isValid = true;

  const name = inputs.name.value.trim();
  const category = inputs.category.value.trim();
  const rawPrice = inputs.price.value.trim();
  const rawQuantity = inputs.quantity.value.trim();

  if (!name) {
    setFieldError(prefix, "Name", "Product name is required.");
    isValid = false;
  }

  if (!category) {
    setFieldError(prefix, "Category", "Category is required.");
    isValid = false;
  }

  const price = Number(rawPrice);
  if (rawPrice === "" || !Number.isFinite(price) || price < 0) {
    setFieldError(prefix, "Price", "Enter a valid non-negative number.");
    isValid = false;
  }

  const quantity = Number(rawQuantity);
  if (
    rawQuantity === "" ||
    !Number.isFinite(quantity) ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    setFieldError(prefix, "Quantity", "Enter a valid non-negative whole number.");
    isValid = false;
  }

  if (!isValid) {
    return null;
  }

  return { name, category, price, quantity };
}

// Create Product
addProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = validateAndBuildPayload("add", {
    name: addNameInput,
    category: addCategoryInput,
    price: addPriceInput,
    quantity: addQuantityInput,
  });

  if (!payload) return;

  addSubmitBtn.disabled = true;
  addSubmitBtn.textContent = "Adding...";

  try {
    const created = await apiRequest(API_BASE, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    addProductForm.reset();
    clearFormErrors("add");
    showToast(`Added "${created.name}" (ID #${created.id}) successfully.`);
    await loadProducts();
  } catch (err) {
    showToast(err.message || "Could not add product.", "error");
  } finally {
    addSubmitBtn.disabled = false;
    addSubmitBtn.textContent = "Add Product";
  }
});

addProductForm.addEventListener("reset", () => {
  clearFormErrors("add");
});

// Edit Product Modal
function openEditModal(product) {
  clearFormErrors("edit");
  editIdInput.value = String(product.id);
  editNameInput.value = product.name;
  editCategoryInput.value = product.category;
  editPriceInput.value = String(product.price);
  editQuantityInput.value = String(product.quantity);
  editModal.classList.remove("hidden");
  editNameInput.focus();
}

function closeEditModal() {
  editModal.classList.add("hidden");
  clearFormErrors("edit");
}

editProductForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = editIdInput.value;
  const payload = validateAndBuildPayload("edit", {
    name: editNameInput,
    category: editCategoryInput,
    price: editPriceInput,
    quantity: editQuantityInput,
  });

  if (!payload) return;

  saveEditBtn.disabled = true;
  saveEditBtn.textContent = "Saving...";

  try {
    const updated = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    closeEditModal();
    showToast(`Updated "${updated.name}" (ID #${updated.id}) successfully.`);
    await loadProducts();
  } catch (err) {
    showToast(err.message || "Could not update product.", "error");
  } finally {
    saveEditBtn.disabled = false;
    saveEditBtn.textContent = "Save Changes";
  }
});

closeEditModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);
editModal.addEventListener("click", (event) => {
  if (event.target === editModal) closeEditModal();
});

// Delete Product Modal
function openDeleteModal(product) {
  pendingDeleteProduct = product;
  deleteModalMessage.textContent = `Are you sure you want to delete "${product.name}" (ID #${product.id})?`;
  deleteModal.classList.remove("hidden");
  confirmDeleteBtn.focus();
}

function closeDeleteModal() {
  pendingDeleteProduct = null;
  deleteModal.classList.add("hidden");
}

confirmDeleteBtn.addEventListener("click", async () => {
  if (!pendingDeleteProduct) return;

  const { id } = pendingDeleteProduct;
  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting...";

  try {
    const result = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    closeDeleteModal();
    showToast(result.message || `Product #${id} deleted successfully.`);
    await loadProducts();
  } catch (err) {
    closeDeleteModal();
    showToast(err.message || "Could not delete product.", "error");
    await loadProducts();
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete Product";
  }
});

closeDeleteModalBtn.addEventListener("click", closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", (event) => {
  if (event.target === deleteModal) closeDeleteModal();
});

// Table Row Action Delegation
productTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const product =
    displayedProducts.find((item) => item.id === id) ||
    allProducts.find((item) => item.id === id);

  if (!product) {
    showToast(`Product #${id} could not be found.`, "error");
    return;
  }

  if (button.dataset.action === "edit") {
    openEditModal(product);
  } else if (button.dataset.action === "delete") {
    openDeleteModal(product);
  }
});

// Search, Filter & Refresh Controls
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderProducts();
});

categoryFilter.addEventListener("change", () => {
  applyCategoryFilter(categoryFilter.value);
});

resetFilterBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  categoryFilter.value = "";
  applyCategoryFilter("");
});

refreshBtn.addEventListener("click", loadProducts);
retryBtn.addEventListener("click", loadProducts);

// Mobile Navigation & Active Link Highlight
navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinkItems.forEach((link) => {
  link.addEventListener("click", () => {
    navLinkItems.forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    navLinks.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

// Close Modals on Escape
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!editModal.classList.contains("hidden")) closeEditModal();
    if (!deleteModal.classList.contains("hidden")) closeDeleteModal();
  }
});

// Initial Load
loadProducts();
