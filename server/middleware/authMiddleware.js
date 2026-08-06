// middleware/authMiddleware.js
// -----------------------------------------------------------------------
// Purpose: Protects routes that require a logged-in user (e.g. dashboard,
// meeting creation, profile). Reads the JWT from the "Authorization:
// Bearer <token>" header, verifies it, loads the matching user from
// the database, and attaches it to req.user so downstream controllers
// can use it (e.g. req.user._id).
// -----------------------------------------------------------------------

const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;

  // Expected header format: "Authorization: Bearer eyJhbGciOi..."
  if (req.headers.authorization?.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];

      // Verifies the signature AND checks expiry. Throws if invalid.
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Load the user fresh from the DB (minus the password field)
      // so we always have up-to-date info, and so a deleted user
      // can no longer authenticate even with a still-valid token.
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        res.status(401);
        throw new Error("User belonging to this token no longer exists");
      }

      return next();
    } catch (error) {
      res.status(401);
      return next(new Error("Not authorized, token invalid or expired"));
    }
  }

  if (!token) {
    res.status(401);
    return next(new Error("Not authorized, no token provided"));
  }
};

module.exports = { protect };
