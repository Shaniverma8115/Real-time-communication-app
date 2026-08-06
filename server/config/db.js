// config/db.js
// -----------------------------------------------------------------------
// Purpose: Establish and export a single MongoDB connection using Mongoose.
// This file is imported once in server.js when the app boots.
// -----------------------------------------------------------------------

const mongoose = require("mongoose");

/**
 * Connects to MongoDB Atlas using the URI stored in environment variables.
 * Exits the process if the connection fails, because the app cannot
 * function correctly without a database connection.
 */
const connectDB = async () => {
  try {
    // mongoose.connect returns a promise that resolves once connected
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Log the full error so it's easy to debug connection string issues,
    // IP whitelist issues, or auth failures on MongoDB Atlas.
    console.error(`MongoDB Connection Error: ${error.message}`);

    // Exit with failure code so process managers (e.g. Render, PM2)
    // know the app failed to start and can restart/alert accordingly.
    process.exit(1);
  }
};

module.exports = connectDB;
