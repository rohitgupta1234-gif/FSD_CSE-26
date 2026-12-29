const path = require("path");
const express = require("express");
const { graphqlHTTP } = require("express-graphql");
const { schema } = require("./schema/schema");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Expose GraphQL API with GraphiQL enabled for development/demonstration
app.use(
  "/graphql",
  graphqlHTTP({
    schema,
    graphiql: process.env.NODE_ENV !== "production",
    customFormatErrorFn: (error) => ({
      message: error.message,
      locations: error.locations,
      path: error.path,
    }),
  })
);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`RailConnect dashboard running at http://localhost:${PORT}`);
    console.log(`GraphQL endpoint & GraphiQL running at http://localhost:${PORT}/graphql`);
  });
}

module.exports = app;
