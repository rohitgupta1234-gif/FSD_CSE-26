const productModel = require("../models/productModel");

function parseProductId(rawId) {
  if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return null;
  }
  return id;
}

function validateProductPayload(body) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      errors: ["Request body must be a valid JSON object."],
      data: null,
    };
  }

  const { name, category, price, quantity } = body;

  if (typeof name !== "string" || name.trim().length === 0) {
    errors.push("Product name is required and must be a non-empty string.");
  }

  if (typeof category !== "string" || category.trim().length === 0) {
    errors.push("Product category is required and must be a non-empty string.");
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    errors.push("Product price is required and must be a finite non-negative number.");
  }

  if (
    typeof quantity !== "number" ||
    !Number.isFinite(quantity) ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    errors.push("Product quantity is required and must be a finite non-negative integer.");
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: {
      name: name.trim(),
      category: category.trim(),
      price,
      quantity,
    },
  };
}

function getAllProducts(req, res) {
  const products = productModel.getAllProducts();
  res.status(200).json(products);
}

function getProductById(req, res) {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: `Invalid product ID "${req.params.id}". ID must be a positive integer.`,
    });
  }

  const product = productModel.getProductById(id);
  if (!product) {
    return res.status(404).json({
      error: `Product with ID ${id} not found.`,
    });
  }

  return res.status(200).json(product);
}

function createProduct(req, res) {
  const { errors, data } = validateProductPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const createdProduct = productModel.createProduct(data);
  return res.status(201).json(createdProduct);
}

function updateProduct(req, res) {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: `Invalid product ID "${req.params.id}". ID must be a positive integer.`,
    });
  }

  const { errors, data } = validateProductPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      error: "Validation failed.",
      details: errors,
    });
  }

  const updatedProduct = productModel.updateProduct(id, data);
  if (!updatedProduct) {
    return res.status(404).json({
      error: `Product with ID ${id} not found.`,
    });
  }

  return res.status(200).json(updatedProduct);
}

function deleteProduct(req, res) {
  const id = parseProductId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      error: `Invalid product ID "${req.params.id}". ID must be a positive integer.`,
    });
  }

  const deletedProduct = productModel.deleteProduct(id);
  if (!deletedProduct) {
    return res.status(404).json({
      error: `Product with ID ${id} not found.`,
    });
  }

  return res.status(200).json({
    message: `Product "${deletedProduct.name}" (ID: ${deletedProduct.id}) deleted successfully.`,
    product: deletedProduct,
  });
}

function getProductsByCategory(req, res) {
  let category;
  try {
    category = decodeURIComponent(req.params.category).trim();
  } catch {
    return res.status(400).json({
      error: "Invalid URL-encoded category name.",
    });
  }

  if (!category) {
    return res.status(400).json({
      error: "Category name must not be empty.",
    });
  }

  const matchingProducts = productModel.getProductsByCategory(category);
  if (matchingProducts.length === 0) {
    return res.status(404).json({
      error: `No products found in category "${category}".`,
    });
  }

  return res.status(200).json(matchingProducts);
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
};
