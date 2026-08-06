// models/User.js
// -----------------------------------------------------------------------
// Purpose: Defines the User schema/model — the single source of truth
// for user accounts. Handles password hashing automatically and exposes
// helper methods used by the auth controller (password comparison,
// generating a password-reset token).
// -----------------------------------------------------------------------

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // enforces uniqueness at the DB level
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // never returned by default in queries
    },
    avatar: {
      type: String,
      default: "", // URL to profile picture, set in Phase 3 (Profile)
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    // --- Password reset fields ---
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true, // adds createdAt / updatedAt automatically
  }
);

/**
 * Mongoose "pre-save" hook.
 * Runs automatically before every .save() call on a User document.
 * Hashes the plain-text password ONLY if it was newly set/changed —
 * this prevents re-hashing an already-hashed password on unrelated
 * updates (e.g. updating just the avatar).
 */
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }

  // Generate a salt (random data mixed into the hash) and hash the
  // password with it. 10 rounds is a solid, widely-used default that
  // balances security and server performance.
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Instance method: compares a plain-text password (from a login form)
 * against the hashed password stored in the database.
 * Returns true/false.
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/**
 * Instance method: generates a random, unguessable password-reset
 * token, stores its HASH (never the raw token) + an expiry on the
 * user document, and returns the RAW token so it can be emailed/sent
 * to the user. Storing only the hash means that even if the database
 * were leaked, the reset tokens themselves couldn't be reused.
 */
userSchema.methods.getResetPasswordToken = function () {
  const rawToken = crypto.randomBytes(32).toString("hex");

  this.resetPasswordToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  // Token is valid for 15 minutes
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000;

  return rawToken;
};

module.exports = mongoose.model("User", userSchema);
