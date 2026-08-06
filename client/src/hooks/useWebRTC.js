// hooks/useWebRTC.js
// -----------------------------------------------------------------------
// Purpose: This is Phase 5's useSocket.js, EXTENDED to also manage real
// WebRTC peer connections — one per remote participant — so actual
// camera/microphone media flows between browsers, not just presence
// events. Kept as a single hook (rather than splitting signaling and
// WebRTC into two separate hooks) because they share one socket
// connection and must stay tightly coordinated: a peer connection is
// created/destroyed in direct response to the same join/leave events
// that update the participants list.
//
// --- How the offer/answer handshake is coordinated (avoiding "glare") ---
// If both sides of a call independently tried to send an "offer" at
// the same time, the connection would fail (WebRTC only allows one
// offer/answer exchange at a time per pair). We avoid this with a
// simple, deterministic rule:
//   - When someone NEW joins, everyone ALREADY in the room initiates
//     an offer TO the newcomer (using the "user-joined" event, which
//     only existing participants receive).
//   - The newcomer only ever RESPONDS with answers (using the
//     "webrtc-offer" event) — it never initiates.
// This guarantees exactly one offer per pair, sent by exactly one side.
// -----------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";
import { createSocketConnection } from "../services/socket";

// Public STUN server (Google's) — lets browsers discover their own
// public IP/port so peers behind typical home routers/NAT can connect
// directly. NOTE: a STUN-only setup can fail behind stricter
// corporate/mobile-carrier NATs; production deployments typically add
// a TURN server (a relay of last resort) — that's a Phase 14
// deployment/infrastructure concern, out of scope for local dev/testing.
const ICE_SERVERS = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export const useWebRTC = (roomId, localStream) => {
  const socketRef = useRef(null);
  const peersRef = useRef(new Map()); // socketId -> RTCPeerConnection
  const localStreamRef = useRef(localStream);
  // Tracks whichever video track should currently be SENT to peers —
  // normally the camera's video track, but temporarily overridden to
  // the screen-capture track while screen sharing is active (Phase 8).
  // Keeping this as its own ref (rather than only relying on
  // localStream) means a brand-new peer connection created WHILE
  // screen sharing is already active (e.g. someone joins mid-share)
  // immediately gets the screen track too, not the camera.
  const activeVideoTrackRef = useRef(null);
  // Holds the CURRENT effect run's replaceVideoTrack implementation,
  // so the stable function returned by this hook (below) always
  // forwards to the latest one, even across roomId changes/reconnects.
  const replaceVideoTrackRef = useRef(() => {});

  const [participants, setParticipants] = useState([]); // [{ socketId, userId, name, avatar }]
  const [remoteStreams, setRemoteStreams] = useState({}); // { [socketId]: MediaStream }
  const [connectionError, setConnectionError] = useState("");

  // Keep a ref in sync with the latest localStream so peer-connection
  // creation (inside socket event handlers below) always uses whatever
  // stream is CURRENTLY available, without needing to tear down and
  // reconnect the whole socket every time the camera stream changes.
  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    // Only requires a room to join. IMPORTANT: we deliberately do NOT
    // wait for `localStream` here. If we did, a participant whose
    // camera/mic failed (denied permission, or — very commonly during
    // testing — a webcam already in use by another window/app) would
    // never even connect to the room at all, which would look like a
    // completely broken app instead of "joined without video", which
    // is how Meet/Zoom behave in the same situation.
    if (!roomId) return;

    const socket = createSocketConnection();
    socketRef.current = socket;

    /** Creates (or returns the existing) RTCPeerConnection for a peer. */
    const getOrCreatePeerConnection = (remoteSocketId) => {
      if (peersRef.current.has(remoteSocketId)) {
        return peersRef.current.get(remoteSocketId);
      }

      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Send our local audio track, and whichever video track is
      // currently active (camera, or screen-share if that's live) to
      // this peer. Both are added with the SAME `currentStream`
      // reference as their second argument — this groups them under
      // one stream id on the receiving end, so the remote peer's
      // `ontrack` handler gets both under a single MediaStream object
      // even though the video track might actually originate from a
      // completely different capture source (the screen, not the
      // camera) than `currentStream` itself.
      const currentStream = localStreamRef.current;
      if (currentStream) {
        const audioTrack = currentStream.getAudioTracks()[0];
        if (audioTrack) pc.addTrack(audioTrack, currentStream);

        const videoTrack = activeVideoTrackRef.current || currentStream.getVideoTracks()[0];
        if (videoTrack) pc.addTrack(videoTrack, currentStream);
      }

      // Whenever the browser discovers a new network path (ICE
      // candidate), forward it to the same peer via the signaling
      // server so their browser can try it too.
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("webrtc-ice-candidate", {
            to: remoteSocketId,
            candidate: event.candidate,
          });
        }
      };

      // Fires when the remote peer's media actually starts arriving —
      // this is the moment their video/audio becomes available to us.
      pc.ontrack = (event) => {
        setRemoteStreams((prev) => ({ ...prev, [remoteSocketId]: event.streams[0] }));
      };

      peersRef.current.set(remoteSocketId, pc);
      return pc;
    };

    const closePeerConnection = (remoteSocketId) => {
      const pc = peersRef.current.get(remoteSocketId);
      if (pc) {
        pc.close();
        peersRef.current.delete(remoteSocketId);
      }
      setRemoteStreams((prev) => {
        const next = { ...prev };
        delete next[remoteSocketId];
        return next;
      });
    };

    /**
     * Swaps the video track being sent to EVERY currently-connected
     * peer, without tearing down or renegotiating any connection —
     * `RTCRtpSender.replaceTrack()` does this seamlessly, which is
     * exactly what's needed for Screen Sharing (Phase 8): toggling
     * between camera and screen feels instant, with no reconnect
     * "blip" for anyone in the call.
     */
    const replaceVideoTrack = (newTrack) => {
      activeVideoTrackRef.current = newTrack;
      peersRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
        if (sender) sender.replaceTrack(newTrack);
      });
    };
    replaceVideoTrackRef.current = replaceVideoTrack;

    socket.on("connect_error", (err) => {
      setConnectionError(err.message || "Could not connect to the real-time server.");
    });

    socket.on("connect", () => {
      setConnectionError("");
      socket.emit("join-room", { roomId });
    });

    // We just joined — this is everyone ALREADY here. We do NOT
    // initiate offers to them (see file header) — we simply wait for
    // each of them to send us an offer via "webrtc-offer".
    socket.on("room-participants", (existingParticipants) => {
      setParticipants(existingParticipants);
    });

    // Someone NEW joined (we were already here) — WE initiate the
    // offer to them, per the glare-avoidance rule above.
    socket.on("user-joined", async (newParticipant) => {
      setParticipants((prev) => [...prev, newParticipant]);

      try {
        const pc = getOrCreatePeerConnection(newParticipant.socketId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("webrtc-offer", { to: newParticipant.socketId, offer });
      } catch (err) {
        console.error("Failed to create WebRTC offer:", err);
      }
    });

    // Received an offer from an existing participant (we're the
    // newcomer, or renegotiating) — respond with an answer.
    socket.on("webrtc-offer", async ({ from, offer }) => {
      try {
        const pc = getOrCreatePeerConnection(from);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit("webrtc-answer", { to: from, answer });
      } catch (err) {
        console.error("Failed to handle WebRTC offer:", err);
      }
    });

    // The peer we offered to has answered — complete the handshake.
    socket.on("webrtc-answer", async ({ from, answer }) => {
      try {
        const pc = peersRef.current.get(from);
        if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (err) {
        console.error("Failed to handle WebRTC answer:", err);
      }
    });

    // A new network path candidate arrived for an existing connection.
    socket.on("webrtc-ice-candidate", async ({ from, candidate }) => {
      try {
        const pc = peersRef.current.get(from);
        if (pc && candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (err) {
        console.error("Failed to add ICE candidate:", err);
      }
    });

    socket.on("user-left", ({ socketId }) => {
      setParticipants((prev) => prev.filter((p) => p.socketId !== socketId));
      closePeerConnection(socketId);
    });

    socket.connect();

    return () => {
      socket.emit("leave-room", { roomId });
      socket.disconnect();
      socketRef.current = null;

      // Close every peer connection so the browser fully releases
      // each one instead of leaving dangling RTCPeerConnection objects.
      peersRef.current.forEach((pc) => pc.close());
      peersRef.current.clear();
      setRemoteStreams({});
    };
  }, [roomId]);

  // Stable across re-renders (doesn't change identity), always
  // forwards to whatever the current effect run's real implementation
  // is — safe to pass down as a prop/dependency without causing
  // unnecessary re-runs elsewhere.
 const replaceVideoTrack = (newTrack) => replaceVideoTrackRef.current(newTrack);

  // Exposing the raw socket lets other room features (Whiteboard in
  // Phase 9, Chat in Phase 10) piggyback on this SAME connection
  // instead of each opening its own — one authenticated connection
  // per participant, carrying presence, WebRTC signaling, whiteboard
  // strokes, and chat messages together.
  return {
    participants,
    remoteStreams,
    connectionError,
    replaceVideoTrack,
    socket: socketRef.current,
  };
};