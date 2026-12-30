const assert = require('node:assert/strict');
const base = 'http://localhost:' + (process.env.PORT || 3000) + '/students';
async function check(method, path, status, data) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  assert.equal(response.status, status);
  if (status !== 204) return response.json();
}
async function main() {
  const student = { name: 'Test Student', age: 20 };
  await check('POST', '', 400, { ...student, age: -1 });
  const { _id } = await check('POST', '', 201, student);
  const path = '/' + _id;
  try {
    await check('PUT', path, 200, { ...student, age: 21 });
    const list = await check('GET', '', 200);
    assert.equal(list.find(row => row._id === _id).age, 21);
  } finally {
    await check('DELETE', path, 204);
  }
  await check('DELETE', path, 404);
  console.log('CRUD checks passed');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
