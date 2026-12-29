# Assignment 1 — Product Management REST API

## Objective

Create a complete **Product Management REST API** using **Node.js** and **Express.js** with full CRUD functionality and a connected, responsive web dashboard.

## Project Description

This project implements a RESTful backend API to manage a catalog of products (`id`, `name`, `category`, `price`, `quantity`) along with a modern HTML, CSS, and Vanilla JavaScript dashboard served directly by the same Express server. Every action in the UI—viewing stats, adding, editing, deleting, and filtering by category—communicates with the backend through real `fetch()` calls.

## Features

- Full CRUD REST API built with Express.js (`GET`, `POST`, `PUT`, `DELETE`).
- Category filtering endpoint supporting URL-encoded names and case-insensitive matching.
- Strict request validation using `express.json()` and meaningful HTTP status codes (`200`, `201`, `400`, `404`, `500`).
- Safe ID parsing and malformed JSON handling via centralized error-handling middleware.
- Responsive Product Management Dashboard with:
  - Live statistics (total products, categories, total quantity, total inventory value).
  - Product catalog table with Edit and Delete actions.
  - Add Product form with inline validation.
  - Accessible Edit and Delete confirmation modals.
  - Client-side search by product name and API-backed category filter dropdown.
  - Toast notifications and loading/empty/error states.
  - Built-in API documentation section.
- Automated API test suite using Jest and Supertest.

## Technology Stack

- **Backend:** Node.js, Express.js, JavaScript, REST API, JSON
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Testing:** Jest, Supertest
- **Tools:** npm, Git, GitHub, Postman / curl

## Project Folder Structure

```text
FSD_CSE-26/
└── Assignment 1/
    ├── package.json
    ├── package-lock.json
    ├── .gitignore
    ├── README.md
    ├── server.js
    ├── routes/
    │   └── productRoutes.js
    ├── controllers/
    │   └── productController.js
    ├── models/
    │   └── productModel.js
    ├── middleware/
    │   └── errorHandler.js
    ├── public/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    └── tests/
        └── products.test.js
```

## Prerequisites

- **Node.js** `>= 18.0.0` (tested on Node.js `v24.19.0`)
- **npm** (included with Node.js)

## Installation & Running Locally

1. Open a terminal and navigate into the `Assignment 1` folder:

   ```bash
   cd "Assignment 1"
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Express server:

   ```bash
   npm start
   ```

4. Open the application in your browser:

   - **Local Website URL:** `http://localhost:3000`
   - **API Base URL:** `http://localhost:3000/products`

5. Run the automated tests:

   ```bash
   npm test
   ```

## API Endpoints

| Method | Endpoint | Purpose | Success Status |
|---|---|---|---|
| `GET` | `/products` | Display all products | `200 OK` |
| `GET` | `/products/:id` | Display a particular product by ID | `200 OK` |
| `POST` | `/products` | Add a new product | `201 Created` |
| `PUT` | `/products/:id` | Update an existing product | `200 OK` |
| `DELETE` | `/products/:id` | Delete a product | `200 OK` |
| `GET` | `/products/category/:category` | Filter products by category | `200 OK` |

> **Route Ordering Note:** `/products/category/:category` is registered before `/products/:id` in `routes/productRoutes.js` so Express never interprets the word `category` as a product ID.

## Request & Response Examples

### 1. Get All Products (`GET /products`)

```bash
curl http://localhost:3000/products
```

Response (`200 OK`):

```json
[
  {
    "id": 1,
    "name": "Laptop",
    "category": "Electronics",
    "price": 55000,
    "quantity": 10
  }
]
```

### 2. Get a Particular Product (`GET /products/:id`)

```bash
curl http://localhost:3000/products/1
```

### 3. Add a New Product (`POST /products`)

Request body:

```json
{
  "name": "Monitor",
  "category": "Electronics",
  "price": 12000,
  "quantity": 5
}
```

```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Monitor","category":"Electronics","price":12000,"quantity":5}'
```

Response (`201 Created`):

```json
{
  "id": 5,
  "name": "Monitor",
  "category": "Electronics",
  "price": 12000,
  "quantity": 5
}
```

### 4. Update an Existing Product (`PUT /products/:id`)

Request body:

```json
{
  "name": "Updated Laptop",
  "category": "Electronics",
  "price": 60000,
  "quantity": 8
}
```

```bash
curl -X PUT http://localhost:3000/products/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Updated Laptop","category":"Electronics","price":60000,"quantity":8}'
```

### 5. Delete a Product (`DELETE /products/:id`)

```bash
curl -X DELETE http://localhost:3000/products/1
```

Response (`200 OK`):

```json
{
  "message": "Product \"Laptop\" (ID: 1) deleted successfully.",
  "product": {
    "id": 1,
    "name": "Laptop",
    "category": "Electronics",
    "price": 55000,
    "quantity": 10
  }
}
```

### 6. Filter Products by Category (`GET /products/category/:category`)

```bash
curl http://localhost:3000/products/category/Accessories
```

For categories with spaces, URL-encode them (for example: `/products/category/Home%20Office`).

## Error Handling

- **`400 Bad Request`** — Missing or invalid `name`, `category`, `price` (must be finite & `>= 0`), or `quantity` (must be finite integer & `>= 0`); malformed IDs; malformed JSON.
- **`404 Not Found`** — Requested product ID or category does not exist, or unknown route.
- **`413 Payload Too Large`** — Request body exceeds Express's JSON limit.
- **`500 Internal Server Error`** — Unexpected server error returned without exposing internal stack traces.

## Sample Initial Products

| ID | Name | Category | Price (₹) | Quantity |
|---:|---|---|---:|---:|
| 1 | Laptop | Electronics | 55,000 | 10 |
| 2 | Mouse | Accessories | 800 | 25 |
| 3 | Keyboard | Accessories | 1,500 | 15 |
| 4 | Notebook | Stationery | 100 | 50 |

## Storage Limitation

This assignment uses an **in-memory JavaScript array** (`models/productModel.js`) for simplicity. Any products created, updated, or deleted while the server is running are **not persisted** and will reset to the initial sample products when the server restarts.

## GitHub Repository

- **Repository:** https://github.com/rohitgupta1234-gif/FSD_CSE-26
- **Assignment Folder:** https://github.com/rohitgupta1234-gif/FSD_CSE-26/tree/main/Assignment%201

## Future Improvements

- Persist data using a database such as MongoDB or PostgreSQL.
- Add pagination and sorting for large product catalogs.
- Add backend search endpoint and CSV export support.
- Add user authentication and role-based access control.
