# FSD_CSE-26 — Full Stack Development Repository

This repository contains my Full Stack Development coursework, lab exercises, and five complete Node.js/Express.js/GraphQL/MongoDB assignments.

## Completed Assignments

| # | Folder | Title | Tech Stack | Storage | Tests |
|---|---|---|---|---|---|
| 1 | [Assignment 1](./Assignment%201) | **Product Management REST API** | Node.js, Express.js, HTML/CSS/JS | In-memory | Jest + Supertest (23 tests) |
| 2 | [Assignment 2](./Assignment%202) | **Library Management System** | Node.js, Express.js, HTML/CSS/JS | In-memory | Jest + Supertest (21 tests) |
| 3 | [Assignment 3](./Assignment%203) | **Static File & Custom Header Server** | Built-in Node.js `http` module, HTML/CSS/JS | Static / In-memory | `node --test` (9 tests) |
| 4 | [Assignment 4](./Assignment%204) | **Railway Ticket Booking GraphQL API (`RailConnect`)** | Node.js, Express.js, `express-graphql`, GraphQL | In-memory | Jest + Supertest (14 tests) |
| 5 | [Assignment 5](./Assignment%205) | **Student Records REST API with MongoDB (`StudentHub`)** | Node.js, Express.js, MongoDB, Mongoose | MongoDB | Jest + Supertest (21 tests) |

## Quick Overview

- **Assignment 1 — Product Management REST API:** Full CRUD API (`GET /products`, `GET /products/:id`, `POST /products`, `PUT /products/:id`, `DELETE /products/:id`, `GET /products/category/:category`) with a responsive dashboard, search, category filter, and API docs.
- **Assignment 2 — Library Management System:** Full-stack web app performing `GET`, `POST`, `PUT`, and `DELETE` on `/books` entirely through the browser UI with duplicate-ISBN protection and search/filtering.
- **Assignment 3 — Static File & Custom Header Server:** Pure built-in `http.createServer()` server (zero external dependencies) serving plain text (`/`), HTML (`/about`), JSON (`/info`), `404` fallback, custom headers, and an interactive test dashboard at `/dashboard`.
- **Assignment 4 — Railway Ticket Booking GraphQL API:** Multi-relational GraphQL API with `Train`, `Passenger`, `Booking`, `SeatClass` enum, `BookingStatus` enum, `BookingInput`, nested resolvers, seat-availability validation, PNR generation, cancellation, GraphiQL at `/graphql`, and the `RailConnect` UI.
- **Assignment 5 — Student Records REST API with MongoDB:** Persistent Mongoose/MongoDB API with email uniqueness, `age >= 18` validation, `ObjectId` checks, `?minAge=20` filtering, `$set` updates, `.env.example`, and the `StudentHub` dashboard.

## Running Any Assignment

Each assignment is self-contained inside its own folder:

```bash
cd "Assignment 1"   # or Assignment 2, 3, 4, 5
npm install         # optional for Assignment 3 (zero external dependencies)
npm start
npm test
```

> **Note for Assignment 5:** Copy `.env.example` to `.env` and set `MONGODB_URI` to your local `mongod` or MongoDB Atlas connection string before running `npm start`.

## Author

- **Rohit Gupta** — [@rohitgupta1234-gif](https://github.com/rohitgupta1234-gif)
