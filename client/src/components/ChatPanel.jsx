// components/ChatPanel.jsx
// -----------------------------------------------------------------------
// Purpose: The live chat side panel. Purely presentational + input
// handling — all real state (messages, typing, unread count) lives in
// useChat.js so it persists even while this panel is closed/unmounted.
// -----------------------------------------------------------------------

import { useState, useEffect, useRef } from "react";
import { X, Send } from "lucide-react";

const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const ChatPanel = ({ messages, typingUsers, currentUserId, onSend, onTyping, onClose }) => {
  const [draft, setDraft] = useState("");
  const bottomRef = useRef(null);

  // Auto-scroll to the newest message whenever the list changes —
  // matches the expected behavior of every chat app (Slack, WhatsApp,
  // Meet's chat, etc.): you should never have to scroll manually to
  // see a message that just arrived while you're already at the bottom.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSend(draft);
    setDraft("");
  };

  const handleChange = (e) => {
    setDraft(e.target.value);
    onTyping();
  };

  // Enter sends the message; Shift+Enter inserts a newline — the
  // standard convention across chat apps.
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="fixed right-4 top-20 bottom-28 w-full max-w-sm bg-white rounded-2xl shadow-xl border border-slate-200 flex flex-col z-40">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 shrink-0">
        <h2 className="font-semibold text-slate-800 text-sm">Chat</h2>
        <button
          onClick={onClose}
          className="h-7 w-7 rounded-full flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
          title="Close chat"
        >
          <X size={16} />
        </button>
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-xs text-slate-400 text-center mt-6">
            No messages yet — say hello!
          </p>
        )}

        {messages.map((msg) => {
          const isOwn = msg.userId === currentUserId;
          return (
            <div key={msg.id} className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
              {!isOwn && (
                <span className="text-xs font-medium text-slate-500 mb-0.5">{msg.name}</span>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words ${
                  isOwn
                    ? "bg-indigo-600 text-white rounded-br-sm"
                    : "bg-slate-100 text-slate-800 rounded-bl-sm"
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5">
                {formatTime(msg.timestamp)}
              </span>
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <p className="text-xs text-slate-400 italic">
            {typingUsers.map((u) => u.name).join(", ")}{" "}
            {typingUsers.length === 1 ? "is" : "are"} typing...
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-slate-200 flex items-end gap-2 shrink-0">
        <textarea
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 max-h-24"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="h-9 w-9 shrink-0 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white flex items-center justify-center transition"
          title="Send"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};

export default ChatPanel;