// pages/Dashboard.jsx
// -----------------------------------------------------------------------
// Purpose: Main landing page after login. Lets the user:
//   - Create a new meeting (generates a room ID, navigates straight in)
//   - Join an existing meeting by entering a room ID
//   - See their meeting history (hosted + joined), with a "Rejoin" action
//
// Note: navigating to /meeting/:roomId currently lands on a placeholder
// MeetingRoom page — the real video call UI is built in Phase 4-6.
// -----------------------------------------------------------------------

import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Navbar from "../components/Navbar";
import MeetingCard from "../components/MeetingCard";
import * as meetingService from "../services/meetingService";

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [meetingTitle, setMeetingTitle] = useState("");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState("");
  const [error, setError] = useState("");

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const meetingCount = history.length;
  const activeCount = history.filter((meeting) => meeting.status !== "ended").length;

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const meetings = await meetingService.getMeetingHistory();
      setHistory(meetings);
    } catch {
      // Non-critical if this fails — dashboard is still usable for
      // creating/joining meetings, so we don't block the whole page.
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const meeting = await meetingService.createMeeting(meetingTitle);
      navigate(`/meeting/${meeting.roomId}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create meeting.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinMeeting = async (e) => {
    e.preventDefault();
    setError("");
    if (!joinRoomId.trim()) return;
    setJoining(true);
    try {
      // Validate the room exists before navigating in, so the user
      // gets a clear error instead of an empty/broken page.
      await meetingService.getMeetingByRoomId(joinRoomId.trim());
      navigate(`/meeting/${joinRoomId.trim()}`);
    } catch (err) {
      setError(err.response?.data?.message || "Meeting not found.");
    } finally {
      setJoining(false);
    }
  };


  const handleDeleteMeeting = async (roomId) => {
    setError("");
    setDeletingRoomId(roomId);
    try {
      await meetingService.deleteMeeting(roomId);
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete meeting.");
    } finally {
      setDeletingRoomId("");
    }
  };
  const handleRejoin = (roomId) => navigate(`/meeting/${roomId}`);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600">
                Workspace overview
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                Welcome, {user?.name}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Start a new meeting, join with a room ID, or reopen something from your recent history.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Total meetings</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">{meetingCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Active rooms</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">{activeCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Fast access</p>
                  <p className="mt-1 text-xl font-semibold text-slate-900">1 click</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-sm">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Create Meeting */}
          <form
            onSubmit={handleCreateMeeting}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Create Meeting</h2>
                <p className="mt-1 text-sm text-slate-500">Start an instant meeting and invite others.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                Ready
              </div>
            </div>
            <input
              type="text"
              value={meetingTitle}
              onChange={(e) => setMeetingTitle(e.target.value)}
              placeholder="Meeting title (optional)"
              className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
            />
            <button
              type="submit"
              disabled={creating}
              className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creating ? "Creating..." : "New Meeting"}
            </button>
          </form>

          {/* Join Meeting */}
          <form
            onSubmit={handleJoinMeeting}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Join Meeting</h2>
                <p className="mt-1 text-sm text-slate-500">Enter a room ID someone shared with you.</p>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
                Quick join
              </div>
            </div>
            <input
              type="text"
              required
              value={joinRoomId}
              onChange={(e) => setJoinRoomId(e.target.value)}
              placeholder="e.g. abc-defg-hij"
              className="mt-5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-mono text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-100"
            />
            <button
              type="submit"
              disabled={joining}
              className="mt-4 w-full rounded-xl bg-sky-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {joining ? "Joining..." : "Join"}
            </button>
          </form>
        </div>

        {/* Meeting History */}
        <div className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Meeting History</h2>
              <p className="mt-1 text-sm text-slate-500">Rejoin recent meetings from the list below.</p>
            </div>
            <div className="hidden rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 sm:block">
              {historyLoading ? "Loading" : `${history.length} records`}
            </div>
          </div>
          {historyLoading ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : history.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-sm text-slate-500">
              No meetings yet — create or join one to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((meeting) => (
                <MeetingCard
                  key={meeting._id}
                  meeting={{ ...meeting, currentUserId: user?.id, canDelete: user?.role === "admin" }}
                  onRejoin={handleRejoin}
                  onDelete={handleDeleteMeeting}
                  deletingRoomId={deletingRoomId}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
