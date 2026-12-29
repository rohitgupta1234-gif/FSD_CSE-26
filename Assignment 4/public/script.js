const GRAPHQL_ENDPOINT = "/graphql";

const SEAT_CLASS_LABELS = {
  SLEEPER: "Sleeper",
  AC_3: "AC 3 Tier",
  AC_2: "AC 2 Tier",
};

let allTrains = [];
let allPassengers = [];
let allBookings = [];
let pendingCancelPnr = null;
let lastLookedUpPnr = "PNR1001";

// DOM Elements
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const navLinkItems = document.querySelectorAll(".nav-link");

const statTotalTrains = document.getElementById("statTotalTrains");
const statTotalPassengers = document.getElementById("statTotalPassengers");
const statConfirmedBookings = document.getElementById("statConfirmedBookings");
const statAvailableSeats = document.getElementById("statAvailableSeats");
const refreshAllBtn = document.getElementById("refreshAllBtn");

const searchForm = document.getElementById("searchForm");
const searchSource = document.getElementById("searchSource");
const searchDestination = document.getElementById("searchDestination");
const showAllTrainsBtn = document.getElementById("showAllTrainsBtn");
const searchResultsInfo = document.getElementById("searchResultsInfo");
const trainResultsGrid = document.getElementById("trainResultsGrid");

const bookForm = document.getElementById("bookForm");
const bookTrainSelect = document.getElementById("bookTrainSelect");
const bookPassengerSelect = document.getElementById("bookPassengerSelect");
const bookSeatClassSelect = document.getElementById("bookSeatClassSelect");
const bookSubmitBtn = document.getElementById("bookSubmitBtn");
const bookingConfirmation = document.getElementById("bookingConfirmation");

const pnrForm = document.getElementById("pnrForm");
const pnrInput = document.getElementById("pnrInput");
const pnrResult = document.getElementById("pnrResult");

const historyCountBadge = document.getElementById("historyCountBadge");
const bookingHistoryBody = document.getElementById("bookingHistoryBody");

const cancelModal = document.getElementById("cancelModal");
const cancelModalMessage = document.getElementById("cancelModalMessage");
const closeCancelModalBtn = document.getElementById("closeCancelModalBtn");
const dismissCancelBtn = document.getElementById("dismissCancelBtn");
const confirmCancelBtn = document.getElementById("confirmCancelBtn");

const toastContainer = document.getElementById("toastContainer");

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text);
  return div.innerHTML;
}

function formatSeatClass(value) {
  return SEAT_CLASS_LABELS[value] || value;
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

// GraphQL Request Helper (always inspects payload.errors even on HTTP 200)
async function graphqlRequest(query, variables = {}) {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`Invalid response from server (HTTP ${response.status}).`);
  }

  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors.map((e) => e.message).join(" "));
  }

  if (!response.ok) {
    throw new Error(`GraphQL request failed (HTTP ${response.status}).`);
  }

  return payload.data;
}

// Render Helpers
function updateStats() {
  const confirmedCount = allBookings.filter((b) => b.status === "CONFIRMED").length;
  const totalSeats = allTrains.reduce((sum, t) => sum + t.availableSeats, 0);

  statTotalTrains.textContent = String(allTrains.length);
  statTotalPassengers.textContent = String(allPassengers.length);
  statConfirmedBookings.textContent = String(confirmedCount);
  statAvailableSeats.textContent = String(totalSeats);
}

function populateBookingDropdowns() {
  const prevTrain = bookTrainSelect.value;
  bookTrainSelect.innerHTML = allTrains
    .map(
      (t) =>
        `<option value="${escapeHtml(t.id)}">${escapeHtml(t.trainNumber)} — ${escapeHtml(
          t.name
        )} (${escapeHtml(t.source)} → ${escapeHtml(t.destination)}) [${t.availableSeats} seats]</option>`
    )
    .join("");
  if (prevTrain && allTrains.some((t) => t.id === prevTrain)) {
    bookTrainSelect.value = prevTrain;
  }

  const prevPassenger = bookPassengerSelect.value;
  bookPassengerSelect.innerHTML = allPassengers
    .map(
      (p) =>
        `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)} (Age ${p.age})</option>`
    )
    .join("");
  if (prevPassenger && allPassengers.some((p) => p.id === prevPassenger)) {
    bookPassengerSelect.value = prevPassenger;
  }
}

function renderTrains(trains, subtitleText = "") {
  if (subtitleText) {
    searchResultsInfo.textContent = subtitleText;
    searchResultsInfo.classList.remove("hidden");
  } else {
    searchResultsInfo.classList.add("hidden");
  }

  if (trains.length === 0) {
    trainResultsGrid.innerHTML =
      '<div class="empty-box">No trains found for the selected route. Try another route or click "Show All".</div>';
    return;
  }

  trainResultsGrid.innerHTML = trains
    .map((train) => {
      const seatClass = train.availableSeats > 0 ? "seats-ok" : "seats-empty";
      const seatLabel =
        train.availableSeats > 0
          ? `${train.availableSeats} seats left`
          : "Waitlist / Full";

      return `
        <article class="train-card">
          <div class="train-card-top">
            <div>
              <div class="train-number">Train #${escapeHtml(train.trainNumber)}</div>
              <h3 class="train-name">${escapeHtml(train.name)}</h3>
            </div>
            <span class="seats-pill ${seatClass}">${seatLabel}</span>
          </div>
          <div class="train-route">
            <strong>${escapeHtml(train.source)}</strong> &rarr; <strong>${escapeHtml(train.destination)}</strong>
          </div>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-book-train="${escapeHtml(train.id)}"
            ${train.availableSeats <= 0 ? "disabled" : ""}
          >
            ${train.availableSeats > 0 ? "Book Ticket" : "No Seats Available"}
          </button>
        </article>
      `;
    })
    .join("");
}

function renderBookingHistory() {
  const count = allBookings.length;
  historyCountBadge.textContent = `${count} ${count === 1 ? "booking" : "bookings"}`;

  if (count === 0) {
    bookingHistoryBody.innerHTML =
      '<tr><td colspan="7" class="empty-cell">No bookings yet. Book a ticket above to get started.</td></tr>';
    return;
  }

  bookingHistoryBody.innerHTML = allBookings
    .map((b) => {
      const statusCls =
        b.status === "CONFIRMED" ? "status-confirmed" : "status-cancelled";
      const actionHtml =
        b.status === "CONFIRMED"
          ? `<button type="button" class="btn btn-sm btn-danger-outline" data-cancel-pnr="${escapeHtml(b.pnr)}">Cancel</button>`
          : `<span class="result-label">Cancelled</span>`;

      return `
        <tr>
          <td class="pnr-code">${escapeHtml(b.pnr)}</td>
          <td>${escapeHtml(b.passenger.name)} (Age ${b.passenger.age})</td>
          <td>${escapeHtml(b.train.trainNumber)} &middot; ${escapeHtml(b.train.name)}</td>
          <td>${escapeHtml(b.train.source)} &rarr; ${escapeHtml(b.train.destination)}</td>
          <td><span class="seat-badge">${escapeHtml(formatSeatClass(b.seatClass))}</span></td>
          <td><span class="status-pill ${statusCls}">${escapeHtml(b.status)}</span></td>
          <td class="text-center">${actionHtml}</td>
        </tr>
      `;
    })
    .join("");
}

function renderPnrCard(booking) {
  pnrResult.classList.remove("hidden", "result-error");
  pnrResult.classList.add(
    booking.status === "CONFIRMED" ? "result-success" : "result-card"
  );

  const statusCls =
    booking.status === "CONFIRMED" ? "status-confirmed" : "status-cancelled";

  pnrResult.innerHTML = `
    <div class="result-title">
      <span class="pnr-code">${escapeHtml(booking.pnr)}</span>
      <span class="status-pill ${statusCls}">${escapeHtml(booking.status)}</span>
    </div>
    <div class="result-grid">
      <div><span class="result-label">Train</span>${escapeHtml(booking.train.trainNumber)} &middot; ${escapeHtml(booking.train.name)}</div>
      <div><span class="result-label">Route</span>${escapeHtml(booking.train.source)} &rarr; ${escapeHtml(booking.train.destination)}</div>
      <div><span class="result-label">Passenger</span>${escapeHtml(booking.passenger.name)} (Age ${booking.passenger.age})</div>
      <div><span class="result-label">Seat Class</span>${escapeHtml(formatSeatClass(booking.seatClass))} (${escapeHtml(booking.seatClass)})</div>
      <div><span class="result-label">Train Seats Left</span>${booking.train.availableSeats}</div>
    </div>
    ${
      booking.status === "CONFIRMED"
        ? `<div class="result-actions"><button type="button" class="btn btn-sm btn-danger" data-cancel-pnr="${escapeHtml(booking.pnr)}">Cancel Ticket</button></div>`
        : ""
    }
  `;
}

// Data Loading
async function loadDashboardData() {
  const query = `
    query DashboardData {
      trains {
        id
        trainNumber
        name
        source
        destination
        availableSeats
      }
      passengers {
        id
        name
        age
      }
      allBookings {
        pnr
        seatClass
        status
        train {
          id
          trainNumber
          name
          source
          destination
          availableSeats
        }
        passenger {
          id
          name
          age
        }
      }
    }
  `;

  try {
    const data = await graphqlRequest(query);
    allTrains = data.trains;
    allPassengers = data.passengers;
    allBookings = data.allBookings;
    updateStats();
    populateBookingDropdowns();
    renderTrains(allTrains, `Showing all ${allTrains.length} trains from GraphQL.`);
    renderBookingHistory();
  } catch (err) {
    showToast(err.message || "Failed to load railway data.", "error");
  }
}

// Operations
async function runTrainSearch(source, destination) {
  const query = `
    query SearchTrains($source: String!, $destination: String!) {
      searchTrains(source: $source, destination: $destination) {
        id
        trainNumber
        name
        source
        destination
        availableSeats
      }
    }
  `;

  try {
    const data = await graphqlRequest(query, { source, destination });
    renderTrains(
      data.searchTrains,
      `Found ${data.searchTrains.length} train(s) from ${source} to ${destination}.`
    );
    showToast(`Search completed: ${data.searchTrains.length} train(s) found.`);
  } catch (err) {
    renderTrains([], `Search error: ${err.message}`);
    showToast(err.message, "error");
  }
}

async function lookupBooking(pnr) {
  const cleanPnr = pnr.trim();
  if (!cleanPnr) {
    showToast("Please enter a PNR number.", "error");
    return;
  }

  const query = `
    query FindBooking($pnr: ID!) {
      bookingByPNR(pnr: $pnr) {
        pnr
        seatClass
        status
        train {
          trainNumber
          name
          source
          destination
          availableSeats
        }
        passenger {
          id
          name
          age
        }
      }
    }
  `;

  try {
    const data = await graphqlRequest(query, { pnr: cleanPnr });
    if (!data.bookingByPNR) {
      pnrResult.className = "result-card result-error";
      pnrResult.textContent = `No booking found for PNR "${cleanPnr}".`;
      showToast("Booking not found for the provided PNR.", "error");
      return;
    }

    lastLookedUpPnr = data.bookingByPNR.pnr;
    renderPnrCard(data.bookingByPNR);
  } catch (err) {
    pnrResult.className = "result-card result-error";
    pnrResult.textContent = err.message;
    showToast(err.message, "error");
  }
}

// Event Listeners
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  runTrainSearch(searchSource.value.trim(), searchDestination.value.trim());
});

showAllTrainsBtn.addEventListener("click", () => {
  renderTrains(allTrains, `Showing all ${allTrains.length} trains.`);
});

trainResultsGrid.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-book-train]");
  if (!button) return;
  bookTrainSelect.value = button.dataset.bookTrain;
  document.getElementById("book").scrollIntoView({ behavior: "smooth" });
  bookSeatClassSelect.focus();
});

bookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const trainId = bookTrainSelect.value;
  const passengerId = bookPassengerSelect.value;
  const seatClass = bookSeatClassSelect.value;

  const mutation = `
    mutation BookTicket($input: BookingInput!) {
      bookTicket(input: $input) {
        pnr
        seatClass
        status
        train {
          trainNumber
          name
          source
          destination
          availableSeats
        }
        passenger {
          id
          name
          age
        }
      }
    }
  `;

  bookSubmitBtn.disabled = true;
  bookSubmitBtn.textContent = "Booking...";

  try {
    const data = await graphqlRequest(mutation, {
      input: { trainId, passengerId, seatClass },
    });
    const b = data.bookTicket;
    lastLookedUpPnr = b.pnr;
    pnrInput.value = b.pnr;

    bookingConfirmation.className = "result-card result-success";
    bookingConfirmation.innerHTML = `
      <div class="result-title">
        <span>Ticket Confirmed: <code>${escapeHtml(b.pnr)}</code></span>
        <span class="status-pill status-confirmed">${escapeHtml(b.status)}</span>
      </div>
      <div>${escapeHtml(b.passenger.name)} &middot; ${escapeHtml(b.train.name)} (${escapeHtml(formatSeatClass(b.seatClass))}) &middot; Seats left: <strong>${b.train.availableSeats}</strong></div>
    `;
    showToast(`Booking confirmed! PNR: ${b.pnr}`);
    await loadDashboardData();
    renderPnrCard(b);
  } catch (err) {
    bookingConfirmation.className = "result-card result-error";
    bookingConfirmation.textContent = err.message;
    showToast(err.message, "error");
  } finally {
    bookSubmitBtn.disabled = false;
    bookSubmitBtn.textContent = "Confirm & Book Ticket";
  }
});

pnrForm.addEventListener("submit", (event) => {
  event.preventDefault();
  lookupBooking(pnrInput.value);
});

// Cancellation Modal Delegation
function openCancelModal(pnr) {
  pendingCancelPnr = pnr;
  cancelModalMessage.textContent = `Are you sure you want to cancel booking ${pnr}?`;
  cancelModal.classList.remove("hidden");
  confirmCancelBtn.focus();
}

function closeCancelModal() {
  pendingCancelPnr = null;
  cancelModal.classList.add("hidden");
}

document.addEventListener("click", (event) => {
  const cancelBtn = event.target.closest("button[data-cancel-pnr]");
  if (cancelBtn) {
    openCancelModal(cancelBtn.dataset.cancelPnr);
  }
});

confirmCancelBtn.addEventListener("click", async () => {
  if (!pendingCancelPnr) return;
  const pnr = pendingCancelPnr;

  const mutation = `
    mutation CancelTicket($pnr: ID!) {
      cancelTicket(pnr: $pnr) {
        pnr
        seatClass
        status
        train {
          trainNumber
          name
          source
          destination
          availableSeats
        }
        passenger {
          id
          name
          age
        }
      }
    }
  `;

  confirmCancelBtn.disabled = true;
  confirmCancelBtn.textContent = "Cancelling...";

  try {
    const data = await graphqlRequest(mutation, { pnr });
    closeCancelModal();
    showToast(`Ticket ${data.cancelTicket.pnr} cancelled. Seat restored.`);
    await loadDashboardData();
    if (lastLookedUpPnr && lastLookedUpPnr.toUpperCase() === pnr.toUpperCase()) {
      renderPnrCard(data.cancelTicket);
    }
  } catch (err) {
    closeCancelModal();
    showToast(err.message, "error");
    await loadDashboardData();
  } finally {
    confirmCancelBtn.disabled = false;
    confirmCancelBtn.textContent = "Confirm Cancellation";
  }
});

closeCancelModalBtn.addEventListener("click", closeCancelModal);
dismissCancelBtn.addEventListener("click", closeCancelModal);
cancelModal.addEventListener("click", (event) => {
  if (event.target === cancelModal) closeCancelModal();
});

// Copy Example Queries
document.querySelectorAll(".copy-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const code = document.getElementById(btn.dataset.target)?.textContent || "";
    try {
      await navigator.clipboard.writeText(code);
      showToast("GraphQL query copied to clipboard.");
    } catch {
      showToast("Could not copy automatically. Select the text manually.", "error");
    }
  });
});

refreshAllBtn.addEventListener("click", async () => {
  await loadDashboardData();
  if (lastLookedUpPnr) lookupBooking(lastLookedUpPnr);
});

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

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !cancelModal.classList.contains("hidden")) {
    closeCancelModal();
  }
});

// Initial Load
loadDashboardData().then(() => {
  lookupBooking("PNR1001");
});
