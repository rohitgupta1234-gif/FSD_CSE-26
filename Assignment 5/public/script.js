const API_BASE = "/students";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let allStudents = [];
let displayedStudents = [];
let activeMinAge = "";
let searchQuery = "";
let pendingDeleteStudent = null;

// DOM Elements
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const refreshBtn = document.getElementById("refreshBtn");
const retryBtn = document.getElementById("retryBtn");

const statTotalStudents = document.getElementById("statTotalStudents");
const statAge20Plus = document.getElementById("statAge20Plus");
const statDistinctCourses = document.getElementById("statDistinctCourses");
const statLatestEnrollment = document.getElementById("statLatestEnrollment");
const recordCountBadge = document.getElementById("recordCountBadge");

const searchInput = document.getElementById("searchInput");
const minAgeForm = document.getElementById("minAgeForm");
const minAgeInput = document.getElementById("minAgeInput");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const activeFilterNotice = document.getElementById("activeFilterNotice");

const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const errorStateMessage = document.getElementById("errorStateMessage");
const tableWrapper = document.getElementById("tableWrapper");
const studentTableBody = document.getElementById("studentTableBody");
const emptyState = document.getElementById("emptyState");
const emptyStateMessage = document.getElementById("emptyStateMessage");

const addStudentForm = document.getElementById("addStudentForm");
const addNameInput = document.getElementById("addName");
const addEmailInput = document.getElementById("addEmail");
const addAgeInput = document.getElementById("addAge");
const addCourseInput = document.getElementById("addCourse");
const addEnrollmentDateInput = document.getElementById("addEnrollmentDate");
const addSubmitBtn = document.getElementById("addSubmitBtn");

const viewModal = document.getElementById("viewModal");
const viewModalBody = document.getElementById("viewModalBody");
const closeViewModalBtn = document.getElementById("closeViewModalBtn");
const dismissViewBtn = document.getElementById("dismissViewBtn");

const editModal = document.getElementById("editModal");
const editStudentForm = document.getElementById("editStudentForm");
const editIdInput = document.getElementById("editId");
const editNameInput = document.getElementById("editName");
const editEmailInput = document.getElementById("editEmail");
const editAgeInput = document.getElementById("editAge");
const editCourseInput = document.getElementById("editCourse");
const editEnrollmentDateInput = document.getElementById("editEnrollmentDate");
const saveEditBtn = document.getElementById("saveEditBtn");
const closeEditModalBtn = document.getElementById("closeEditModalBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

const deleteModal = document.getElementById("deleteModal");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
const closeDeleteModalBtn = document.getElementById("closeDeleteModalBtn");
const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");

const toastContainer = document.getElementById("toastContainer");

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = String(value);
  return div.innerHTML;
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDateInputValue(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const text = document.createElement("span");
  text.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Dismiss");
  closeBtn.innerHTML = "&times;";
  closeBtn.addEventListener("click", () => toast.remove());

  toast.append(text, closeBtn);
  toastContainer.appendChild(toast);

  window.setTimeout(() => {
    if (toast.isConnected) toast.remove();
  }, 4200);
}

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

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      (payload && payload.message) || `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return payload;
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

function updateStats(students) {
  statTotalStudents.textContent = String(students.length);
  statAge20Plus.textContent = String(students.filter((s) => s.age >= 20).length);

  const courses = new Set(students.map((s) => s.course.trim().toLowerCase()));
  statDistinctCourses.textContent = String(courses.size);

  if (students.length === 0) {
    statLatestEnrollment.textContent = "—";
    return;
  }

  const latestTime = Math.max(
    ...students
      .map((s) => new Date(s.enrollmentDate).getTime())
      .filter((t) => !Number.isNaN(t))
  );
  statLatestEnrollment.textContent = Number.isFinite(latestTime)
    ? formatDate(latestTime)
    : "—";
}

function renderTable() {
  const query = searchQuery.trim().toLowerCase();
  const filtered = query
    ? displayedStudents.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          s.email.toLowerCase().includes(query)
      )
    : displayedStudents;

  recordCountBadge.textContent = `${filtered.length} ${
    filtered.length === 1 ? "student" : "students"
  }`;

  if (filtered.length === 0) {
    tableWrapper.classList.add("hidden");
    emptyState.classList.remove("hidden");
    studentTableBody.innerHTML = "";
    emptyStateMessage.textContent =
      query || activeMinAge
        ? "No students match your current search or age filter."
        : "Add a student using the registration form below.";
    return;
  }

  emptyState.classList.add("hidden");
  tableWrapper.classList.remove("hidden");

  studentTableBody.innerHTML = filtered
    .map(
      (student) => `
      <tr>
        <td class="student-name">${escapeHtml(student.name)}</td>
        <td class="student-email">${escapeHtml(student.email)}</td>
        <td class="text-center">${student.age}</td>
        <td><span class="course-badge">${escapeHtml(student.course)}</span></td>
        <td>${escapeHtml(formatDate(student.enrollmentDate))}</td>
        <td class="text-center">
          <div class="action-buttons">
            <button type="button" class="btn btn-sm btn-view" data-action="view" data-id="${escapeHtml(student._id)}">View</button>
            <button type="button" class="btn btn-sm btn-edit" data-action="edit" data-id="${escapeHtml(student._id)}">Edit</button>
            <button type="button" class="btn btn-sm btn-delete-outline" data-action="delete" data-id="${escapeHtml(student._id)}">Delete</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");
}

function updateFilterNotice() {
  if (!activeMinAge) {
    activeFilterNotice.classList.add("hidden");
    activeFilterNotice.textContent = "";
    return;
  }
  activeFilterNotice.classList.remove("hidden");
  activeFilterNotice.textContent = `Filtered by minimum age ${activeMinAge} via GET /students?minAge=${activeMinAge}`;
}

async function loadStudents() {
  setLoading(true);
  try {
    const allRes = await apiRequest(API_BASE);
    allStudents = allRes.data || [];
    updateStats(allStudents);

    if (activeMinAge !== "") {
      const filteredRes = await apiRequest(
        `${API_BASE}?minAge=${encodeURIComponent(activeMinAge)}`
      );
      displayedStudents = filteredRes.data || [];
    } else {
      displayedStudents = [...allStudents];
    }

    updateFilterNotice();
    setLoading(false);
    renderTable();
  } catch (err) {
    setLoading(false);
    showErrorState(err.message || "Could not load student records from the server.");
    showToast(err.message || "Failed to load students.", "error");
  }
}

// Validation Helpers
function clearFormErrors(prefix) {
  ["Name", "Email", "Age", "Course"].forEach((field) => {
    document.getElementById(`${prefix}${field}Error`).textContent = "";
    document.getElementById(`${prefix}${field}`).classList.remove("is-invalid");
  });
}

function setFieldError(prefix, field, message) {
  document.getElementById(`${prefix}${field}Error`).textContent = message;
  document.getElementById(`${prefix}${field}`).classList.add("is-invalid");
}

function validateStudentForm(prefix, inputs) {
  clearFormErrors(prefix);
  let valid = true;

  const name = inputs.name.value.trim();
  const email = inputs.email.value.trim().toLowerCase();
  const rawAge = inputs.age.value.trim();
  const course = inputs.course.value.trim();
  const enrollmentDate = inputs.enrollmentDate.value.trim();

  if (name.length < 2) {
    setFieldError(prefix, "Name", "Name must be at least 2 characters.");
    valid = false;
  }

  if (!EMAIL_REGEX.test(email)) {
    setFieldError(prefix, "Email", "Enter a valid email address.");
    valid = false;
  }

  const age = Number(rawAge);
  if (rawAge === "" || !Number.isInteger(age) || age < 18) {
    setFieldError(prefix, "Age", "Age must be a whole number of at least 18.");
    valid = false;
  }

  if (course.length < 2) {
    setFieldError(prefix, "Course", "Course must be at least 2 characters.");
    valid = false;
  }

  if (!valid) return null;

  const payload = { name, email, age, course };
  if (enrollmentDate) {
    payload.enrollmentDate = enrollmentDate;
  }
  return payload;
}

// Create Student
addStudentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = validateStudentForm("add", {
    name: addNameInput,
    email: addEmailInput,
    age: addAgeInput,
    course: addCourseInput,
    enrollmentDate: addEnrollmentDateInput,
  });
  if (!payload) return;

  addSubmitBtn.disabled = true;
  addSubmitBtn.textContent = "Adding...";

  try {
    const res = await apiRequest(API_BASE, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    addStudentForm.reset();
    clearFormErrors("add");
    showToast(res.message || "Student added successfully.");
    await loadStudents();
  } catch (err) {
    showToast(err.message || "Could not add student.", "error");
  } finally {
    addSubmitBtn.disabled = false;
    addSubmitBtn.textContent = "Add Student";
  }
});

addStudentForm.addEventListener("reset", () => clearFormErrors("add"));

// View Student Details (uses GET /students/:id)
async function openViewModal(id) {
  try {
    const res = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`);
    const s = res.data;
    viewModalBody.innerHTML = `
      <div class="detail-list">
        <div class="detail-row"><span class="detail-key">MongoDB ID</span><code>${escapeHtml(s._id)}</code></div>
        <div class="detail-row"><span class="detail-key">Name</span><span>${escapeHtml(s.name)}</span></div>
        <div class="detail-row"><span class="detail-key">Email</span><span>${escapeHtml(s.email)}</span></div>
        <div class="detail-row"><span class="detail-key">Age</span><span>${s.age}</span></div>
        <div class="detail-row"><span class="detail-key">Course</span><span>${escapeHtml(s.course)}</span></div>
        <div class="detail-row"><span class="detail-key">Enrollment Date</span><span>${escapeHtml(formatDate(s.enrollmentDate))}</span></div>
      </div>
    `;
    viewModal.classList.remove("hidden");
  } catch (err) {
    showToast(err.message || "Failed to load student details.", "error");
  }
}

function closeViewModal() {
  viewModal.classList.add("hidden");
}

// Edit Student Modal
function openEditModal(student) {
  clearFormErrors("edit");
  editIdInput.value = student._id;
  editNameInput.value = student.name;
  editEmailInput.value = student.email;
  editAgeInput.value = String(student.age);
  editCourseInput.value = student.course;
  editEnrollmentDateInput.value = toDateInputValue(student.enrollmentDate);
  editModal.classList.remove("hidden");
  editNameInput.focus();
}

function closeEditModal() {
  editModal.classList.add("hidden");
  clearFormErrors("edit");
}

editStudentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const id = editIdInput.value;
  const payload = validateStudentForm("edit", {
    name: editNameInput,
    email: editEmailInput,
    age: editAgeInput,
    course: editCourseInput,
    enrollmentDate: editEnrollmentDateInput,
  });
  if (!payload) return;

  saveEditBtn.disabled = true;
  saveEditBtn.textContent = "Saving...";

  try {
    const res = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    closeEditModal();
    showToast(res.message || "Student updated successfully.");
    await loadStudents();
  } catch (err) {
    showToast(err.message || "Could not update student.", "error");
  } finally {
    saveEditBtn.disabled = false;
    saveEditBtn.textContent = "Save Changes";
  }
});

// Delete Student Modal
function openDeleteModal(student) {
  pendingDeleteStudent = student;
  deleteModalMessage.textContent = `Are you sure you want to delete "${student.name}" (${student.email})?`;
  deleteModal.classList.remove("hidden");
  confirmDeleteBtn.focus();
}

function closeDeleteModal() {
  pendingDeleteStudent = null;
  deleteModal.classList.add("hidden");
}

confirmDeleteBtn.addEventListener("click", async () => {
  if (!pendingDeleteStudent) return;
  const id = pendingDeleteStudent._id;

  confirmDeleteBtn.disabled = true;
  confirmDeleteBtn.textContent = "Deleting...";

  try {
    const res = await apiRequest(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    closeDeleteModal();
    showToast(res.message || "Student deleted successfully.");
    await loadStudents();
  } catch (err) {
    closeDeleteModal();
    showToast(err.message || "Could not delete student.", "error");
    await loadStudents();
  } finally {
    confirmDeleteBtn.disabled = false;
    confirmDeleteBtn.textContent = "Delete Student";
  }
});

// Table Row Action Delegation
studentTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const student =
    displayedStudents.find((s) => s._id === id) ||
    allStudents.find((s) => s._id === id);

  if (button.dataset.action === "view") {
    openViewModal(id);
  } else if (button.dataset.action === "edit" && student) {
    openEditModal(student);
  } else if (button.dataset.action === "delete" && student) {
    openDeleteModal(student);
  }
});

// Search & Backend minAge Filter
searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderTable();
});

minAgeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const raw = minAgeInput.value.trim();
  if (raw !== "" && (!/^\d+(\.\d+)?$/.test(raw) || Number(raw) < 0)) {
    showToast("Minimum age must be a valid non-negative number.", "error");
    return;
  }
  activeMinAge = raw;
  loadStudents();
});

clearFiltersBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchQuery = "";
  minAgeInput.value = "";
  activeMinAge = "";
  loadStudents();
});

refreshBtn.addEventListener("click", loadStudents);
retryBtn.addEventListener("click", loadStudents);

// Modal Close Listeners
closeViewModalBtn.addEventListener("click", closeViewModal);
dismissViewBtn.addEventListener("click", closeViewModal);
viewModal.addEventListener("click", (e) => {
  if (e.target === viewModal) closeViewModal();
});

closeEditModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeEditModal();
});

closeDeleteModalBtn.addEventListener("click", closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);
deleteModal.addEventListener("click", (e) => {
  if (e.target === deleteModal) closeDeleteModal();
});

navToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeViewModal();
    closeEditModal();
    closeDeleteModal();
  }
});

// Initial Load
loadStudents();
