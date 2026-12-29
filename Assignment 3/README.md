# Assignment 3 — Static File & Custom Header Server in Node.js

## Objective

Build a Node.js HTTP server using the built-in `http.createServer()` module (without Express.js) that serves **plain text**, **HTML**, and **JSON** responses with proper HTTP status codes and custom response headers.

## Assignment Requirements

- Built-in Node.js `http` module (`http.createServer()`).
- Configurable port number (defaults to `3000`).
- Appropriate HTTP status codes (`200`, `201`, `404`).
- Response headers (`Content-Type`, `Cache-Control`, plus custom `X-Server-Name` and `X-Content-Type-Options`).
- Proper response termination using `res.end()`.
- Startup log showing the server URL and port.

## Technology Stack

- **Backend:** Node.js built-in modules (`http`, `fs`, `path`, `URL`) — zero external dependencies.
- **Dashboard UI:** HTML5, CSS3, Vanilla JavaScript (`fetch` API).
- **Testing:** Node.js built-in test runner (`node:test` and `node:assert/strict`).

## Project Structure

```text
FSD_CSE-26/
└── Assignment 3/
    ├── package.json
    ├── .gitignore
    ├── README.md
    ├── server.js
    ├── public/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    └── tests/
        └── server.test.js
```

## Installation & Running

No external npm packages are required.

1. Move into the `Assignment 3` directory:

   ```bash
   cd "Assignment 3"
   ```

2. (Optional) Run `npm install` if you want to follow standard Node.js workflow — there are zero dependencies to install.

3. Start the server:

   ```bash
   npm start
   ```

   To use a custom port:

   ```bash
   PORT=4000 npm start
   ```

4. Run the automated tests:

   ```bash
   npm test
   ```

## Local URLs

- **Root (Plain Text):** `http://localhost:3000/`
- **About (HTML):** `http://localhost:3000/about`
- **Info (JSON):** `http://localhost:3000/info`
- **Interactive Dashboard:** `http://localhost:3000/dashboard`

> **Important Distinction:** The assignment requires `GET /` to return **plain text**. To preserve that exact behavior, the supplementary demonstration dashboard is served at `GET /dashboard`.

## Routes Documentation

| Method | Route | Response Type | Status | Description |
|---|---|---|---|---|
| `GET` | `/` | `text/plain; charset=utf-8` | `200 OK` | Returns the plain-text greeting |
| `GET` | `/about` | `text/html; charset=utf-8` | `200 OK` | Returns a styled HTML page describing the server |
| `GET` | `/info` | `application/json; charset=utf-8` | `200 OK` | Returns live server & request metadata as JSON |
| `ANY` | `/*` | `text/plain; charset=utf-8` | `404 Not Found` | Fallback for unknown paths and unsupported methods |
| `POST` | `/demo/201` | `application/json; charset=utf-8` | `201 Created` | Optional demo route illustrating HTTP `201` |
| `GET` | `/dashboard` | `text/html; charset=utf-8` | `200 OK` | Supplementary Node.js HTTP Server Lab UI |
| `GET` | `/style.css` | `text/css; charset=utf-8` | `200 OK` | Dashboard stylesheet (allowlisted static asset) |
| `GET` | `/script.js` | `application/javascript; charset=utf-8` | `200 OK` | Dashboard client script (allowlisted static asset) |

## Example Responses

### `GET /` (`200 OK`)

```text
Welcome to my Node.js HTTP Server!
```

### `GET /info` (`200 OK`)

```json
{
  "serverName": "Assignment-3-Node-HTTP",
  "nodeVersion": "v24.19.0",
  "method": "GET",
  "url": "/info",
  "pathname": "/info",
  "httpVersion": "1.1",
  "host": "localhost:3000",
  "port": 3000,
  "timestamp": "2026-12-29T05:30:00.000Z"
}
```

### `GET /does-not-exist` (`404 Not Found`)

```text
404 Not Found: The requested resource (GET /does-not-exist) does not exist.
```

## Response Headers Explained

- **`Content-Type`** — Tells the client whether the body is plain text, HTML, JSON, CSS, or JavaScript (with `charset=utf-8`).
- **`Cache-Control`** — Uses `no-cache` for static demonstration responses and `no-store` for dynamic JSON (`/info`), demo `201`, and `404` responses.
- **`X-Server-Name`** — Custom header set to `Assignment-3-Node-HTTP`.
- **`X-Content-Type-Options`** — Set to `nosniff` to prevent MIME-type sniffing.

## HTTP Status Codes

- **`200 OK`** — Successful `GET` requests to `/`, `/about`, `/info`, `/dashboard`, `/style.css`, and `/script.js`.
- **`201 Created`** — Demonstrated by the optional `POST /demo/201` endpoint.
- **`404 Not Found`** — Returned for unknown paths, unsupported HTTP methods, missing static assets, and blocked path-traversal attempts.
- **`400 Bad Request`** — Returned if a client sends a malformed request URL.

## Using the Interactive Dashboard

1. Open `http://localhost:3000/dashboard` in your browser.
2. The dashboard automatically pings `GET /info` to verify live server status and display metadata.
3. Click any route button (**Test GET /**, **Test GET /about**, **Test GET /info**, **Test 404 Fallback**, or **Demo 201 Created**) to trigger real `fetch()` requests.
4. Inspect the status badge, response time, content type, safely escaped response body, and actual response headers table.
5. Use the custom request bar to test other HTTP methods (e.g., `POST /`, `DELETE /about`) and verify `404` handling.

## Security Notes

- Only explicitly allowlisted static files (`/dashboard`, `/style.css`, `/script.js`) are read from `public/`, preventing path traversal and arbitrary file exposure.
- HTML responses are rendered via `textContent` in the Response Viewer so markup is safely escaped.

## GitHub Repository

- **Repository:** https://github.com/rohitgupta1234-gif/FSD_CSE-26
- **Assignment Folder:** https://github.com/rohitgupta1234-gif/FSD_CSE-26/tree/main/Assignment%203

## Troubleshooting

- **Port already in use (`EADDRINUSE`):** Stop any previous server on port `3000`, or run with `PORT=4000 npm start`.
- **Tests fail to run:** Ensure Node.js `>= 18.0.0` is installed (`node -v`).

## Future Improvements

- Add MIME-type auto-detection and compression (`zlib` gzip) for larger static sites.
- Add structured request logging to a rotating log file.
- Add HTTPS support using Node.js's built-in `https` module.
