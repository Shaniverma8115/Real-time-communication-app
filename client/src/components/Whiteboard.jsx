// components/Whiteboard.jsx
// -----------------------------------------------------------------------
// Purpose: A real-time collaborative whiteboard. Draws to an HTML
// <canvas>, and syncs every stroke to everyone else in the room over
// the SAME socket connection used for presence/WebRTC signaling
// (passed in as a prop from MeetingRoom.jsx, which gets it from
// useWebRTC — see that hook's comment on why one shared connection is
// used for everything).
//
// --- How sync works ---
// Locally, we draw immediately on mouse/touch move for zero-latency
// feedback. Each small line segment (from the last point to the
// current point) is ALSO emitted to the server as "whiteboard-draw",
// which relays it to everyone else in the room. Remote segments
// arriving via the same event are drawn locally too, but WITHOUT
// re-emitting them (that would create an infinite broadcast loop).
// -----------------------------------------------------------------------

import { useRef, useEffect, useState, useCallback } from "react";
import { X, Eraser, Trash2 } from "lucide-react";

// Fixed internal drawing resolution. The canvas is displayed at
// whatever size CSS gives it, but coordinates are always translated
// into this fixed coordinate space (see getCanvasPoint) — this keeps
// strokes aligned correctly across participants even if their browser
// windows are different sizes.
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;

const COLORS = ["#1e293b", "#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"];

const Whiteboard = ({ socket, onClose }) => {
  const canvasRef = useRef(null);
  const ctxRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });

  const [color, setColor] = useState(COLORS[0]);
  const [isErasing, setIsErasing] = useState(false);
  const lineWidth = isErasing ? 24 : 3;

  /** Draws one segment (a short line) onto the canvas. */
  const drawSegment = useCallback((segment) => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.strokeStyle = segment.isEraser ? "#ffffff" : segment.color;
    ctx.lineWidth = segment.lineWidth;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(segment.x0, segment.y0);
    ctx.lineTo(segment.x1, segment.y1);
    ctx.stroke();
  }, []);

  // Set up the canvas's 2D context once, and wire up socket listeners
  // for remote strokes / clears / history replay.
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctxRef.current = ctx;

    if (!socket) return;

    // Sent once, right when we open the board (or join the room) —
    // replays everything already drawn so far by anyone in this
    // session, so late joiners don't see a blank board.
    const handleHistory = (segments) => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      segments.forEach(drawSegment);
    };

    const handleRemoteDraw = (segment) => drawSegment(segment);

    const handleRemoteClear = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    };

    socket.on("whiteboard-history", handleHistory);
    socket.on("whiteboard-draw", handleRemoteDraw);
    socket.on("whiteboard-clear", handleRemoteClear);

    return () => {
      socket.off("whiteboard-history", handleHistory);
      socket.off("whiteboard-draw", handleRemoteDraw);
      socket.off("whiteboard-clear", handleRemoteClear);
    };
  }, [socket, drawSegment]);

  /** Converts a mouse/touch client position into canvas-space coordinates. */
  const getCanvasPoint = (clientX, clientY) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  };

  const handlePointerDown = (e) => {
    isDrawingRef.current = true;
    const point = getCanvasPoint(e.clientX, e.clientY);
    lastPointRef.current = point;
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    const point = getCanvasPoint(e.clientX, e.clientY);
    const segment = {
      x0: lastPointRef.current.x,
      y0: lastPointRef.current.y,
      x1: point.x,
      y1: point.y,
      color,
      lineWidth,
      isEraser: isErasing,
    };

    drawSegment(segment); // draw locally immediately, zero latency
    socket?.emit("whiteboard-draw", segment); // sync to everyone else

    lastPointRef.current = point;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const handleClear = () => {
    const ctx = ctxRef.current;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    socket?.emit("whiteboard-clear");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => {
                  setColor(c);
                  setIsErasing(false);
                }}
                aria-label={`Color ${c}`}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  !isErasing && color === c ? "border-slate-800 scale-110" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}

            <button
              onClick={() => setIsErasing((prev) => !prev)}
              title="Eraser"
              className={`h-8 w-8 rounded-full flex items-center justify-center transition ${
                isErasing ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              <Eraser size={16} />
            </button>

            <button
              onClick={handleClear}
              title="Clear canvas"
              className="h-8 w-8 rounded-full flex items-center justify-center bg-slate-100 text-slate-600 hover:bg-red-100 hover:text-red-600 transition"
            >
              <Trash2 size={16} />
            </button>
          </div>

          <button
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
            title="Close whiteboard"
          >
            <X size={18} />
          </button>
        </div>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          className="w-full h-auto cursor-crosshair touch-none"
          style={{ aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}` }}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
        />
      </div>
    </div>
  );
};

export default Whiteboard;