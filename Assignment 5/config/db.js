const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.trim().length === 0) {
    throw new Error(
      "MONGODB_URI is not defined. Please configure it in your .env file (see .env.example)."
    );
  }

  const connection = await mongoose.connect(uri);
  const { host, name } = connection.connection;
  console.log(`MongoDB connected: ${host}/${name}`);
  return connection;
}

module.exports = connectDB;
