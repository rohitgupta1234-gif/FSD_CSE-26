const http = require("http");
const fs = require("fs");
const path = require("path");

const SERVER_NAME = "Assignment-3-Node-HTTP";
const DEFAULT_PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

// Explicit allowlist of static files to prevent path traversal attacks
const STATIC_ASSETS = {
  "/dashboard": {
    file: "index.html",
    contentType: "text/html; charset=utf-8",
  },
  "/style.css": {
    file: "style.css",
    contentType: "text/css; charset=utf-8",
  },
  "/script.js": {
    file: "script.js",
    contentType: "application/javascript; charset=utf-8",
  },
};

function setCustomHeaders(res, contentType, cacheControl) {
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", cacheControl);
  res.setHeader("X-Server-Name", SERVER_NAME);
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function sendAboutPage(res) {
  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>About — Node.js HTTP Server</title>
    <style>
      body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
        background: #0b1220;
        color: #e2e8f0;
        display: grid;
        place-items: center;
        min-height: 100vh;
        padding: 1.5rem;
      }
      .card {
        max-width: 620px;
        width: 100%;
        background: #111a2e;
        border: 1px solid #24324d;
        border-radius: 14px;
        padding: 2rem;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.35);
      }
      h1 {
        margin: 0 0 0.75rem;
        color: #38bdf8;
        font-size: 1.65rem;
      }
      p {
        color: #cbd5e1;
        line-height: 1.6;
        margin: 0 0 1rem;
      }
      ul {
        margin: 0 0 1.25rem;
        padding-left: 1.25rem;
        color: #cbd5e1;
        line-height: 1.7;
      }
      code {
        background: #1e293b;
        color: #7dd3fc;
        padding: 0.15rem 0.4rem;
        border-radius: 5px;
      }
      .actions {
        display: flex;
        gap: 0.75rem;
        flex-wrap: wrap;
        margin-top: 1.25rem;
      }
      a {
        text-decoration: none;
        padding: 0.55rem 1rem;
        border-radius: 8px;
        font-weight: 600;
        font-size: 0.9rem;
        background: #38bdf8;
        color: #082f49;
      }
      a.secondary {
        background: #1e293b;
        color: #e2e8f0;
        border: 1px solid #334155;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>About This Node.js HTTP Server</h1>
      <p>
        This page is served directly by Node.js's built-in <code>http.createServer()</code>
        module without Express.js or any third-party routing framework.
      </p>
      <ul>
        <li><code>GET /</code> — Plain text greeting (<code>200 OK</code>)</li>
        <li><code>GET /about</code> — HTML page with custom headers (<code>200 OK</code>)</li>
        <li><code>GET /info</code> — Server and request metadata in JSON (<code>200 OK</code>)</li>
        <li><code>ANY /*</code> — Fallback error message (<code>404 Not Found</code>)</li>
      </ul>
      <p>
        Custom headers sent with this response include <code>X-Server-Name: ${SERVER_NAME}</code>,
        <code>Cache-Control: no-cache</code>, and <code>X-Content-Type-Options: nosniff</code>.
      </p>
      <div class="actions">
        <a href="/dashboard">Open Interactive Dashboard</a>
        <a href="/info" class="secondary">View /info JSON</a>
        <a href="/" class="secondary">View / Plain Text</a>
      </div>
    </main>
  </body>
</html>`;

  setCustomHeaders(res, "text/html; charset=utf-8", "no-cache");
  res.writeHead(200);
  res.end(html);
}

function sendStaticAsset(res, assetConfig) {
  const filePath = path.join(PUBLIC_DIR, assetConfig.file);

  fs.readFile(filePath, (err, content) => {
    if (err) {
      setCustomHeaders(res, "text/plain; charset=utf-8", "no-store");
      res.writeHead(404);
      res.end("404 Not Found: The requested static asset could not be loaded.\n");
      return;
    }

    setCustomHeaders(res, assetConfig.contentType, "no-cache");
    res.writeHead(200);
    res.end(content);
  });
}

function sendNotFound(res, method, pathname) {
  setCustomHeaders(res, "text/plain; charset=utf-8", "no-store");
  res.writeHead(404);
  res.end(
    `404 Not Found: The requested resource (${method} ${pathname}) does not exist.\n`
  );
}

function createServer(port = DEFAULT_PORT) {
  const server = http.createServer((req, res) => {
    const method = req.method || "GET";
    const rawUrl = req.url || "/";
    const hostHeader = req.headers.host || `localhost:${port}`;

    let parsedUrl;
    try {
      parsedUrl = new URL(rawUrl, `http://${hostHeader}`);
    } catch {
      setCustomHeaders(res, "text/plain; charset=utf-8", "no-store");
      res.writeHead(400);
      res.end("400 Bad Request: Malformed request URL.\n");
      return;
    }

    const pathname = parsedUrl.pathname;

    // Route 1: GET / -> Plain text greeting (HTTP 200)
    if (method === "GET" && pathname === "/") {
      setCustomHeaders(res, "text/plain; charset=utf-8", "no-cache");
      res.writeHead(200);
      res.end("Welcome to my Node.js HTTP Server!\n");
      return;
    }

    // Route 2: GET /about -> HTML page with custom headers (HTTP 200)
    if (method === "GET" && pathname === "/about") {
      sendAboutPage(res);
      return;
    }

    // Route 3: GET /info -> Server & request metadata in JSON (HTTP 200)
    if (method === "GET" && pathname === "/info") {
      const address = server.address();
      const activePort =
        address && typeof address === "object" ? address.port : port;

      const metadata = {
        serverName: SERVER_NAME,
        nodeVersion: process.version,
        method,
        url: rawUrl,
        pathname,
        httpVersion: req.httpVersion,
        host: hostHeader,
        port: activePort,
        timestamp: new Date().toISOString(),
      };

      setCustomHeaders(res, "application/json; charset=utf-8", "no-store");
      res.writeHead(200);
      res.end(JSON.stringify(metadata, null, 2));
      return;
    }

    // Optional demonstration route for HTTP 201 Created status code
    if (method === "POST" && pathname === "/demo/201") {
      const demoResponse = {
        status: 201,
        message: "Sample resource created to demonstrate HTTP 201 Created.",
        serverName: SERVER_NAME,
        method,
        pathname,
        timestamp: new Date().toISOString(),
      };

      setCustomHeaders(res, "application/json; charset=utf-8", "no-store");
      res.writeHead(201);
      res.end(JSON.stringify(demoResponse, null, 2));
      return;
    }

    // Supplementary dashboard & explicitly allowlisted static assets
    if (method === "GET" && Object.prototype.hasOwnProperty.call(STATIC_ASSETS, pathname)) {
      sendStaticAsset(res, STATIC_ASSETS[pathname]);
      return;
    }

    // Route 4: Fallback for unknown paths and unsupported methods (HTTP 404)
    sendNotFound(res, method, pathname);
  });

  return server;
}

if (require.main === module) {
  const server = createServer(DEFAULT_PORT);
  server.listen(DEFAULT_PORT, () => {
    console.log(`Server running at http://localhost:${DEFAULT_PORT}`);
    console.log(`Interactive dashboard available at http://localhost:${DEFAULT_PORT}/dashboard`);
  });
}

module.exports = {
  createServer,
  DEFAULT_PORT,
  SERVER_NAME,
};
