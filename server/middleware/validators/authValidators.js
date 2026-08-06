// middleware/validators/authValidators.js
// -----------------------------------------------------------------------
// Purpose: Declarative input-validation rules for auth endpoints, using
// express-validator. Kept separate from the controllers so validation
// logic is reusable and easy to scan at a glance.
//
// Each export is an ARRAY of middleware: the individual field checks,
// followed by `handleValidationErrors` which inspects the accumulated
// results and short-circuits the request with a 400 if anything failed.
// -----------------------------------------------------------------------

const { body, validationResult } = require("express-validator");

// Runs after the field-level checks above it in the middleware chain.
// If express-validator collected any errors, respond with 400 and a
// list of readable messages instead of letting the controller run.
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 50 })
    .withMessage("Name cannot exceed 50 characters"),
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  handleValidationErrors,
];

const loginValidation = [
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
  handleValidationErrors,
];

const forgotPasswordValidation = [
  body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
  handleValidationErrors,
];

const resetPasswordValidation = [
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),
  handleValidationErrors,
];

module.exports = {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
};
