const path = require("path");
const express = require("express");
const bookRoutes = require("./routes/bookRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies
app.use(express.json());

// Serve static frontend files from the public directory
app.use(express.static(path.join(__dirname, "public")));

// Optional health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Mount Library Management REST API routes
app.use("/books", bookRoutes);

// Handle unknown routes and unexpected/malformed JSON errors
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Library Management System running at http://localhost:${PORT}`);
  });
}

module.exports = app;
