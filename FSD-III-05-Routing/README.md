# Experiment 05 · Four HTTP methods

FSD Workshop-I · 25VA351 · Semester III · Hariom Mourya

Use Node.js 22 or later. Run `npm install` and `npm start` from this directory. The default port is 3000.

Use Postman with http://localhost:3000. Send JSON with Content-Type application/json.

1. POST /tasks with `{"title":"Read"}` returns 201 and id 1 on a fresh run.
2. GET /tasks lists tasks.
3. PUT /tasks/1 with `{"title":"Review"}` replaces the title.
4. DELETE /tasks/1 returns 204. GET /tasks now returns an empty list.

Data resets when the process stops.
