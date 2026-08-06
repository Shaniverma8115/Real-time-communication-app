// server.js
// -----------------------------------------------------------------------
// Purpose: Application entry point.
// Responsibilities:
//   1. Load environment variables
//   2. Connect to MongoDB
//   3. Configure Express (security middleware, CORS, JSON parsing, logging)
//   4. Attach a raw HTTP server so Socket.io can share the same port
//   5. Mount API routes (added in later phases)
//   6. Start listening
// -----------------------------------------------------------------------

// Load .env variables into process.env as the very first step,
// so every other module can read them.
require("dotenv").config();

const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const initSocket = require("./socket/index");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

// ---- 1. Connect to MongoDB Atlas ----
connectDB();

// ---- 2. Create the Express app ----
const app = express();

// helmet() sets a range of secure HTTP headers (XSS protection,
// disabling X-Powered-By, etc.) — required by Phase 13 (Security).
app.use(helmet());

// cors() restricts which frontend origins may call this API.
// CLIENT_URL comes from .env so it's different in dev vs production.
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

// Parses incoming JSON request bodies into req.body
app.use(express.json());
// Parses incoming URL-encoded bodies (e.g. simple HTML forms)
app.use(express.urlencoded({ extended: true }));

// morgan("dev") logs every incoming request to the console
// (method, URL, status code, response time) — useful while developing.
if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Serve uploaded files (profile pictures, shared files) statically.
// Real upload routes are added in Phase 11.
app.use("/uploads", express.static("uploads"));

// ---- 3. Health check route ----
// Simple route to confirm the API is alive. Useful for Render's
// health checks and for quickly testing the server locally.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Real-Time Communication App API is running",
    timestamp: new Date().toISOString(),
  });
});

// ---- 4. Mount API routes ----
const authRoutes = require("./routes/authRoutes");
const meetingRoutes = require("./routes/meetingRoutes");
const userRoutes = require("./routes/userRoutes");
app.use("/api/auth", authRoutes);
app.use("/api/meetings", meetingRoutes);
app.use("/api/users", userRoutes);
// Phase 5+ will add real-time signaling via Socket.io (socket/index.js)

// ---- 5. 404 + centralized error handling (must be LAST) ----
app.use(notFound);
app.use(errorHandler);

// ---- 6. Create raw HTTP server and attach Socket.io to it ----
// We wrap `app` in http.createServer so that the same port can serve
// both regular HTTP requests AND WebSocket connections.
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    credentials: true,
  },
});

app.set("io", io);

// Register all socket event listeners (see socket/index.js)
initSocket(io);

// ---- 7. Start listening ----
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
