// controllers/meetingController.js
// -----------------------------------------------------------------------
// Purpose: Business logic for meeting rooms — creating them, validating
// a room exists before someone joins it, recording who joined, and
// listing a user's meeting history (hosted + joined).
// -----------------------------------------------------------------------

const Meeting = require("../models/Meeting");
const generateRoomId = require("../utils/generateRoomId");
const whiteboardManager = require("../socket/whiteboardManager");
const roomManager = require("../socket/roomManager");

/**
 * @route   POST /api/meetings
 * @access  Private
 * Creates a new meeting room owned by the logged-in user. The host is
 * automatically added as the first participant.
 */
const createMeeting = async (req, res, next) => {
  try {
    const { title } = req.body;

    // Generate a room ID and guard (extremely unlikely) collisions by
    // retrying a few times rather than trusting randomness blindly.
    let roomId;
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateRoomId();
      // eslint-disable-next-line no-await-in-loop
      const exists = await Meeting.findOne({ roomId: candidate });
      if (!exists) {
        roomId = candidate;
        break;
      }
    }
    if (!roomId) {
      res.status(500);
      throw new Error("Could not generate a unique room ID, please try again");
    }

    const meeting = await Meeting.create({
      roomId,
      title: title?.trim() || "Untitled Meeting",
      host: req.user._id,
      participants: [{ user: req.user._id }],
      status: "active",
    });

    res.status(201).json({
      success: true,
      message: "Meeting created",
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/meetings/:roomId
 * @access  Private
 * Looks up a meeting by its room ID. Used by "Join Meeting" to
 * validate the room exists BEFORE navigating the user into the
 * meeting room UI, so they get a clear error instead of an empty page.
 */
const getMeetingByRoomId = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId })
      .populate("host", "name email avatar");

    if (!meeting) {
      res.status(404);
      throw new Error("No meeting found with this room ID");
    }

    if (meeting.status === "ended") {
      res.status(410); // 410 Gone — resource existed but is no longer available
      throw new Error("This meeting has already ended");
    }

    res.status(200).json({
      success: true,
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/meetings/:roomId/join
 * @access  Private
 * Records that the logged-in user joined this room (adds them to
 * `participants` if not already present, updates joinedAt otherwise).
 * Real-time "user joined the call" events are handled by Socket.io in
 * Phase 5 — this endpoint only persists the historical record.
 */
const joinMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });

    if (!meeting) {
      res.status(404);
      throw new Error("No meeting found with this room ID");
    }
    if (meeting.status === "ended") {
      res.status(410);
      throw new Error("This meeting has already ended");
    }

    // .id() looks up a subdocument by its own _id, but here we need to
    // find by the nested `user` reference instead, so we use a plain
    // array search and mutate the matched Mongoose SUBDOCUMENT directly
    // (rather than rebuilding the whole array with a mix of plain
    // objects and subdocuments, which can trigger a Mongoose cast
    // error on save).
    const existingParticipant = meeting.participants.find(
      (p) => p.user.toString() === req.user._id.toString()
    );

    if (existingParticipant) {
      existingParticipant.joinedAt = new Date();
    } else {
      meeting.participants.push({ user: req.user._id });
    }

    await meeting.save();

    res.status(200).json({
      success: true,
      message: "Joined meeting",
      data: { meeting },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/meetings/history
 * @access  Private
 * Returns every meeting the logged-in user has hosted OR joined,
 * newest first — powers the "Meeting History" section of the Dashboard.
 */
const getMeetingHistory = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ host: req.user._id }, { "participants.user": req.user._id }],
    })
      .populate("host", "name email avatar")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: { meetings },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/meetings/:roomId
 * @access  Private + Admin
 * Deletes a meeting completely. Intended for admins who need to
 * remove a room from the system regardless of host/participant state.
 */
const deleteMeeting = async (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      res.status(403);
      throw new Error("Admin access required to delete meetings");
    }

    const meeting = await Meeting.findOne({ roomId: req.params.roomId });

    if (!meeting) {
      res.status(404);
      throw new Error("No meeting found with this room ID");
    }

    const io = req.app.get("io");
    if (io) {
      io.to(req.params.roomId).emit("meeting-deleted", {
        roomId: req.params.roomId,
        title: meeting.title,
      });
    }

    whiteboardManager.deleteBoard(req.params.roomId);
    roomManager.deleteRoom(req.params.roomId);
    await Meeting.deleteOne({ roomId: req.params.roomId });

    res.status(200).json({
      success: true,
      message: "Meeting deleted",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createMeeting,
  getMeetingByRoomId,
  joinMeeting,
  getMeetingHistory,
  deleteMeeting,
};
