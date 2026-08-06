// socket/whiteboardManager.js
// -----------------------------------------------------------------------
// Purpose: Keeps a per-room history of whiteboard strokes IN MEMORY,
// the same way roomManager.js tracks live participants. This lets a
// participant who joins partway through a session immediately see
// everything already drawn, instead of a blank board — the server
// replays the stored history to them once, right after they join.
//
// Deliberately NOT stored in MongoDB: like live call presence, "what's
// currently on the whiteboard" is ephemeral session state tied to a
// specific meeting room, not something that needs to outlive the
// meeting. If persistent whiteboards (saved across sessions) are ever
// wanted, that would be a deliberate new feature, not a natural
// extension of this.
// -----------------------------------------------------------------------

const boards = new Map(); // roomId -> array of stroke segments

// Safety cap: an extremely long-running session with constant drawing
// could otherwise grow this array unboundedly. Once a room's history
// passes this size, we drop the oldest segments — a acceptable
// trade-off (very old strokes fade from history) for bounded memory use.
const MAX_HISTORY_PER_ROOM = 5000;

const addSegment = (roomId, segment) => {
  if (!boards.has(roomId)) {
    boards.set(roomId, []);
  }
  const history = boards.get(roomId);
  history.push(segment);
  if (history.length > MAX_HISTORY_PER_ROOM) {
    history.splice(0, history.length - MAX_HISTORY_PER_ROOM);
  }
};

const getHistory = (roomId) => boards.get(roomId) || [];

const clearHistory = (roomId) => {
  boards.set(roomId, []);
};

/** Called once a room has no participants left, to free memory. */
const deleteBoard = (roomId) => {
  boards.delete(roomId);
};

module.exports = { addSegment, getHistory, clearHistory, deleteBoard };