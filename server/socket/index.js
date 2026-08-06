// socket/index.js
// -----------------------------------------------------------------------
// Purpose: Central place where all Socket.io event listeners are
// registered. server.js creates the `io` instance and passes it here.
//
// Phase 5 responsibilities:
//   - Authenticate every socket connection (JWT, via socketAuthMiddleware)
//   - Let clients join/leave meeting "rooms" (Socket.io's built-in room
//     feature, keyed by our roomId)
//   - Track who's currently in each room (roomManager.js, in-memory)
//   - Notify existing participants when someone joins/leaves
//   - Relay WebRTC signaling messages (offer/answer/ICE candidates)
//     between specific peers — the actual WebRTC connection logic
//     itself is built in Phase 6, but the relay/transport layer for it
//     belongs here since it's pure Socket.io plumbing.
// -----------------------------------------------------------------------

const socketAuthMiddleware = require("../middleware/socketAuthMiddleware");
const roomManager = require("./roomManager");
const whiteboardManager = require("./whiteboardManager");

const initSocket = (io) => {
  // Runs once per new connection, BEFORE the "connection" event fires.
  // If it calls next(error), Socket.io rejects the connection entirely.
  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id} (user: ${socket.user.name})`);

    /**
     * Client -> Server: "join-room"
     * Payload: { roomId: string }
     *
     * 1. Joins the Socket.io room (so io.to(roomId).emit(...) reaches
     *    everyone in it).
     * 2. Sends the NEW participant a list of everyone already there,
     *    so their client can render existing participants immediately.
     * 3. Registers the new participant in roomManager.
     * 4. Broadcasts "user-joined" to everyone ELSE already in the room.
     */
    socket.on("join-room", ({ roomId }) => {
      if (!roomId) return;

      const participant = {
        userId: socket.user._id.toString(),
        name: socket.user.name,
        avatar: socket.user.avatar,
      };

      // Step 2: snapshot existing participants BEFORE adding this one,
      // so the new joiner doesn't see themselves in their own list.
      const existingParticipants = roomManager
        .getParticipants(roomId)
        .map(([socketId, p]) => ({ socketId, ...p }));

      socket.join(roomId);
      socket.data.roomId = roomId; // remembered for cleanup on disconnect

      roomManager.addParticipant(roomId, socket.id, participant);

      socket.emit("room-participants", existingParticipants);

      // Replay everything already drawn on this room's whiteboard so
      // a participant joining mid-session sees the current board
      // state immediately, not a blank canvas (Phase 9).
      socket.emit("whiteboard-history", whiteboardManager.getHistory(roomId));

      socket.to(roomId).emit("user-joined", {
        socketId: socket.id,
        ...participant,
      });
    });

    /**
     * Client -> Server: "leave-room"
     * Explicit leave (user clicked "Leave call"). Disconnect also
     * handles this as a fallback (e.g. tab closed, network drop).
     */
    socket.on("leave-room", ({ roomId }) => {
      if (!roomId) return;
      handleLeave(socket, roomId);
    });

    // --- WebRTC signaling relay (used starting Phase 6) ---
    // These events don't interpret the payload at all — they just
    // forward it to the intended peer via their socket ID. The actual
    // RTCPeerConnection / offer-answer logic lives entirely on the
    // client in Phase 6; the server only acts as a message pipe,
    // which is the standard WebRTC signaling-server pattern.

    socket.on("webrtc-offer", ({ to, offer }) => {
      io.to(to).emit("webrtc-offer", { from: socket.id, offer });
    });

    socket.on("webrtc-answer", ({ to, answer }) => {
      io.to(to).emit("webrtc-answer", { from: socket.id, answer });
    });

    socket.on("webrtc-ice-candidate", ({ to, candidate }) => {
      io.to(to).emit("webrtc-ice-candidate", { from: socket.id, candidate });
    });

    // --- Whiteboard sync (Phase 9) ---
    // "Draw" and "clear" both work the same way: apply it to this
    // room's stored history (whiteboardManager), then relay it to
    // everyone else currently in the room. We do NOT echo it back to
    // the sender — their own client already drew it locally the
    // instant they moved the pen, for zero-latency responsiveness.

    socket.on("whiteboard-draw", (segment) => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      whiteboardManager.addSegment(roomId, segment);
      socket.to(roomId).emit("whiteboard-draw", segment);
    });

    socket.on("whiteboard-clear", () => {
      const roomId = socket.data.roomId;
      if (!roomId) return;
      whiteboardManager.clearHistory(roomId);
      socket.to(roomId).emit("whiteboard-clear");
    });

    /**
     * Fires when a socket disconnects for ANY reason (explicit leave
     * already handled above, tab closed, network dropped, etc.).
     */
    socket.on("disconnect", () => {
      const roomId = socket.data.roomId || roomManager.removeSocketFromAllRooms(socket.id);
      if (roomId) {
        roomManager.removeParticipant(roomId, socket.id);
        socket.to(roomId).emit("user-left", { socketId: socket.id });

        // Once the last person leaves a room, its whiteboard history
        // is no longer reachable by anyone — free that memory too.
        if (roomManager.getParticipants(roomId).length === 0) {
          whiteboardManager.deleteBoard(roomId);
        }
      }
      console.log(`Socket disconnected: ${socket.id} (user: ${socket.user.name})`);
    });
  });
};

/** Shared logic for both the explicit "leave-room" event and disconnect. */
function handleLeave(socket, roomId) {
  socket.leave(roomId);
  roomManager.removeParticipant(roomId, socket.id);
  socket.to(roomId).emit("user-left", { socketId: socket.id });
  socket.data.roomId = null;

 if (roomManager.getParticipants(roomId).length === 0) {
    whiteboardManager.deleteBoard(roomId);
    chatManager.deleteHistory(roomId);
  }
}

module.exports = initSocket;