const HEADER_DESCRIPTIONS = {
  "content-type": "Indicates the media type and character encoding of the response body.",
  "cache-control": "Defines caching instructions for browsers and intermediate proxies.",
  "x-server-name": "Custom header identifying the Node.js HTTP server.",
  "x-content-type-options": "Prevents browsers from MIME-sniffing a response away from Content-Type.",
  date: "Timestamp when the HTTP response message was originated.",
  connection: "Controls whether the network connection stays open after the transaction.",
  "transfer-encoding": "Encoding used to safely transfer the response body.",
  "content-length": "Size of the response body in bytes.",
};

// DOM Elements
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const navLinkItems = document.querySelectorAll(".nav-link");

const statusDot = document.getElementById("statusDot");
const serverStatusText = document.getElementById("serverStatusText");
const serverStatusMeta = document.getElementById("serverStatusMeta");
const statServerName = document.getElementById("statServerName");
const statServerPort = document.getElementById("statServerPort");
const statNodeVersion = document.getElementById("statNodeVersion");
const checkStatusBtn = document.getElementById("checkStatusBtn");

const routeButtons = document.querySelectorAll("button[data-path]");
const customRequestForm = document.getElementById("customRequestForm");
const customMethodSelect = document.getElementById("customMethod");
const customPathInput = document.getElementById("customPath");
const sendCustomBtn = document.getElementById("sendCustomBtn");

const respMethodPath = document.getElementById("respMethodPath");
const respStatus = document.getElementById("respStatus");
const respTime = document.getElementById("respTime");
const respContentType = document.getElementById("respContentType");
const respErrorBanner = document.getElementById("respErrorBanner");
const respBody = document.getElementById("respBody");
const headersTableBody = document.getElementById("headersTableBody");

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatResponseBody(rawText, contentType) {
  if (contentType && contentType.includes("application/json")) {
    try {
      const parsed = JSON.parse(rawText);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return rawText;
    }
  }
  return rawText;
}

function renderHeadersTable(headers) {
  const entries = Array.from(headers.entries());

  if (entries.length === 0) {
    headersTableBody.innerHTML =
      '<tr><td colspan="3" class="empty-headers">No response headers were exposed.</td></tr>';
    return;
  }

  headersTableBody.innerHTML = entries
    .map(([name, value]) => {
      const purpose =
        HEADER_DESCRIPTIONS[name.toLowerCase()] || "Returned by the HTTP server.";
      return `
        <tr>
          <td class="header-name">${escapeHtml(name)}</td>
          <td class="header-value">${escapeHtml(value)}</td>
          <td>${escapeHtml(purpose)}</td>
        </tr>
      `;
    })
    .join("");
}

function updateOverviewFromInfo(metadata, durationMs) {
  statusDot.className = "status-dot dot-online";
  serverStatusText.textContent = "Online";
  serverStatusMeta.textContent = `Verified via GET /info (${durationMs} ms)`;
  statServerName.textContent = metadata.serverName || "—";
  statServerPort.textContent = metadata.port !== undefined ? String(metadata.port) : "—";
  statNodeVersion.textContent = `Node.js version: ${metadata.nodeVersion || "—"}`;
}

function updateOverviewOffline(message) {
  statusDot.className = "status-dot dot-offline";
  serverStatusText.textContent = "Unreachable";
  serverStatusMeta.textContent = message;
}

async function sendRequest(method, rawPath, updateOverview = false) {
  const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  respMethodPath.textContent = `${method} ${path}`;
  respStatus.textContent = "...";
  respStatus.className = "status-badge status-idle";
  respTime.textContent = "... ms";
  respContentType.textContent = "—";
  respErrorBanner.classList.add("hidden");
  respBody.textContent = "Sending request...";

  const startedAt = performance.now();

  try {
    const response = await fetch(path, {
      method,
      cache: "no-store",
    });

    const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
    const contentType = response.headers.get("content-type") || "unknown";
    const rawText = await response.text();
    const formatted = formatResponseBody(rawText, contentType);

    respStatus.textContent = `${response.status} ${response.statusText || ""}`.trim();
    respStatus.className =
      response.status >= 200 && response.status < 300
        ? "status-badge status-ok"
        : "status-badge status-err";
    respTime.textContent = `${elapsedMs} ms`;
    respContentType.textContent = contentType;
    // Always assign via textContent so HTML responses are safely escaped
    respBody.textContent = formatted || "(empty response body)";

    renderHeadersTable(response.headers);

    if (updateOverview || (method === "GET" && path.split("?")[0] === "/info")) {
      if (response.ok && contentType.includes("application/json")) {
        try {
          const data = JSON.parse(rawText);
          updateOverviewFromInfo(data, elapsedMs);
        } catch {
          updateOverviewOffline("Invalid JSON returned by /info");
        }
      }
    }
  } catch (err) {
    const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
    respStatus.textContent = "Network Error";
    respStatus.className = "status-badge status-err";
    respTime.textContent = `${elapsedMs} ms`;
    respErrorBanner.textContent =
      err.message || "Failed to reach the Node.js HTTP server.";
    respErrorBanner.classList.remove("hidden");
    respBody.textContent = "Request could not be completed.";
    headersTableBody.innerHTML =
      '<tr><td colspan="3" class="empty-headers">No headers received due to a network error.</td></tr>';

    if (updateOverview) {
      updateOverviewOffline("Could not connect to server");
    }
  }
}

// Route Button Handlers
routeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const method = button.dataset.method || "GET";
    const path = button.dataset.path || "/";
    customMethodSelect.value = method;
    customPathInput.value = path;
    sendRequest(method, path);
    document.getElementById("viewer").scrollIntoView({ behavior: "smooth" });
  });
});

// Custom Request Form
customRequestForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const method = customMethodSelect.value;
  const path = customPathInput.value.trim() || "/";
  sendCustomBtn.disabled = true;
  try {
    await sendRequest(method, path);
  } finally {
    sendCustomBtn.disabled = false;
  }
});

// Ping /info Button
checkStatusBtn.addEventListener("click", () => {
  sendRequest("GET", "/info", true);
});

// Mobile Nav Toggle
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

// Initial live probe to verify server availability and populate metadata
sendRequest("GET", "/info", true);
