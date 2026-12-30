const students = db.getSiblingDB('studentDB').students;
const result = students.insertMany([
  { name: 'Mira', age: 19 },
  { name: 'Kabir', age: 21 },
  { name: 'Sara', age: 22 },
  { name: 'Riya', age: 23 },
  { name: 'Dev', age: 20 }
]);
print('All students older than 20');
printjson(students.find({ age: { $gt: 20 } }).toArray());
const ids = Object.values(result.insertedIds);
printjson(students.updateOne({ _id: ids[0] }, { $set: { age: 21 } }));
printjson(students.deleteOne({ _id: ids[4] }));
print('Remaining examples');
printjson(students.find({ _id: { $in: ids } }).toArray());
