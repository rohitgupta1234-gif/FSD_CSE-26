# Assignment 2 — Library Management System

## Objective

Design and develop an attractive **Library Management System** using **HTML**, **CSS**, **JavaScript**, **Node.js**, and **Express.js**, allowing users to manage book records completely through a web interface.

## Aim

To understand the integration of a frontend web interface with a Node.js/Express.js backend and implement full **CRUD** operations using HTTP methods (`GET`, `POST`, `PUT`, `DELETE`).

## Features

- Full CRUD book management performed entirely through the website (no Postman required).
- Library-themed responsive dashboard with deep navy, warm cream, forest green, and gold accents.
- Live dashboard statistics calculated from actual backend data:
  - Total Book Titles
  - Available Copies
  - Unique Categories
  - In-Stock Titles
- Search books by **title**, **author**, or **ISBN**.
- Dynamic category filter dropdown derived from live catalog records.
- Accessible Add/Edit book modal with inline client-side validation and duplicate-ISBN protection.
- Delete confirmation modal that sends a real `DELETE /books/:id` request.
- Toast notifications for every success and error response.
- Automated API test suite using Jest and Supertest.

## Technologies Used

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Backend:** Node.js, Express.js, REST API, JSON
- **Testing:** Jest, Supertest
- **Tools:** npm, Git, GitHub

## Project Structure

```text
FSD_CSE-26/
└── Assignment 2/
    ├── package.json
    ├── package-lock.json
    ├── .gitignore
    ├── README.md
    ├── server.js
    ├── routes/
    │   └── bookRoutes.js
    ├── controllers/
    │   └── bookController.js
    ├── models/
    │   └── bookModel.js
    ├── middleware/
    │   └── errorHandler.js
    ├── public/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    └── tests/
        └── books.test.js
```

## Installation & Running Locally

1. Open a terminal and move into `Assignment 2`:

   ```bash
   cd "Assignment 2"
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Express server:

   ```bash
   npm start
   ```

4. Open the website in your browser:

   - **Local Website URL:** `http://localhost:3000`
   - **API Base URL:** `http://localhost:3000/books`
   - **Health Check:** `http://localhost:3000/health`

5. Run automated tests:

   ```bash
   npm test
   ```

## How to Perform CRUD Through the Website

- **GET (Display All Books):** Automatically runs when the page opens and whenever you click **Refresh Catalog**.
- **POST (Add a New Book):** Click **+ Add Book** (in the navbar or table header), fill in the book fields, and click **Add Book**.
- **PUT (Update Book Details):** Click **Edit** on any book row, update the values in the modal, and click **Save Changes**.
- **DELETE (Delete a Book):** Click **Delete** on any book row and confirm inside the dialog.

## API Endpoints

| Method | Endpoint | Purpose | Success Status |
|---|---|---|---|
| `GET` | `/books` | Display all books | `200 OK` |
| `POST` | `/books` | Add a new book | `201 Created` |
| `PUT` | `/books/:id` | Update book details | `200 OK` |
| `DELETE` | `/books/:id` | Delete a book | `200 OK` |
| `GET` | `/health` | Optional server health check | `200 OK` |

## Request & Response Examples

### Example `POST /books` Request Body

```json
{
  "title": "Introduction to Algorithms",
  "author": "Thomas H. Cormen",
  "category": "Programming",
  "isbn": "9780262046305",
  "publicationYear": 2022,
  "quantity": 3
}
```

Response (`201 Created`):

```json
{
  "id": 5,
  "title": "Introduction to Algorithms",
  "author": "Thomas H. Cormen",
  "category": "Programming",
  "isbn": "9780262046305",
  "publicationYear": 2022,
  "quantity": 3
}
```

### Example `PUT /books/1` Request Body

```json
{
  "title": "The Alchemist (Special Edition)",
  "author": "Paulo Coelho",
  "category": "Fiction",
  "isbn": "9780061122415",
  "publicationYear": 1993,
  "quantity": 10
}
```

### Example `DELETE /books/1` Response (`200 OK`)

```json
{
  "message": "Book \"The Alchemist\" (ID: 1) deleted successfully.",
  "book": {
    "id": 1,
    "title": "The Alchemist",
    "author": "Paulo Coelho",
    "category": "Fiction",
    "isbn": "9780061122415",
    "publicationYear": 1988,
    "quantity": 5
  }
}
```

## Error Handling

- **`400 Bad Request`** — Missing/empty required fields, invalid ISBN (10–13 digits, hyphens allowed), invalid publication year, invalid quantity, malformed ID, or malformed JSON.
- **`404 Not Found`** — Requested book ID or route does not exist.
- **`409 Conflict`** — Duplicate ISBN detected on create or update (hyphens and spaces are ignored when comparing).
- **`413 Payload Too Large`** — Request body exceeds Express's JSON size limit.
- **`500 Internal Server Error`** — Unexpected server error returned without exposing internal stack traces.

## Sample Initial Books

| ID | Title | Author | Category | ISBN | Year | Qty |
|---:|---|---|---|---|---:|---:|
| 1 | The Alchemist | Paulo Coelho | Fiction | `9780061122415` | 1988 | 5 |
| 2 | Atomic Habits | James Clear | Self-Help | `9780735211292` | 2018 | 8 |
| 3 | Clean Code | Robert C. Martin | Programming | `9780132350884` | 2008 | 4 |
| 4 | The Psychology of Money | Morgan Housel | Finance | `9780857197689` | 2020 | 6 |

## Storage Limitation

This assignment uses an **in-memory JavaScript array** (`models/bookModel.js`). Any books added, updated, or deleted while the server is running will reset to the four sample books when the server restarts.

## GitHub Repository

- **Repository:** https://github.com/rohitgupta1234-gif/FSD_CSE-26
- **Assignment Folder:** https://github.com/rohitgupta1234-gif/FSD_CSE-26/tree/main/Assignment%202

## Future Improvements

- Connect a persistent database (MongoDB or PostgreSQL).
- Add book issue/return tracking for students and due-date reminders.
- Add pagination, sorting, and CSV export.
- Add authentication for librarians vs. readers.
