import { useState, useRef } from "react";
import { fmt, parseTime, arcDuration } from "../utils/geometry";
import { PALETTE } from "../constants";

// ─── TimeInput ────────────────────────────────────────────────
/**
 * Displays a time as HH:MM. Click to switch to an editable input.
 * Commits on Enter or blur; flashes red on invalid input.
 */
export const TimeInput = ({ value, onChange, label }) => {
  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState("");
  const [error,   setError]   = useState(false);
  const inputRef = useRef(null);

  const open = () => {
    setDraft(fmt(value));
    setError(false);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 0);
  };

  const commit = () => {
    const parsed = parseTime(draft);
    if (parsed !== null) {
      onChange(parsed);
      setEditing(false);
    } else {
      setError(true);
      setTimeout(() => { setError(false); setEditing(false); }, 800);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter")  commit();
    if (e.key === "Escape") setEditing(false);
  };

  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <div className="text-[10px] text-white/30 uppercase tracking-wider">{label}</div>
      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className={`w-full text-center text-sm rounded-lg px-2 py-1.5 outline-none border ${
            error
              ? "border-red-400 bg-red-400/10 text-red-300"
              : "border-white/25 bg-white/10 text-white"
          }`}
          style={{ fontFamily: "'DM Mono', monospace" }}
        />
      ) : (
        <button
          onClick={open}
          className="w-full text-center text-sm rounded-lg px-2 py-1.5 border border-white/8 bg-white/5 text-white hover:bg-white/10 hover:border-white/20 transition-all"
          style={{ fontFamily: "'DM Mono', monospace" }}
        >
          {fmt(value)}
        </button>
      )}
    </div>
  );
};

// ─── ColorPicker ─────────────────────────────────────────────
/** Renders a row of color swatches. Selected swatch has a white border. */
export const ColorPicker = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-1.5">
    {PALETTE.map((c) => (
      <button
        key={c}
        onClick={() => onChange(c)}
        className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
        style={{ background: c, borderColor: value === c ? "white" : "transparent" }}
      />
    ))}
  </div>
);

// ─── Tooltip ─────────────────────────────────────────────────
/** Fixed-position tooltip shown on session hover. */
export const Tooltip = ({ label, color, session, x, y }) => {
  if (!label || !session) return null;
  const dur = arcDuration(session.startHour, session.endHour);
  const dh  = Math.floor(dur);
  const dm  = Math.round((dur % 1) * 60);

  return (
    <div
      className="fixed pointer-events-none z-[9999] px-3 py-2 rounded-xl shadow-2xl border border-white/10 text-xs"
      style={{
        left:            x + 14,
        top:             y - 10,
        background:      "rgba(8,8,18,0.97)",
        backdropFilter:  "blur(12px)",
        color,
      }}
    >
      <div className="font-semibold">{label}</div>
      <div className="text-white/40 mt-0.5" style={{ fontFamily: "'DM Mono', monospace" }}>
        {fmt(session.startHour)} → {fmt(session.endHour)}
      </div>
      <div className="text-white/22 mt-0.5" style={{ fontFamily: "'DM Mono', monospace" }}>
        {dh}h{dm > 0 ? ` ${dm}m` : ""}
      </div>
    </div>
  );
};

// ─── ConfirmDelete ───────────────────────────────────────────
/** Inline two-button confirm/cancel strip. */
export const ConfirmDelete = ({ message, onConfirm, onCancel }) => (
  <div className="mx-3 mb-2 mt-1 rounded-xl border border-red-500/20 bg-red-500/8 p-3 flex flex-col gap-2.5">
    <div className="text-xs text-red-300/80 leading-relaxed">{message}</div>
    <div className="flex gap-2">
      <button
        onClick={onCancel}
        className="flex-1 py-1.5 rounded-lg text-xs text-white/40 border border-white/10 hover:bg-white/5 transition-colors"
      >
        Cancel
      </button>
      <button
        onClick={onConfirm}
        className="flex-1 py-1.5 rounded-lg text-xs font-medium text-red-300 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-colors"
      >
        Delete
      </button>
    </div>
  </div>
);
