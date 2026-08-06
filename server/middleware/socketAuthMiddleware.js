// middleware/socketAuthMiddleware.js
// -----------------------------------------------------------------------
// Purpose: Socket.io equivalent of authMiddleware.js's `protect`. Runs
// once when a client first connects (not on every event), verifies the
// JWT sent in the connection handshake, loads the user, and attaches
// it to `socket.user` so every event handler in socket/index.js can
// trust `socket.user` the same way Express controllers trust `req.user`.
//
// Without this, anyone could connect to the Socket.io server and claim
// to be any user by just sending a fake name in the event payload —
// this middleware makes identity verified, not just claimed.
// -----------------------------------------------------------------------

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const socketAuthMiddleware = async (socket, next) => {
  try {
    // The client sends the token via `io(url, { auth: { token } })`
    // (see client/src/services/socket.js), NOT as a header — raw
    // WebSocket handshakes don't carry custom headers as easily as
    // HTTP requests do, so Socket.io's `auth` payload is the standard
    // place for this.
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required: no token provided"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return next(new Error("Authentication failed: user no longer exists"));
    }

    socket.user = user;
    next();
  } catch (error) {
    next(new Error("Authentication failed: invalid or expired token"));
  }
};

module.exports = socketAuthMiddleware;
