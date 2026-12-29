# Assignment 5 — Student Records REST API with MongoDB

## Objective

Build a persistent **Student Record Management REST API** using **Node.js**, **Express.js**, and **MongoDB (Mongoose)** with full CRUD functionality, validation, duplicate-email protection, and the **StudentHub** web dashboard.

## Features

- Persistent storage in MongoDB via Mongoose (supports both local `mongod` and MongoDB Atlas).
- Strict Mongoose schema validation (`name`, unique `email`, `age >= 18`, `course`, default `enrollmentDate`).
- MongoDB duplicate-key error (`11000`) handling returning HTTP `400`.
- Valid/invalid MongoDB `ObjectId` checking returning HTTP `400` for malformed IDs and HTTP `404` when missing.
- Optional `?minAge=20` query parameter filter executed directly on MongoDB (`$gte`).
- Safe `PUT` updates applying `$set` strictly to permitted fields with `runValidators: true`.
- Responsive **StudentHub** dashboard communicating with the real REST API (`View`, `Edit`, `Delete`, search, and backend `minAge` filter).
- Automated Jest + Supertest test suite.

## Technology Stack

- **Backend:** Node.js, Express.js, MongoDB, Mongoose, `dotenv`
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Testing:** Jest, Supertest

## Student Schema (`models/Student.js`)

| Field | Type | Rules |
|---|---|---|
| `name` | `String` | Required, trimmed, 2–100 chars |
| `email` | `String` | Required, unique, trimmed, lowercase, valid email format |
| `age` | `Number` | Required, integer, minimum `18` |
| `course` | `String` | Required, trimmed, 2–100 chars |
| `enrollmentDate` | `Date` | Default: `Date.now` |

> Mongoose `timestamps: true` is also enabled, adding `createdAt` and `updatedAt` fields to stored documents.

## API Endpoints

| Method | Route | Purpose | Status Codes |
|---|---|---|---|
| `POST` | `/students` | Create a new student | `201`, `400` |
| `GET` | `/students` | Get all students (optional `?minAge=20`) | `200`, `400` |
| `GET` | `/students/:id` | Fetch a student by MongoDB ID | `200`, `400`, `404` |
| `PUT` | `/students/:id` | Update permitted fields using `$set` | `200`, `400`, `404` |
| `DELETE` | `/students/:id` | Delete a student from MongoDB | `200`, `400`, `404` |

### Example `POST /students` Request

```bash
curl -X POST http://localhost:3000/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Rahul Sharma","email":"rahul@example.com","age":21,"course":"Computer Science"}'
```

### Example `GET /students?minAge=20` Request

```bash
curl "http://localhost:3000/students?minAge=20"
```

### Example `PUT /students/:id` Request

```bash
curl -X PUT http://localhost:3000/students/<MONGODB_ID> \
  -H "Content-Type: application/json" \
  -d '{"age":22,"course":"Information Technology"}'
```

### Example Error Response

```json
{
  "success": false,
  "message": "A student with this email address already exists."
}
```

## Project Structure

```text
FSD_CSE-26/
└── Assignment 5/
    ├── config/
    │   └── db.js
    ├── controllers/
    │   └── studentController.js
    ├── models/
    │   └── Student.js
    ├── routes/
    │   └── studentRoutes.js
    ├── public/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    ├── tests/
    │   └── studentRoutes.test.js
    ├── .env.example
    ├── .gitignore
    ├── package.json
    ├── package-lock.json
    ├── server.js
    └── README.md
```

## MongoDB & Environment Setup

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Configure `MONGODB_URI` in `.env`:

   - **Local MongoDB:** `MONGODB_URI=mongodb://127.0.0.1:27017/student_records`
   - **MongoDB Atlas:** `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/student_records?retryWrites=true&w=majority`

   *(Never commit `.env` — it is excluded by `.gitignore`.)*

## Installation & Running

```bash
cd "Assignment 5"
npm install
npm start
```

- **Local Website & API URL:** `http://localhost:3000`
- **API Base Path:** `http://localhost:3000/students`
- **Note:** The server connects to MongoDB **before** listening and exits with a clear error if `MONGODB_URI` is missing or unreachable (it does **not** fall back to an in-memory array).

## Running Automated Tests

```bash
npm test
```

> **Test Note:** Automated tests validate the real Mongoose `Student` schema, all 5 Express routes, ObjectId checks, `minAge` query validation, `$set` update filtering, and duplicate-key (`11000`) handling using Jest spies on the Mongoose model methods because no local `mongod` instance is required to run them. For full end-to-end persistence testing, point `MONGODB_URI` at a dedicated test database.

## GitHub Repository

- **Repository:** https://github.com/rohitgupta1234-gif/FSD_CSE-26
- **Assignment Folder:** https://github.com/rohitgupta1234-gif/FSD_CSE-26/tree/main/Assignment%205

## Future Improvements

- Add pagination, sorting, and course filtering query parameters.
- Add authentication and role-based access control for admin vs. viewer roles.
- Run CI integration tests against a dedicated MongoDB service container.
