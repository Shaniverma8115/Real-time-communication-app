// hooks/useMediaStream.js
// -----------------------------------------------------------------------
// Purpose: Encapsulates all browser MediaDevices (getUserMedia) logic
// for the local participant's camera + microphone. Used by
// MeetingRoom.jsx. Kept as its own hook so this same logic can later
// be reused by the WebRTC peer-connection code in Phase 6 without
// duplicating stream-acquisition/toggle logic.
//
// Exposes:
//   stream        - the raw MediaStream (or null while loading/denied)
//   isCameraOn    - boolean
//   isMicOn       - boolean
//   toggleCamera  - enables/disables the video track (no re-negotiation
//                   needed later since we don't stop the track, just
//                   flip `.enabled` — this matters in Phase 6 so peers
//                   don't need a full renegotiation on every toggle)
//   toggleMic     - same idea for the audio track
//   error         - set if the browser denies camera/mic permission
// -----------------------------------------------------------------------

import { useState, useEffect, useRef, useCallback } from "react";

export const useMediaStream = () => {
  const [stream, setStream] = useState(null);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [error, setError] = useState("");
  const streamRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const startMedia = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (cancelled) {
          // Component unmounted before permission was granted —
          // immediately stop the tracks so the camera light turns off.
          mediaStream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = mediaStream;
        setStream(mediaStream);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.name === "NotAllowedError"
              ? "Camera/microphone access was denied. Please allow access in your browser settings."
              : "Could not access camera/microphone."
          );
        }
      }
    };

    startMedia();

    // Cleanup: always stop every track when leaving the room, so the
    // browser's camera/mic indicator turns off and hardware is freed.
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const toggleCamera = useCallback(() => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (!videoTrack) return;
    videoTrack.enabled = !videoTrack.enabled;
    setIsCameraOn(videoTrack.enabled);
  }, []);

  const toggleMic = useCallback(() => {
    if (!streamRef.current) return;
    const audioTrack = streamRef.current.getAudioTracks()[0];
    if (!audioTrack) return;
    audioTrack.enabled = !audioTrack.enabled;
    setIsMicOn(audioTrack.enabled);
  }, []);

  return { stream, isCameraOn, isMicOn, toggleCamera, toggleMic, error };
};
