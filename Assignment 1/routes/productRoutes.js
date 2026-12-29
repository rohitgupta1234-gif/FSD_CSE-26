const express = require("express");
const productController = require("../controllers/productController");

const router = express.Router();

// Route 1: GET /products - Display all products
router.get("/", productController.getAllProducts);

// Route 6: GET /products/category/:category - Filter products by category
// Registered before /:id so "category" is never mistaken for a product ID
router.get("/category/:category", productController.getProductsByCategory);

// Route 2: GET /products/:id - Display a particular product
router.get("/:id", productController.getProductById);

// Route 3: POST /products - Add a new product
router.post("/", productController.createProduct);

// Route 4: PUT /products/:id - Update an existing product
router.put("/:id", productController.updateProduct);

// Route 5: DELETE /products/:id - Delete a product
router.delete("/:id", productController.deleteProduct);

module.exports = router;
