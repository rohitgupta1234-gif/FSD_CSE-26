const path = require("path");
const express = require("express");
const productRoutes = require("./routes/productRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies
app.use(express.json());

// Serve static frontend files from the public directory
app.use(express.static(path.join(__dirname, "public")));

// Mount Product Management REST API routes
app.use("/products", productRoutes);

// Handle unknown routes and unexpected/malformed JSON errors
app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Product Management REST API server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
