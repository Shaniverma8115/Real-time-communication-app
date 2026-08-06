// socket/roomManager.js
// -----------------------------------------------------------------------
// Purpose: Tracks which sockets are currently in which meeting rooms,
// entirely IN MEMORY (not in MongoDB). This is deliberate: "who is
// live in a call right now" is ephemeral, real-time state — it resets
// naturally if the server restarts, which is correct behavior (nobody
// is actually still connected after a restart anyway). Historical
// "who has ever joined" data lives in MongoDB via the Meeting model
// (see controllers/meetingController.js) — the two are different
// concerns on purpose.
//
// Data shape: Map<roomId, Map<socketId, { userId, name, avatar }>>
// A nested Map (rather than an array) makes add/remove/lookup by
// socketId O(1) instead of O(n), which matters once rooms have many
// participants.
// -----------------------------------------------------------------------

const rooms = new Map();

/** Adds a participant to a room, creating the room entry if needed. */
const addParticipant = (roomId, socketId, participant) => {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, new Map());
  }
  rooms.get(roomId).set(socketId, participant);
};

/** Removes a participant from a room; cleans up the room entry if now empty. */
const removeParticipant = (roomId, socketId) => {
  const room = rooms.get(roomId);
  if (!room) return;
  room.delete(socketId);
  if (room.size === 0) {
    rooms.delete(roomId);
  }
};

/** Returns an array of [socketId, participant] pairs for everyone in a room. */
const getParticipants = (roomId) => {
  const room = rooms.get(roomId);
  return room ? Array.from(room.entries()) : [];
};

/**
 * Finds which room a given socket is in and removes it from there.
 * Used on "disconnect", where we don't already know the roomId (the
 * socket didn't tell us it was leaving — it just dropped).
 * Returns the roomId it was removed from, or null if it wasn't in any.
 */
const removeSocketFromAllRooms = (socketId) => {
  for (const [roomId, participants] of rooms.entries()) {
    if (participants.has(socketId)) {
      removeParticipant(roomId, socketId);
      return roomId;
    }
  }
  return null;
};

/** Removes every tracked socket from a room and deletes the room entry. */
const deleteRoom = (roomId) => {
  rooms.delete(roomId);
};

module.exports = {
  addParticipant,
  removeParticipant,
  getParticipants,
  removeSocketFromAllRooms,
  deleteRoom,
};
