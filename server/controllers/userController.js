// controllers/userController.js
// -----------------------------------------------------------------------
// Purpose: Business logic for the "User Profile" section of the
// dashboard — viewing and updating the logged-in user's own profile.
//
// Note: avatar upload (actual file upload) is built in Phase 11 (File
// Sharing), which introduces Multer. For now, avatar can only be set
// as a plain URL string, and profile fields are limited to name/avatar
// (email changes are intentionally not allowed here, since email is
// tied to login identity — a real production app would require
// re-verification for that, which is out of scope for this phase).
// -----------------------------------------------------------------------

const User = require("../models/User");

/**
 * @route   GET /api/users/profile
 * @access  Private
 * Functionally identical to GET /api/auth/me, but namespaced under
 * /users for a clean REST resource split (auth vs. user profile data).
 */
const getProfile = async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};

/**
 * @route   PUT /api/users/profile
 * @access  Private
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    if (name !== undefined) user.name = name.trim();
    if (avatar !== undefined) user.avatar = avatar.trim();

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated",
      data: {
        user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfile, updateProfile };
