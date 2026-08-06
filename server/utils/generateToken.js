// utils/generateToken.js
// -----------------------------------------------------------------------
// Purpose: Small helper that signs a JWT containing the user's Mongo
// ID. Kept in its own file so every controller that needs to issue a
// token (register, login, and potentially "refresh" later) uses the
// exact same signing logic and expiry setting.
// -----------------------------------------------------------------------

const jwt = require("jsonwebtoken");

/**
 * Signs and returns a JWT for the given user ID.
 * The token payload only contains the user ID (never the password or
 * other sensitive data) — the server looks up fresh user data from
 * the DB on each authenticated request using this ID.
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

module.exports = generateToken;
