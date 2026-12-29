const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createServer, SERVER_NAME } = require("../server");

let server;
let port;

function request(method, path) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method,
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body,
          });
        });
      }
    );

    req.on("error", reject);
    req.end();
  });
}

describe("Assignment 3 — Node.js Built-in HTTP Server", () => {
  before(
    () =>
      new Promise((resolve) => {
        server = createServer(0);
        server.listen(0, "127.0.0.1", () => {
          port = server.address().port;
          resolve();
        });
      })
  );

  after(
    () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      })
  );

  it("GET / returns plain text greeting with HTTP 200 and custom headers", async () => {
    const res = await request("GET", "/");

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-type"], "text/plain; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-cache");
    assert.equal(res.headers["x-server-name"], SERVER_NAME);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.match(res.body, /Welcome to my Node\.js HTTP Server!/);
  });

  it("GET /about returns valid HTML with HTTP 200 and custom headers", async () => {
    const res = await request("GET", "/about");

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-cache");
    assert.equal(res.headers["x-server-name"], SERVER_NAME);
    assert.match(res.body, /<!DOCTYPE html>/i);
    assert.match(res.body, /About This Node\.js HTTP Server/);
  });

  it("GET /info returns valid JSON server and request metadata", async () => {
    const res = await request("GET", "/info?source=test");

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-type"], "application/json; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-store");
    assert.equal(res.headers["x-server-name"], SERVER_NAME);

    const data = JSON.parse(res.body);
    assert.equal(data.serverName, SERVER_NAME);
    assert.equal(data.nodeVersion, process.version);
    assert.equal(data.method, "GET");
    assert.equal(data.url, "/info?source=test");
    assert.equal(data.pathname, "/info");
    assert.equal(data.port, port);
    assert.ok(data.httpVersion);
    assert.ok(data.host);
    assert.ok(!Number.isNaN(Date.parse(data.timestamp)));
  });

  it("handles query strings on / and /about without breaking route matching", async () => {
    const rootRes = await request("GET", "/?check=1");
    assert.equal(rootRes.statusCode, 200);
    assert.match(rootRes.body, /Welcome to my Node\.js HTTP Server!/);

    const aboutRes = await request("GET", "/about?tab=info");
    assert.equal(aboutRes.statusCode, 200);
    assert.match(aboutRes.headers["content-type"], /text\/html/);
  });

  it("returns HTTP 404 for unknown routes", async () => {
    const res = await request("GET", "/does-not-exist");

    assert.equal(res.statusCode, 404);
    assert.equal(res.headers["content-type"], "text/plain; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-store");
    assert.match(res.body, /404 Not Found/);
  });

  it("returns HTTP 404 for unsupported HTTP methods on required routes", async () => {
    const checks = [
      ["POST", "/"],
      ["DELETE", "/about"],
      ["PUT", "/info"],
    ];

    for (const [method, path] of checks) {
      const res = await request(method, path);
      assert.equal(res.statusCode, 404);
      assert.match(res.body, /404 Not Found/);
    }
  });

  it("serves optional POST /demo/201 with HTTP 201 Created JSON", async () => {
    const res = await request("POST", "/demo/201");

    assert.equal(res.statusCode, 201);
    assert.equal(res.headers["content-type"], "application/json; charset=utf-8");
    const data = JSON.parse(res.body);
    assert.equal(data.status, 201);
    assert.equal(data.method, "POST");
  });

  it("serves the interactive dashboard HTML, CSS, and JS assets", async () => {
    const htmlRes = await request("GET", "/dashboard");
    assert.equal(htmlRes.statusCode, 200);
    assert.equal(htmlRes.headers["content-type"], "text/html; charset=utf-8");
    assert.match(htmlRes.body, /Node\.js HTTP Server Lab/);

    const cssRes = await request("GET", "/style.css");
    assert.equal(cssRes.statusCode, 200);
    assert.equal(cssRes.headers["content-type"], "text/css; charset=utf-8");

    const jsRes = await request("GET", "/script.js");
    assert.equal(jsRes.statusCode, 200);
    assert.equal(
      jsRes.headers["content-type"],
      "application/javascript; charset=utf-8"
    );
  });

  it("blocks missing static assets and path traversal attempts with HTTP 404", async () => {
    const suspiciousPaths = [
      "/missing.css",
      "/package.json",
      "/../../package.json",
      "/../server.js",
    ];

    for (const suspiciousPath of suspiciousPaths) {
      const res = await request("GET", suspiciousPath);
      assert.equal(res.statusCode, 404);
    }
  });
});
