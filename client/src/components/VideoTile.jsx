// components/VideoTile.jsx
// -----------------------------------------------------------------------
// Purpose: Renders a single participant's video feed inside the meeting
// grid. If the camera is off (or no stream yet), shows an avatar
// initial instead of a blank/frozen video element. Reused for the
// local user, remote participants, and screen shares (Phase 8) — the
// `mirror` prop controls whether it's flipped like a selfie camera or
// shown as-is (screens should never be mirrored).
// -----------------------------------------------------------------------

import { useEffect, useRef } from "react";
import { MicOff } from "lucide-react";

const VideoTile = ({ stream, name, isCameraOn, isMicOn, isLocal, mirror = true }) => {
  const videoRef = useRef(null);

  // IMPORTANT: this effect must re-run whenever the <video> element
  // could have been freshly mounted, not just when `stream` changes.
  // Keeping the <video> tag ALWAYS in the DOM (see render below, using
  // CSS to hide it instead of conditionally unmounting it) means this
  // effect only needs to run once per actual stream change — but we
  // also defensively re-assign it here every time in case the browser
  // ever clears srcObject on its own (some browsers do, e.g. after a
  // device change).
  useEffect(() => {
    const videoEl = videoRef.current;
    if (videoEl && stream) {
      videoEl.srcObject = stream;
      // Some browsers require an explicit play() call after assigning
      // srcObject programmatically, even with the `autoPlay` attribute.
      videoEl.play().catch(() => {
        // Autoplay can be blocked before any user interaction on some
        // browsers; muted local video is normally exempt, but we
        // swallow the rejection here rather than crash the app.
      });
    }
  }, [stream]);

  const initial = name?.charAt(0)?.toUpperCase() || "?";
  const showVideo = Boolean(stream) && isCameraOn;

  return (
    <div className="relative bg-slate-800 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
      {/* The <video> element is ALWAYS rendered (never conditionally
          unmounted) so `videoRef.current` stays the same DOM node and
          `srcObject` never has to be re-attached to a brand-new
          element. We just hide it with CSS when the camera is off. */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        className={`w-full h-full object-cover ${isLocal && mirror ? "scale-x-[-1]" : ""} ${
          showVideo ? "block" : "hidden"
        }`}
      />

      {!showVideo && (
        <div className="h-16 w-16 rounded-full bg-indigo-600 text-white flex items-center justify-center text-2xl font-semibold">
          {initial}
        </div>
      )}

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/50 rounded-lg px-2 py-1">
        <span className="text-white text-xs font-medium">
          {name} {isLocal && "(You)"}
        </span>
        {!isMicOn && <MicOff size={12} className="text-red-400" />}
      </div>
    </div>
  );
};

export default VideoTile;