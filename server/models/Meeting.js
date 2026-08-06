// models/Meeting.js
// -----------------------------------------------------------------------
// Purpose: Represents a single meeting room. Created when a user clicks
// "Create Meeting" on the Dashboard. Tracks who hosted it and everyone
// who has ever joined, so we can show "Meeting History" for both hosts
// and participants.
//
// Note: this model only tracks the *room itself* (metadata). Live
// call state (who's currently connected, video/audio streams) is
// handled entirely in-memory by Socket.io starting Phase 5 — it is
// NOT persisted here, since that's ephemeral, not historical data.
// -----------------------------------------------------------------------

const mongoose = require("mongoose");

const meetingSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: "Untitled Meeting",
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Every user who has ever joined this room (host included), each
    // with the timestamp of their most recent join — powers the
    // "Meeting History" list for participants, not just hosts.
    participants: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ["scheduled", "active", "ended"],
      default: "scheduled",
    },
    endedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Meeting", meetingSchema);
