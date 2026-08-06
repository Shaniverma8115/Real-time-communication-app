// routes/userRoutes.js
// -----------------------------------------------------------------------
// Purpose: Defines all /api/users/* endpoints.
// -----------------------------------------------------------------------

const express = require("express");
const { getProfile, updateProfile } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { updateProfileValidation } = require("../middleware/validators/userValidators");

const router = express.Router();

router.use(protect);

router.get("/profile", getProfile);
router.put("/profile", updateProfileValidation, updateProfile);

module.exports = router;
