const request = require("supertest");
const mongoose = require("mongoose");
const { app } = require("../server");
const Student = require("../models/Student");

const VALID_ID = new mongoose.Types.ObjectId().toString();
const MISSING_ID = new mongoose.Types.ObjectId().toString();

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Assignment 5 — Student Records REST API (Schema & Controller Tests)", () => {
  describe("Mongoose Student Schema validation", () => {
    test("validates a valid student and applies default enrollmentDate", () => {
      const student = new Student({
        name: "Rahul Sharma",
        email: "  RAHUL@Example.com  ",
        age: 21,
        course: "Computer Science",
      });

      const validationError = student.validateSync();
      expect(validationError).toBeUndefined();
      expect(student.email).toBe("rahul@example.com");
      expect(student.enrollmentDate).toBeInstanceOf(Date);
    });

    test("rejects missing required fields", () => {
      const student = new Student({});
      const validationError = student.validateSync();

      expect(validationError).toBeDefined();
      expect(validationError.errors.name).toBeDefined();
      expect(validationError.errors.email).toBeDefined();
      expect(validationError.errors.age).toBeDefined();
      expect(validationError.errors.course).toBeDefined();
    });

    test("rejects age below 18 and non-integer age", () => {
      const underage = new Student({
        name: "Young Student",
        email: "young@example.com",
        age: 17,
        course: "IT",
      });
      expect(underage.validateSync().errors.age).toBeDefined();

      const decimal = new Student({
        name: "Decimal Student",
        email: "dec@example.com",
        age: 19.5,
        course: "IT",
      });
      expect(decimal.validateSync().errors.age).toBeDefined();
    });

    test("rejects invalid email format", () => {
      const student = new Student({
        name: "Bad Email",
        email: "not-an-email",
        age: 20,
        course: "Computer Science",
      });
      expect(student.validateSync().errors.email).toBeDefined();
    });
  });

  describe("POST /students", () => {
    test("creates a student and returns HTTP 201", async () => {
      const created = {
        _id: VALID_ID,
        name: "Rahul Sharma",
        email: "rahul@example.com",
        age: 21,
        course: "Computer Science",
        enrollmentDate: new Date().toISOString(),
      };
      jest.spyOn(Student, "create").mockResolvedValueOnce(created);

      const res = await request(app).post("/students").send({
        name: "Rahul Sharma",
        email: "RAHUL@example.com",
        age: 21,
        course: "Computer Science",
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe("rahul@example.com");
      expect(Student.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Rahul Sharma",
          email: "rahul@example.com",
          age: 21,
          course: "Computer Science",
        })
      );
    });

    test("returns HTTP 400 on MongoDB duplicate email error (code 11000)", async () => {
      const dupErr = new Error("Duplicate key");
      dupErr.code = 11000;
      jest.spyOn(Student, "create").mockRejectedValueOnce(dupErr);

      const res = await request(app).post("/students").send({
        name: "Duplicate",
        email: "rahul@example.com",
        age: 22,
        course: "IT",
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/email address already exists/i);
    });

    test("rejects non-numeric age and invalid enrollmentDate with HTTP 400", async () => {
      const badAge = await request(app).post("/students").send({
        name: "Test",
        email: "t@example.com",
        age: "twenty",
        course: "CS",
      });
      expect(badAge.status).toBe(400);

      const badDate = await request(app).post("/students").send({
        name: "Test",
        email: "t@example.com",
        age: 20,
        course: "CS",
        enrollmentDate: "invalid-date",
      });
      expect(badDate.status).toBe(400);
    });
  });

  describe("GET /students", () => {
    test("returns all students with HTTP 200", async () => {
      const mockSort = jest.fn().mockResolvedValueOnce([
        { _id: VALID_ID, name: "Rahul", email: "rahul@example.com", age: 21, course: "CS" },
      ]);
      jest.spyOn(Student, "find").mockReturnValueOnce({ sort: mockSort });

      const res = await request(app).get("/students");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.count).toBe(1);
      expect(Student.find).toHaveBeenCalledWith({});
    });

    test("applies ?minAge=20 filter to the MongoDB query", async () => {
      const mockSort = jest.fn().mockResolvedValueOnce([]);
      jest.spyOn(Student, "find").mockReturnValueOnce({ sort: mockSort });

      const res = await request(app).get("/students?minAge=20");

      expect(res.status).toBe(200);
      expect(Student.find).toHaveBeenCalledWith({ age: { $gte: 20 } });
    });

    test("rejects invalid or negative minAge values with HTTP 400", async () => {
      const invalid = await request(app).get("/students?minAge=abc");
      expect(invalid.status).toBe(400);

      const negative = await request(app).get("/students?minAge=-5");
      expect(negative.status).toBe(400);
    });
  });

  describe("GET /students/:id", () => {
    test("returns a student for a valid ObjectId", async () => {
      jest.spyOn(Student, "findById").mockResolvedValueOnce({
        _id: VALID_ID,
        name: "Rahul",
        email: "rahul@example.com",
        age: 21,
        course: "CS",
      });

      const res = await request(app).get(`/students/${VALID_ID}`);
      expect(res.status).toBe(200);
      expect(res.body.data._id).toBe(VALID_ID);
    });

    test("returns HTTP 404 when a valid ObjectId does not exist", async () => {
      jest.spyOn(Student, "findById").mockResolvedValueOnce(null);

      const res = await request(app).get(`/students/${MISSING_ID}`);
      expect(res.status).toBe(404);
      expect(res.body.message).toMatch(/not found/i);
    });

    test("returns HTTP 400 for a malformed ObjectId", async () => {
      const res = await request(app).get("/students/not-a-valid-id");
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Invalid student ID/i);
    });
  });

  describe("PUT /students/:id", () => {
    test("updates only permitted fields using $set and runValidators", async () => {
      const updated = {
        _id: VALID_ID,
        name: "Rahul",
        email: "rahul@example.com",
        age: 22,
        course: "Information Technology",
      };
      jest.spyOn(Student, "findByIdAndUpdate").mockResolvedValueOnce(updated);

      const res = await request(app).put(`/students/${VALID_ID}`).send({
        age: 22,
        course: "Information Technology",
        ignoredField: "should-not-be-saved",
      });

      expect(res.status).toBe(200);
      expect(res.body.data.age).toBe(22);
      expect(Student.findByIdAndUpdate).toHaveBeenCalledWith(
        VALID_ID,
        { $set: { age: 22, course: "Information Technology" } },
        { new: true, runValidators: true }
      );
    });

    test("returns HTTP 400 for malformed ID, empty body, or duplicate email", async () => {
      const badId = await request(app).put("/students/123").send({ age: 22 });
      expect(badId.status).toBe(400);

      const emptyBody = await request(app).put(`/students/${VALID_ID}`).send({
        unknownField: "x",
      });
      expect(emptyBody.status).toBe(400);

      const dupErr = new Error("Duplicate key");
      dupErr.code = 11000;
      jest.spyOn(Student, "findByIdAndUpdate").mockRejectedValueOnce(dupErr);
      const dupRes = await request(app)
        .put(`/students/${VALID_ID}`)
        .send({ email: "existing@example.com" });
      expect(dupRes.status).toBe(400);
    });

    test("returns HTTP 404 when updating a nonexistent student", async () => {
      jest.spyOn(Student, "findByIdAndUpdate").mockResolvedValueOnce(null);

      const res = await request(app)
        .put(`/students/${MISSING_ID}`)
        .send({ age: 23 });
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /students/:id", () => {
    test("deletes a student and returns HTTP 200", async () => {
      jest.spyOn(Student, "findByIdAndDelete").mockResolvedValueOnce({
        _id: VALID_ID,
        name: "Rahul",
      });

      const res = await request(app).delete(`/students/${VALID_ID}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test("returns HTTP 404 when deleting a missing student and 400 for bad ID", async () => {
      jest.spyOn(Student, "findByIdAndDelete").mockResolvedValueOnce(null);
      const missing = await request(app).delete(`/students/${MISSING_ID}`);
      expect(missing.status).toBe(404);

      const badId = await request(app).delete("/students/invalid");
      expect(badId.status).toBe(400);
    });
  });

  describe("Error handling and static dashboard", () => {
    test("returns HTTP 400 for malformed JSON", async () => {
      const res = await request(app)
        .post("/students")
        .set("Content-Type", "application/json")
        .send('{"name": "Broken",}');

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Malformed JSON/i);
    });

    test("returns HTTP 404 JSON for unknown routes", async () => {
      const res = await request(app).get("/unknown-route");
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    test("serves StudentHub dashboard HTML at /", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/text\/html/);
      expect(res.text).toContain("StudentHub");
    });
  });
});
