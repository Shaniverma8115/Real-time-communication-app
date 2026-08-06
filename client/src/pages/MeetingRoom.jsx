// pages/MeetingRoom.jsx
// -----------------------------------------------------------------------
// Purpose: The actual meeting room screen.
//   Phase 4: video grid layout + working local camera/mic.
//   Phase 5: Socket.io signaling + live presence (join/leave detection).
//   Phase 6: real WebRTC peer connections between participants.
//   Phase 7: dynamic grid layout for multi-user calls.
//   Phase 8: Screen Sharing.
//   Phase 9: Whiteboard.
//   Phase 10 (this update): Live Chat — real-time messaging, typing
//     indicators, auto-scroll, and an unread-count badge on the Chat
//     button, all over the same shared socket connection.
// -----------------------------------------------------------------------

import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import VideoTile from "../components/VideoTile";
import ControlBar from "../components/ControlBar";
import Whiteboard from "../components/Whiteboard";
import ChatPanel from "../components/ChatPanel";
import { useAuth } from "../hooks/useAuth";
import { useMediaStream } from "../hooks/useMediaStream";
import { useWebRTC } from "../hooks/useWebRTC";
import { useScreenShare } from "../hooks/useScreenShare";
import { useChat } from "../hooks/useChat";
import { getGridClasses } from "../utils/gridLayout";
import * as meetingService from "../services/meetingService";

const MeetingRoom = () => {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [meeting, setMeeting] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const { stream, isCameraOn, isMicOn, toggleCamera, toggleMic, error: mediaError } =
    useMediaStream();

  const { participants, remoteStreams, connectionError, replaceVideoTrack, socket } = useWebRTC(
    meeting ? roomId : null,
    stream
  );

  const { isScreenSharing, displayStream, startScreenShare, stopScreenShare } =
    useScreenShare(replaceVideoTrack, stream);

  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);

  // Live Chat (Phase 10): kept mounted at the page level (not inside
  // ChatPanel) so unread messages are still counted even while the
  // panel is closed.
  const { messages, typingUsers, unreadCount, sendMessage, notifyTyping, markAsRead, setPanelOpen } =
    useChat(socket);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const enterRoom = async () => {
      try {
        const joined = await meetingService.joinMeeting(roomId);
        setMeeting(joined);
      } catch (err) {
        setError(err.response?.data?.message || "Could not join this meeting.");
      } finally {
        setLoading(false);
      }
    };
    enterRoom();
  }, [roomId]);

  const handleLeave = () => {
    navigate("/dashboard");
  };

  const handleToggleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  };

  const handleToggleChat = () => {
    const nextOpen = !isChatOpen;
    setIsChatOpen(nextOpen);
    setPanelOpen(nextOpen);
    if (nextOpen) markAsRead();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-400">Joining meeting...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="max-w-md mx-auto px-4 py-16 text-center bg-white border border-red-200 rounded-2xl mt-10">
          <p className="text-red-600 mb-4">{error}</p>
          <Link to="/dashboard" className="text-indigo-600 font-medium hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const liveCount = participants.length + 1;

  const showScaleWarning = liveCount > 6;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between shrink-0">
        <div>
          <p className="font-semibold text-slate-800 text-sm">{meeting.title}</p>
          <p className="text-xs text-slate-400 font-mono">{meeting.roomId}</p>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          {liveCount} in call now
        </span>
      </div>

      <div className="flex-1 p-4 sm:p-6 flex flex-col gap-4">
        {mediaError && (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
            {mediaError}
          </div>
        )}
        {connectionError && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            Real-time connection issue: {connectionError}
          </div>
        )}
        {showScaleWarning && (
          <div className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
            {liveCount} people are in this call. Call quality may degrade with
            large groups on this direct-connection setup.
          </div>
        )}

        <div className={`flex-1 grid ${getGridClasses(liveCount)} gap-4 content-start`}>
          <VideoTile
            stream={isScreenSharing ? displayStream : stream}
            name={user?.name}
            isCameraOn={isScreenSharing ? true : isCameraOn}
            isMicOn={isMicOn}
            isLocal
            mirror={!isScreenSharing}
          />

          {participants.map((p) => {
            const remoteStream = remoteStreams[p.socketId];
            return (
              <VideoTile
                key={p.socketId}
                stream={remoteStream || null}
                name={p.name}
                isCameraOn={Boolean(remoteStream)}
                isMicOn={true}
                isLocal={false}
              />
            );
          })}

          {participants.length === 0 && (
            <div className="bg-white border-2 border-dashed border-slate-300 rounded-xl aspect-video flex items-center justify-center text-center p-4">
              <p className="text-xs text-slate-400">
                Waiting for others to join — share the room ID above.
              </p>
            </div>
          )}
        </div>

        <div className="max-w-md mx-auto w-full">
          <ControlBar
            isMicOn={isMicOn}
            isCameraOn={isCameraOn}
            onToggleMic={toggleMic}
            onToggleCamera={toggleCamera}
            isScreenSharing={isScreenSharing}
            onToggleScreenShare={handleToggleScreenShare}
            isWhiteboardOpen={isWhiteboardOpen}
            onToggleWhiteboard={() => setIsWhiteboardOpen((prev) => !prev)}
            isChatOpen={isChatOpen}
            onToggleChat={handleToggleChat}
            unreadChatCount={unreadCount}
            onLeave={handleLeave}
          />
        </div>
      </div>

      {isWhiteboardOpen && (
        <Whiteboard socket={socket} onClose={() => setIsWhiteboardOpen(false)} />
      )}

      {isChatOpen && (
        <ChatPanel
          messages={messages}
          typingUsers={typingUsers}
          currentUserId={user?.id}
          onSend={sendMessage}
          onTyping={notifyTyping}
          onClose={handleToggleChat}
        />
      )}
    </div>
  );
};

export default MeetingRoom;