// routes/meetingRoutes.js
// -----------------------------------------------------------------------
// Purpose: Defines all /api/meetings/* endpoints. Every route here
// requires authentication (protect) since meetings are tied to a user.
//
// IMPORTANT ORDERING NOTE: "/history" must be declared BEFORE the
// "/:roomId" route. Express matches routes top-to-bottom, and without
// this ordering, a request to /api/meetings/history would incorrectly
// match ":roomId" (treating "history" as a room ID) and never reach
// the actual history handler.
// -----------------------------------------------------------------------

const express = require("express");
const {
  createMeeting,
  getMeetingByRoomId,
  joinMeeting,
  getMeetingHistory,
  deleteMeeting,
} = require("../controllers/meetingController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect); // every meeting route requires a logged-in user

router.post("/", createMeeting);
router.get("/history", getMeetingHistory);
router.get("/:roomId", getMeetingByRoomId);
router.post("/:roomId/join", joinMeeting);
router.delete("/:roomId", deleteMeeting);

module.exports = router;
