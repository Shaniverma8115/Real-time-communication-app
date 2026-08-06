// controllers/authController.js
// -----------------------------------------------------------------------
// Purpose: Business logic for every authentication endpoint. Controllers
// stay thin: validate (already done by middleware), talk to the model,
// respond. All errors are thrown/passed to next() so the centralized
// errorHandler (middleware/errorMiddleware.js) formats the response.
// -----------------------------------------------------------------------

const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

/**
 * @route   POST /api/auth/register
 * @access  Public
 * Creates a new user account and immediately logs them in by
 * returning a JWT (industry-standard UX — no separate login step
 * required right after signup).
 */
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Prevent duplicate accounts sharing the same email.
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400);
      throw new Error("An account with this email already exists");
    }

    // Password hashing happens automatically via the pre-save hook
    // defined in models/User.js — we never hash it here manually.
    const user = await User.create({ name, email, password });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role },
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // .select("+password") is required because the schema marks
    // password as select:false by default (never exposed by queries).
    const user = await User.findOne({ email }).select("+password");

    // Deliberately vague error message ("invalid credentials" rather
    // than "email not found") so attackers can't use this endpoint to
    // discover which emails have accounts (user enumeration attack).
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar, role: user.role },
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/logout
 * @access  Private
 * JWTs are stateless, so "logout" has no server-side session to
 * destroy. The real logout action (deleting the token) happens on the
 * client (removing it from localStorage). This endpoint exists mainly
 * so the frontend has a consistent API call, and as a hook point if
 * you later add a token-blacklist / refresh-token system.
 */
const logoutUser = async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

/**
 * @route   GET /api/auth/me
 * @access  Private
 * Returns the currently logged-in user's data. The frontend calls
 * this on app load (if a token exists in localStorage) to restore the
 * session without asking the user to log in again.
 */
const getMe = async (req, res) => {
  // req.user is already attached by the `protect` middleware.
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};

/**
 * @route   POST /api/auth/forgot-password
 * @access  Public
 * Generates a reset token and (in a real deployment) emails it to the
 * user as a reset link. Sending real email requires an SMTP/email
 * provider (e.g. SendGrid, Nodemailer + Gmail) configured via env
 * vars — that wiring is a Phase 14 / deployment concern. For now this
 * logs the reset link to the server console so the full flow can be
 * tested locally end-to-end.
 */
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always respond with the same success message whether or not the
    // email exists, to avoid leaking which emails are registered.
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If that email exists, a reset link has been sent",
      });
    }

    const rawToken = user.getResetPasswordToken();
    // save({ validateBeforeSave: false }) skips full schema validation
    // since we're only updating the reset token fields here.
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${rawToken}`;

    // TODO (Phase 14 - Deployment): replace this console.log with a
    // real email send, e.g.:
    //   await sendEmail({ to: user.email, subject: "Password Reset", html: `<a href="${resetUrl}">Reset</a>` });
    console.log(`Password reset link for ${user.email}: ${resetUrl}`);

    res.status(200).json({
      success: true,
      message: "If that email exists, a reset link has been sent",
      // devResetUrl is only included in non-production so you can test
      // the flow locally without setting up a real mail server.
      ...(process.env.NODE_ENV !== "production" && { devResetUrl: resetUrl }),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/reset-password/:token
 * @access  Public
 * Verifies the raw token from the URL against the hashed token stored
 * in the DB, checks it hasn't expired, and sets the new password.
 */
const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }, // must not be expired
    }).select("+resetPasswordToken +resetPasswordExpire");

    if (!user) {
      res.status(400);
      throw new Error("Reset token is invalid or has expired");
    }

    user.password = req.body.password; // re-hashed by the pre-save hook
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful — please log in with your new password",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  forgotPassword,
  resetPassword,
};
