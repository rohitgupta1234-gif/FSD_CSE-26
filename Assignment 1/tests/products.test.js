const request = require("supertest");
const app = require("../server");
const productModel = require("../models/productModel");

beforeEach(() => {
  productModel.resetProducts();
});

describe("Product Management REST API", () => {
  describe("GET /products", () => {
    test("returns all initial sample products with HTTP 200", async () => {
      const response = await request(app).get("/products");

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(4);
      expect(response.body[0]).toEqual({
        id: 1,
        name: "Laptop",
        category: "Electronics",
        price: 55000,
        quantity: 10,
      });

      response.body.forEach((product) => {
        expect(product).toHaveProperty("id");
        expect(product).toHaveProperty("name");
        expect(product).toHaveProperty("category");
        expect(product).toHaveProperty("price");
        expect(product).toHaveProperty("quantity");
      });
    });

    test("returns an empty array when no products exist", async () => {
      productModel.clearProducts();

      const response = await request(app).get("/products");

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe("GET /products/:id", () => {
    test("returns the matching product for a valid ID", async () => {
      const response = await request(app).get("/products/1");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 1,
        name: "Laptop",
        category: "Electronics",
        price: 55000,
        quantity: 10,
      });
    });

    test("returns HTTP 404 when the product ID does not exist", async () => {
      const response = await request(app).get("/products/999");

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/999/);
    });

    test("returns HTTP 400 for a malformed product ID", async () => {
      const invalidIds = ["abc", "0", "-5", "1.5"];

      for (const invalidId of invalidIds) {
        const response = await request(app).get(`/products/${invalidId}`);
        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
      }
    });
  });

  describe("POST /products", () => {
    test("creates a new product and returns HTTP 201", async () => {
      const newProduct = {
        name: "Monitor",
        category: "Electronics",
        price: 12000,
        quantity: 5,
      };

      const createResponse = await request(app)
        .post("/products")
        .send(newProduct);

      expect(createResponse.status).toBe(201);
      expect(createResponse.body).toEqual({
        id: 5,
        ...newProduct,
      });

      const listResponse = await request(app).get("/products");
      expect(listResponse.body).toHaveLength(5);
    });

    test("trims leading and trailing whitespace from name and category", async () => {
      const response = await request(app).post("/products").send({
        name: "  USB Hub  ",
        category: "  Accessories  ",
        price: 1200,
        quantity: 8,
      });

      expect(response.status).toBe(201);
      expect(response.body.name).toBe("USB Hub");
      expect(response.body.category).toBe("Accessories");
    });

    test("rejects missing required fields with HTTP 400", async () => {
      const response = await request(app).post("/products").send({
        name: "Incomplete Item",
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe("Validation failed.");
      expect(response.body.details.length).toBeGreaterThan(0);
    });

    test("rejects empty name and empty category", async () => {
      const response = await request(app).post("/products").send({
        name: "   ",
        category: "",
        price: 500,
        quantity: 2,
      });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/name/i),
          expect.stringMatching(/category/i),
        ])
      );
    });

    test("rejects invalid price and invalid quantity values", async () => {
      const badPayloads = [
        { name: "Item", category: "Cat", price: -10, quantity: 5 },
        { name: "Item", category: "Cat", price: "100", quantity: 5 },
        { name: "Item", category: "Cat", price: 100, quantity: -2 },
        { name: "Item", category: "Cat", price: 100, quantity: 2.5 },
        { name: "Item", category: "Cat", price: 100, quantity: "5" },
      ];

      for (const payload of badPayloads) {
        const response = await request(app).post("/products").send(payload);
        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
      }
    });

    test("does not reuse deleted product IDs", async () => {
      await request(app).delete("/products/4");

      const response = await request(app).post("/products").send({
        name: "Pen",
        category: "Stationery",
        price: 20,
        quantity: 100,
      });

      expect(response.status).toBe(201);
      expect(response.body.id).toBe(5);
    });
  });

  describe("PUT /products/:id", () => {
    test("updates an existing product and returns the updated object", async () => {
      const updatedData = {
        name: "Updated Laptop",
        category: "Electronics",
        price: 60000,
        quantity: 8,
      };

      const response = await request(app).put("/products/1").send(updatedData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 1,
        ...updatedData,
      });

      const verifyResponse = await request(app).get("/products/1");
      expect(verifyResponse.body).toEqual({
        id: 1,
        ...updatedData,
      });
    });

    test("rejects invalid update payload with HTTP 400", async () => {
      const response = await request(app).put("/products/1").send({
        name: "",
        category: "Electronics",
        price: -50,
        quantity: 3.2,
      });

      expect(response.status).toBe(400);
      expect(response.body.details.length).toBeGreaterThanOrEqual(3);
    });

    test("returns HTTP 404 when updating a nonexistent product", async () => {
      const response = await request(app).put("/products/999").send({
        name: "Ghost Product",
        category: "Misc",
        price: 100,
        quantity: 1,
      });

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/999/);
    });
  });

  describe("DELETE /products/:id", () => {
    test("deletes an existing product and confirms it is gone", async () => {
      const deleteResponse = await request(app).delete("/products/1");

      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body).toHaveProperty("message");
      expect(deleteResponse.body.product.id).toBe(1);

      const getResponse = await request(app).get("/products/1");
      expect(getResponse.status).toBe(404);
    });

    test("returns HTTP 404 when deleting a nonexistent product", async () => {
      const response = await request(app).delete("/products/999");

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/999/);
    });
  });

  describe("GET /products/category/:category", () => {
    test("returns only products matching the requested category", async () => {
      const response = await request(app).get("/products/category/Accessories");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      response.body.forEach((product) => {
        expect(product.category).toBe("Accessories");
      });
    });

    test("matches category names case-insensitively", async () => {
      const response = await request(app).get("/products/category/electronics");

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].name).toBe("Laptop");
    });

    test("handles URL-encoded category names containing spaces", async () => {
      await request(app).post("/products").send({
        name: "Desk Lamp",
        category: "Home Office",
        price: 1800,
        quantity: 6,
      });

      const response = await request(app).get(
        "/products/category/Home%20Office"
      );

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].name).toBe("Desk Lamp");
    });

    test("returns HTTP 404 when the requested category does not exist", async () => {
      const response = await request(app).get(
        "/products/category/NonExistentCategory"
      );

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/NonExistentCategory/);
    });
  });

  describe("Error handling and static frontend serving", () => {
    test("returns HTTP 400 for malformed JSON request bodies", async () => {
      const response = await request(app)
        .post("/products")
        .set("Content-Type", "application/json")
        .send('{"name": "Broken JSON",}');

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/Malformed JSON/i);
    });

    test("returns HTTP 404 JSON for unknown routes", async () => {
      const response = await request(app).get("/does-not-exist");

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error");
    });

    test("serves the dashboard HTML at the root URL", async () => {
      const response = await request(app).get("/");

      expect(response.status).toBe(200);
      expect(response.headers["content-type"]).toMatch(/text\/html/);
      expect(response.text).toContain("Product Management REST API");
    });
  });
});
