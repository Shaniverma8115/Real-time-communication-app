// routes/authRoutes.js
// -----------------------------------------------------------------------
// Purpose: Defines all /api/auth/* endpoints and wires each one to its
// validation middleware + controller function. Mounted in server.js.
// -----------------------------------------------------------------------

const express = require("express");
const rateLimit = require("express-rate-limit");
const {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} = require("../middleware/validators/authValidators");

const router = express.Router();

// Stricter rate limit specifically on login, to slow down brute-force
// password-guessing attacks. (App-wide general rate limiting is added
// to every route in Phase 13 - Security.)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per IP per window
  message: {
    success: false,
    message: "Too many login attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", registerValidation, registerUser);
router.post("/login", loginLimiter, loginValidation, loginUser);
router.post("/logout", protect, logoutUser);
router.get("/me", protect, getMe);
router.post("/forgot-password", forgotPasswordValidation, forgotPassword);
router.put("/reset-password/:token", resetPasswordValidation, resetPassword);

module.exports = router;
