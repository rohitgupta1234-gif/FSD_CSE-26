const request = require("supertest");
const app = require("../server");
const bookModel = require("../models/bookModel");

beforeEach(() => {
  bookModel.resetBooks();
});

describe("Library Management System API", () => {
  describe("GET /books", () => {
    test("returns all sample books with HTTP 200", async () => {
      const response = await request(app).get("/books");

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(4);
      expect(response.body[0]).toEqual({
        id: 1,
        title: "The Alchemist",
        author: "Paulo Coelho",
        category: "Fiction",
        isbn: "9780061122415",
        publicationYear: 1988,
        quantity: 5,
      });

      response.body.forEach((book) => {
        expect(book).toHaveProperty("id");
        expect(book).toHaveProperty("title");
        expect(book).toHaveProperty("author");
        expect(book).toHaveProperty("category");
        expect(book).toHaveProperty("isbn");
        expect(book).toHaveProperty("publicationYear");
        expect(book).toHaveProperty("quantity");
      });
    });

    test("returns an empty array when there are no books", async () => {
      bookModel.clearBooks();

      const response = await request(app).get("/books");

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  describe("POST /books", () => {
    test("creates a new book and returns HTTP 201 with a unique ID", async () => {
      const newBook = {
        title: "Introduction to Algorithms",
        author: "Thomas H. Cormen",
        category: "Programming",
        isbn: "9780262046305",
        publicationYear: 2022,
        quantity: 3,
      };

      const createResponse = await request(app).post("/books").send(newBook);

      expect(createResponse.status).toBe(201);
      expect(createResponse.body).toEqual({
        id: 5,
        ...newBook,
      });

      const listResponse = await request(app).get("/books");
      expect(listResponse.body).toHaveLength(5);
    });

    test("trims whitespace from string fields", async () => {
      const response = await request(app).post("/books").send({
        title: "  Deep Work  ",
        author: "  Cal Newport  ",
        category: "  Productivity  ",
        isbn: "  9781455586691  ",
        publicationYear: 2016,
        quantity: 7,
      });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe("Deep Work");
      expect(response.body.author).toBe("Cal Newport");
      expect(response.body.category).toBe("Productivity");
      expect(response.body.isbn).toBe("9781455586691");
    });

    test("rejects missing required fields with HTTP 400", async () => {
      const response = await request(app).post("/books").send({
        title: "Incomplete Book",
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe("Validation failed.");
      expect(response.body.details.length).toBeGreaterThanOrEqual(4);
    });

    test("rejects empty title, author, category, and invalid ISBN", async () => {
      const response = await request(app).post("/books").send({
        title: "   ",
        author: "",
        category: " ",
        isbn: "abc",
        publicationYear: 2020,
        quantity: 2,
      });

      expect(response.status).toBe(400);
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/title/i),
          expect.stringMatching(/author/i),
          expect.stringMatching(/category/i),
          expect.stringMatching(/ISBN/i),
        ])
      );
    });

    test("rejects invalid publicationYear and quantity", async () => {
      const badPayloads = [
        {
          title: "Book A",
          author: "Author A",
          category: "Fiction",
          isbn: "9781234567890",
          publicationYear: 500,
          quantity: 2,
        },
        {
          title: "Book B",
          author: "Author B",
          category: "Fiction",
          isbn: "9781234567891",
          publicationYear: 2020.5,
          quantity: 2,
        },
        {
          title: "Book C",
          author: "Author C",
          category: "Fiction",
          isbn: "9781234567892",
          publicationYear: 2020,
          quantity: -1,
        },
        {
          title: "Book D",
          author: "Author D",
          category: "Fiction",
          isbn: "9781234567893",
          publicationYear: 2020,
          quantity: 1.5,
        },
      ];

      for (const payload of badPayloads) {
        const response = await request(app).post("/books").send(payload);
        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
      }
    });

    test("rejects duplicate ISBN with HTTP 409", async () => {
      const response = await request(app).post("/books").send({
        title: "Duplicate Alchemist",
        author: "Paulo Coelho",
        category: "Fiction",
        isbn: "978-0-06-112241-5",
        publicationYear: 1988,
        quantity: 2,
      });

      expect(response.status).toBe(409);
      expect(response.body.error).toMatch(/ISBN/i);
    });

    test("does not reuse deleted book IDs", async () => {
      await request(app).delete("/books/4");

      const response = await request(app).post("/books").send({
        title: "Sapiens",
        author: "Yuval Noah Harari",
        category: "History",
        isbn: "9780062316097",
        publicationYear: 2015,
        quantity: 6,
      });

      expect(response.status).toBe(201);
      expect(response.body.id).toBe(5);
    });
  });

  describe("PUT /books/:id", () => {
    test("updates an existing book and returns the updated object", async () => {
      const updated = {
        title: "The Alchemist (Special Edition)",
        author: "Paulo Coelho",
        category: "Fiction",
        isbn: "9780061122415",
        publicationYear: 1993,
        quantity: 10,
      };

      const response = await request(app).put("/books/1").send(updated);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 1,
        ...updated,
      });

      const listResponse = await request(app).get("/books");
      expect(listResponse.body.find((b) => b.id === 1)).toEqual({
        id: 1,
        ...updated,
      });
    });

    test("rejects updating a book to another book's ISBN with HTTP 409", async () => {
      const response = await request(app).put("/books/1").send({
        title: "The Alchemist",
        author: "Paulo Coelho",
        category: "Fiction",
        isbn: "9780735211292",
        publicationYear: 1988,
        quantity: 5,
      });

      expect(response.status).toBe(409);
      expect(response.body.error).toMatch(/ISBN/i);
    });

    test("rejects invalid update input with HTTP 400", async () => {
      const response = await request(app).put("/books/1").send({
        title: "",
        author: "Paulo Coelho",
        category: "Fiction",
        isbn: "invalid",
        publicationYear: 2000,
        quantity: -3,
      });

      expect(response.status).toBe(400);
      expect(response.body.details.length).toBeGreaterThanOrEqual(3);
    });

    test("returns HTTP 404 when updating a nonexistent book", async () => {
      const response = await request(app).put("/books/999").send({
        title: "Missing Book",
        author: "Nobody",
        category: "Misc",
        isbn: "9780000000001",
        publicationYear: 2021,
        quantity: 1,
      });

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/999/);
    });

    test("returns HTTP 400 for a malformed book ID", async () => {
      const response = await request(app).put("/books/abc").send({
        title: "Book",
        author: "Author",
        category: "Cat",
        isbn: "9780000000002",
        publicationYear: 2021,
        quantity: 1,
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/Invalid book ID/i);
    });
  });

  describe("DELETE /books/:id", () => {
    test("deletes an existing book and confirms it is removed", async () => {
      const deleteResponse = await request(app).delete("/books/1");

      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body).toHaveProperty("message");
      expect(deleteResponse.body.book.id).toBe(1);

      const listResponse = await request(app).get("/books");
      expect(listResponse.body).toHaveLength(3);
      expect(listResponse.body.find((b) => b.id === 1)).toBeUndefined();
    });

    test("returns HTTP 404 when deleting a nonexistent book", async () => {
      const response = await request(app).delete("/books/999");

      expect(response.status).toBe(404);
      expect(response.body.error).toMatch(/999/);
    });

    test("returns HTTP 400 for a malformed book ID on delete", async () => {
      const response = await request(app).delete("/books/0");

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/Invalid book ID/i);
    });
  });

  describe("Error handling, health check, and frontend serving", () => {
    test("returns HTTP 400 for malformed JSON bodies", async () => {
      const response = await request(app)
        .post("/books")
        .set("Content-Type", "application/json")
        .send('{"title": "Broken JSON",}');

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/Malformed JSON/i);
    });

    test("returns HTTP 404 JSON for unknown routes", async () => {
      const response = await request(app).get("/unknown-route");

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("error");
    });

    test("returns health check status", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: "ok" });
    });

    test("serves the Library Management dashboard at /", async () => {
      const response = await request(app).get("/");

      expect(response.status).toBe(200);
      expect(response.headers["content-type"]).toMatch(/text\/html/);
      expect(response.text).toContain("Library Management System");
    });
  });
});
