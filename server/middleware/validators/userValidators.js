// middleware/validators/userValidators.js
// -----------------------------------------------------------------------
// Purpose: Validation rules for /api/users/* endpoints.
// -----------------------------------------------------------------------

const { body, validationResult } = require("express-validator");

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

const updateProfileValidation = [
  body("name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Name cannot be empty")
    .isLength({ max: 50 })
    .withMessage("Name cannot exceed 50 characters"),
  body("avatar").optional().trim().isURL().withMessage("Avatar must be a valid URL"),
  handleValidationErrors,
];

module.exports = { updateProfileValidation };
