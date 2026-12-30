const express = require('express');
const { graphqlHTTP } = require('express-graphql');
const { buildSchema } = require('graphql');

const schema = buildSchema(`
  type Student { id: ID!, name: String!, age: Int! }
  type Query { students: [Student!]!, student(id: ID!): Student }
`);
const students = [{ id: '1', name: 'Mira', age: 21 }, { id: '2', name: 'Kabir', age: 20 }];
const rootValue = {
  students: () => students,
  student: ({ id }) => students.find(student => student.id === id)
};

const app = express();
app.use('/graphql', graphqlHTTP({ schema, rootValue, graphiql: true }));
app.listen(process.env.PORT || 3000, () => console.log('GraphiQL ready at /graphql'));
