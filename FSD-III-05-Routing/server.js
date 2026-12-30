const express = require('express');
const app = express();
app.use(express.json());
const tasks = new Map();
let nextId = 1;

function validate(req, res, next) {
  const title = req.body?.title;
  if (typeof title !== 'string' || !title.trim()) return res.sendStatus(400);
  req.title = title.trim();
  next();
}

app.get('/tasks', (req, res) => res.json([...tasks.values()]));
app.post('/tasks', validate, (req, res) => {
  const task = { id: String(nextId++), title: req.title };
  tasks.set(task.id, task);
  res.status(201).json(task);
});
app.put('/tasks/:id', validate, (req, res) => {
  const task = tasks.get(req.params.id);
  if (!task) return res.sendStatus(404);
  task.title = req.title;
  res.json(task);
});
app.delete('/tasks/:id', (req, res) => {
  res.sendStatus(tasks.delete(req.params.id) ? 204 : 404);
});
app.listen(process.env.PORT || 3000);
