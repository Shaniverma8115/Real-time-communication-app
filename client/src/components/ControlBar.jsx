// components/ControlBar.jsx
// -----------------------------------------------------------------------
// Purpose: The bottom toolbar in the meeting room — mic/camera toggles,
// Screen Share, Whiteboard, and Chat are all fully functional, plus a
// working Leave button.
// -----------------------------------------------------------------------

import { Mic, MicOff, Video, VideoOff, PhoneOff, ScreenShare, ScreenShareOff, MessageSquare, PenTool } from "lucide-react";

const ControlButton = ({
  onClick,
  active,
  activeColor = "bg-slate-700",
  inactiveColor = "bg-red-600",
  children,
  label,
  disabled,
  badge,
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    className={`relative h-12 w-12 rounded-full flex items-center justify-center transition disabled:opacity-30 disabled:cursor-not-allowed ${
      active ? activeColor : inactiveColor
    } text-white hover:opacity-90`}
  >
    {children}
    {badge > 0 && (
      <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-slate-900">
        {badge > 9 ? "9+" : badge}
      </span>
    )}
  </button>
);

const ControlBar = ({
  isMicOn,
  isCameraOn,
  onToggleMic,
  onToggleCamera,
  isScreenSharing,
  onToggleScreenShare,
  isWhiteboardOpen,
  onToggleWhiteboard,
  isChatOpen,
  onToggleChat,
  unreadChatCount,
  onLeave,
}) => {
  return (
    <div className="flex items-center justify-center gap-3 bg-slate-900 py-4 rounded-2xl">
      <ControlButton onClick={onToggleMic} active={isMicOn} label={isMicOn ? "Mute" : "Unmute"}>
        {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
      </ControlButton>

      <ControlButton
        onClick={onToggleCamera}
        active={isCameraOn}
        label={isCameraOn ? "Turn off camera" : "Turn on camera"}
      >
        {isCameraOn ? <Video size={20} /> : <VideoOff size={20} />}
      </ControlButton>

      <ControlButton
        onClick={onToggleScreenShare}
        active={isScreenSharing}
        activeColor="bg-indigo-600"
        inactiveColor="bg-slate-700"
        label={isScreenSharing ? "Stop sharing" : "Share screen"}
      >
        {isScreenSharing ? <ScreenShareOff size={20} /> : <ScreenShare size={20} />}
      </ControlButton>

      <ControlButton
        onClick={onToggleWhiteboard}
        active={isWhiteboardOpen}
        activeColor="bg-indigo-600"
        inactiveColor="bg-slate-700"
        label={isWhiteboardOpen ? "Close whiteboard" : "Open whiteboard"}
      >
        <PenTool size={20} />
      </ControlButton>

      <ControlButton
        onClick={onToggleChat}
        active={isChatOpen}
        activeColor="bg-indigo-600"
        inactiveColor="bg-slate-700"
        label={isChatOpen ? "Close chat" : "Open chat"}
        badge={unreadChatCount}
      >
        <MessageSquare size={20} />
      </ControlButton>

      <ControlButton onClick={onLeave} active={false} label="Leave call">
        <PhoneOff size={20} />
      </ControlButton>
    </div>
  );
};

export default ControlBar;