// hooks/useScreenShare.js
// -----------------------------------------------------------------------
// Purpose: Manages screen-capture (getDisplayMedia) and swaps it in as
// the outgoing video track on every active WebRTC connection via the
// `replaceVideoTrack` function from useWebRTC.js — no renegotiation,
// no reconnect, just an instant swap for everyone already in the call.
//
// Also exposes `displayStream` — when screen sharing is active, the
// LOCAL video tile should preview the shared screen instead of the
// camera (matching Meet/Zoom's "you see what they see" behavior);
// MeetingRoom.jsx uses this to pick which stream to show in the local
// tile.
// -----------------------------------------------------------------------

import { useState, useRef, useCallback, useEffect } from "react";

export const useScreenShare = (replaceVideoTrack, cameraStream) => {
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [displayStream, setDisplayStream] = useState(null); // the screen's own MediaStream, for local preview
  const screenStreamRef = useRef(null);

  const stopScreenShare = useCallback(() => {
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current = null;

    // Hand control back to the camera's video track (if we still have
    // one) so remote peers instantly see the camera again.
    const cameraTrack = cameraStream?.getVideoTracks()[0];
    if (cameraTrack) {
      replaceVideoTrack(cameraTrack);
    }

    setDisplayStream(null);
    setIsScreenSharing(false);
  }, [replaceVideoTrack, cameraStream]);

  const startScreenShare = useCallback(async () => {
    try {
      // audio: true here would also try to capture system/tab audio
      // where the browser supports it (mainly Chrome, tab-sharing
      // only) — we keep it simple and video-only, since the user's
      // microphone (from cameraStream) keeps working independently
      // throughout the share.
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = screenStream.getVideoTracks()[0];

      screenStreamRef.current = screenStream;
      replaceVideoTrack(screenTrack);
      setDisplayStream(screenStream);
      setIsScreenSharing(true);

      // Fires when the user stops sharing via the BROWSER'S OWN native
      // "Stop sharing" control (the bar Chrome/Edge shows at the top
      // of the screen) rather than our in-app button — we need to
      // detect that and clean up exactly the same way.
      screenTrack.onended = () => {
        stopScreenShare();
      };
    } catch (err) {
      // NotAllowedError fires when the user cancels the "choose a
      // window/screen" picker dialog — that's a normal choice, not a
      // real error worth alarming anyone about.
      if (err.name !== "NotAllowedError") {
        console.error("Screen share failed:", err);
      }
    }
  }, [replaceVideoTrack, stopScreenShare]);

  // Safety net: if the component unmounts (user leaves the meeting)
  // while still screen sharing, make sure the capture is actually
  // stopped so the browser's "sharing this tab/screen" indicator
  // disappears — otherwise it can linger even after navigating away.
  useEffect(() => {
    return () => {
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { isScreenSharing, displayStream, startScreenShare, stopScreenShare };
};