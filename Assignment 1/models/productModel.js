const INITIAL_PRODUCTS = [
  {
    id: 1,
    name: "Laptop",
    category: "Electronics",
    price: 55000,
    quantity: 10,
  },
  {
    id: 2,
    name: "Mouse",
    category: "Accessories",
    price: 800,
    quantity: 25,
  },
  {
    id: 3,
    name: "Keyboard",
    category: "Accessories",
    price: 1500,
    quantity: 15,
  },
  {
    id: 4,
    name: "Notebook",
    category: "Stationery",
    price: 100,
    quantity: 50,
  },
];

let products = INITIAL_PRODUCTS.map((product) => ({ ...product }));
let nextId = INITIAL_PRODUCTS.length + 1;

function getAllProducts() {
  return products.map((product) => ({ ...product }));
}

function getProductById(id) {
  const product = products.find((item) => item.id === id);
  return product ? { ...product } : null;
}

function createProduct({ name, category, price, quantity }) {
  const newProduct = {
    id: nextId++,
    name,
    category,
    price,
    quantity,
  };
  products.push(newProduct);
  return { ...newProduct };
}

function updateProduct(id, { name, category, price, quantity }) {
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }

  const updatedProduct = {
    id,
    name,
    category,
    price,
    quantity,
  };
  products[index] = updatedProduct;
  return { ...updatedProduct };
}

function deleteProduct(id) {
  const index = products.findIndex((item) => item.id === id);
  if (index === -1) {
    return null;
  }

  const [removed] = products.splice(index, 1);
  return { ...removed };
}

function getProductsByCategory(category) {
  const normalizedTarget = category.trim().toLowerCase();
  return products
    .filter((item) => item.category.trim().toLowerCase() === normalizedTarget)
    .map((item) => ({ ...item }));
}

function resetProducts() {
  products = INITIAL_PRODUCTS.map((product) => ({ ...product }));
  nextId = INITIAL_PRODUCTS.length + 1;
}

function clearProducts() {
  products = [];
  nextId = 1;
}

module.exports = {
  INITIAL_PRODUCTS,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
  resetProducts,
  clearProducts,
};
