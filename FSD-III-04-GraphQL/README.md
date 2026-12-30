# Experiment 04 · Query a student directory

FSD Workshop-I · 25VA351 · Semester III · Hariom Mourya

Use Node.js 22 or later. Run `npm install` and `npm start` from this directory. The default port is 3000.

Open http://localhost:3000/graphql and run this query in GraphiQL. The resolver selects one student by ID. An unknown ID returns null.

```graphql
{ student(id: "1") { name age } students { id name } }
```
