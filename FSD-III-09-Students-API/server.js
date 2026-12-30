const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
const students = client.db('studentDB').collection('students');
const app = express();
app.use(express.json({ limit: '16kb' }));

function validate(req, res, next) {
  const { name, age } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 80 ||
      !Number.isInteger(age) || age < 1 || age > 120) {
    return res.status(400).json({ error: 'Enter a name and an integer age from 1 to 120.' });
  }
  req.student = { name: name.trim(), age };
  next();
}

app.param('id', (req, res, next, id) => {
  if (!ObjectId.isValid(id)) return res.status(400).json({ error: 'Invalid ID' });
  req.filter = { _id: new ObjectId(id) };
  next();
});

app.get('/students', async (req, res) => {
  res.json(await students.find({}, { projection: { name: 1, age: 1 } }).sort({ name: 1 }).toArray());
});
app.post('/students', validate, async (req, res) => {
  const result = await students.insertOne(req.student);
  res.status(201).json({ _id: result.insertedId, ...req.student });
});
app.put('/students/:id', validate, async (req, res) => {
  const result = await students.updateOne(req.filter, { $set: req.student });
  if (!result.matchedCount) return res.status(404).json({ error: 'Student not found' });
  res.json({ ...req.filter, ...req.student });
});
app.delete('/students/:id', async (req, res) => {
  const result = await students.deleteOne(req.filter);
  if (!result.deletedCount) return res.status(404).json({ error: 'Student not found' });
  res.sendStatus(204);
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: 'Request failed' });
});
client.connect().then(() => {
  app.listen(process.env.PORT || 3000, () => console.log('Student service ready'));
}).catch(() => {
  console.error('Check MongoDB and MONGODB_URI');
  process.exitCode = 1;
});
