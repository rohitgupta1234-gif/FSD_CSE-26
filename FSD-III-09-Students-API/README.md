# Experiment 09 · Student REST API

FSD Workshop-I · 25VA351 · Semester III · Hariom Mourya

Use Node.js 22 or later. Run `npm install` and `npm start` from this directory. The default port is 3000.

Start MongoDB locally before starting Node or set MONGODB_URI in your environment. Use a dedicated demo database. The app writes to studentDB.students. This lab has no authentication. Use fictional records only.

## Test with Postman

Use http://localhost:3000 and JSON request bodies. Replace :id with the returned _id.

| Method | Route | Body | Expected |
| --- | --- | --- | --- |
| POST | /students | `{"name":"Mira","age":20}` | 201 and a new ID |
| GET | /students | | 200 and a sorted array |
| PUT | /students/:id | `{"name":"Mira","age":21}` | 200 and updated student |
| DELETE | /students/:id | | 204 |
| DELETE | /students/:id | | 404 on repeat |

An empty name, invalid ID or fractional age returns 400.
