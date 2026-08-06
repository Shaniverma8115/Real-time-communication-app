// components/MeetingCard.jsx
// -----------------------------------------------------------------------
// Purpose: Displays a single meeting entry inside the "Meeting History"
// list on the Dashboard. Pure presentational component — receives all
// data as props.
// -----------------------------------------------------------------------

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-amber-50 text-amber-700 border-amber-200",
  ended: "bg-slate-100 text-slate-500 border-slate-200",
};

const MeetingCard = ({ meeting, onRejoin, onDelete, deletingRoomId }) => {
  const isHost = meeting.host?._id === meeting.currentUserId;
  const createdDate = new Date(meeting.createdAt).toLocaleString();

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="max-w-full truncate font-medium text-slate-900">{meeting.title}</p>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] ${
              statusStyles[meeting.status] || statusStyles.ended
            }`}
          >
            {meeting.status}
          </span>
          {isHost && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-slate-700">
              Host
            </span>
          )}
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Room ID: <span className="font-mono text-slate-700">{meeting.roomId}</span> · {createdDate}
        </p>
      </div>

      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        {meeting.status !== "ended" && (
          <button
            onClick={() => onRejoin(meeting.roomId)}
            className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Rejoin
          </button>
        )}
        {meeting.canDelete && (
          <button
            onClick={() => onDelete(meeting.roomId)}
            disabled={deletingRoomId === meeting.roomId}
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            {deletingRoomId === meeting.roomId ? "Deleting..." : "Delete"}
          </button>
        )}
      </div>
    </div>
  );
};

export default MeetingCard;
