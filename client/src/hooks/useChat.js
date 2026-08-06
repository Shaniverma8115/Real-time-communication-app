// hooks/useChat.js
// -----------------------------------------------------------------------
// Purpose: Manages live chat state for the meeting room — message
// history, sending, and typing indicators — over the SAME socket
// connection used for presence/WebRTC/whiteboard (passed in as a
// prop, from useWebRTC).
//
// Kept as its own hook (rather than living inside ChatPanel.jsx)
// because it needs to listen for incoming messages EVEN WHILE the
// chat panel is closed, so we can track an unread-message count and
// show a badge on the Chat button — a component only mounted while
// its panel is open couldn't do that.
//
// --- Message delivery model ---
// Unlike whiteboard strokes (drawn optimistically, never echoed back
// to the sender), the server echoes chat messages back to EVERYONE
// including the sender (see socket/index.js) — so this hook does NOT
// optimistically add your own message locally; it waits for the
// server's confirmed copy, same as everyone else's messages. This
// keeps timestamps and message IDs consistent for all participants.
// -----------------------------------------------------------------------

import { useState, useEffect, useRef, useCallback } from "react";

// How long with no further typing before we tell everyone else we
// stopped — matches the common "typing..." indicator UX elsewhere.
const TYPING_TIMEOUT_MS = 2000;

export const useChat = (socket) => {
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]); // [{ socketId, name }]
  const [unreadCount, setUnreadCount] = useState(0);

  // Tracks whether the chat panel is currently visible, WITHOUT
  // causing this hook's socket-listener effect to re-run every time
  // the panel opens/closes (that effect only depends on `socket`) —
  // a ref is the right tool for "latest value, read inside a callback
  // that shouldn't itself trigger re-subscription."
  const isPanelOpenRef = useRef(false);
  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (!socket) return;

    const handleHistory = (history) => setMessages(history);

    const handleMessage = (message) => {
      setMessages((prev) => [...prev, message]);
      if (!isPanelOpenRef.current) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleUserTyping = ({ socketId, name }) => {
      setTypingUsers((prev) =>
        prev.some((u) => u.socketId === socketId) ? prev : [...prev, { socketId, name }]
      );
    };

    const handleUserStoppedTyping = ({ socketId }) => {
      setTypingUsers((prev) => prev.filter((u) => u.socketId !== socketId));
    };

    socket.on("chat-history", handleHistory);
    socket.on("chat-message", handleMessage);
    socket.on("user-typing", handleUserTyping);
    socket.on("user-stopped-typing", handleUserStoppedTyping);

    return () => {
      socket.off("chat-history", handleHistory);
      socket.off("chat-message", handleMessage);
      socket.off("user-typing", handleUserTyping);
      socket.off("user-stopped-typing", handleUserStoppedTyping);
      clearTimeout(typingTimeoutRef.current);
    };
  }, [socket]);

  const sendMessage = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed || !socket) return;
      socket.emit("chat-message", { text: trimmed });

      // Sending a message implies you've stopped typing — clear the
      // indicator immediately instead of waiting for the timeout.
      if (isTypingRef.current) {
        socket.emit("typing-stop");
        isTypingRef.current = false;
      }
      clearTimeout(typingTimeoutRef.current);
    },
    [socket]
  );

  /**
   * Called on every keystroke in the message input. Only emits
   * "typing-start" on the FIRST keystroke of a burst (not every
   * single one — that would spam the server/network), then resets a
   * timer that fires "typing-stop" after a pause.
   */
  const notifyTyping = useCallback(() => {
    if (!socket) return;

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      socket.emit("typing-start");
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      socket.emit("typing-stop");
    }, TYPING_TIMEOUT_MS);
  }, [socket]);

  /** Called when the chat panel opens — clears the unread badge. */
  const markAsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  const setPanelOpen = useCallback((isOpen) => {
    isPanelOpenRef.current = isOpen;
  }, []);

  return {
    messages,
    typingUsers,
    unreadCount,
    sendMessage,
    notifyTyping,
    markAsRead,
    setPanelOpen,
  };
};