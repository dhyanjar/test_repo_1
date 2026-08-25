const mongoose = require("mongoose");

mongoose.set('bufferCommands', false);
mongoose.set('bufferTimeoutMS', 500);

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/rentverse';

const connectDatabase = () => {
  if (process.env.MONGO_URI) {
    mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000
    }).then((data) => {
      console.log(`Mongoose connected to ${data.connection.host}`);
    }).catch((err) => {
      console.warn("MongoDB connection failed:", err.message);
    });
  } else {
    console.warn("No MONGO_URI provided in environment.");
  }
};

module.exports = connectDatabase;
