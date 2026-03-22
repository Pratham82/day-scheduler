import { useState } from "react";
import { parseTime, fmt } from "../utils/geometry";
import { PALETTE } from "../constants";
import { ColorPicker } from "./Primitives";

/**
 * Modal dialog for adding a new time block.
 * Two modes:
 *   "pick"        — add a session to an existing section
 *   "new-section" — create a brand-new section + first session
 *
 * @param {object}   props
 * @param {object[]} props.sections          - existing sections
 * @param {object[]} props.sessions          - existing sessions (for count badges)
 * @param {string}   props.prefillSectionId  - pre-select this section (or null)
 * @param {string}   props.prefillStart      - pre-fill start time string "HH:MM"
 * @param {string}   props.prefillEnd        - pre-fill end time string "HH:MM"
 * @param {Function} props.onAdd             - (sectionId, startHour, endHour) => void
 * @param {Function} props.onCreateSection   - ({ label, color }, startHour, endHour) => void
 * @param {Function} props.onClose           - close the modal
 */
export const AddSessionModal = ({
  sections,
  sessions,
  prefillSectionId,
  prefillStart = "08:00",
  prefillEnd   = "10:00",
  onAdd,
  onCreateSection,
  onClose,
}) => {
  const defaultMode = prefillSectionId || sections.length > 0 ? "pick" : "new-section";

  const [mode,     setMode]     = useState(defaultMode);
  const [pickedId, setPickedId] = useState(prefillSectionId ?? sections[0]?.id ?? null);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState(PALETTE[0]);
  const [startVal, setStartVal] = useState(prefillStart);
  const [endVal,   setEndVal]   = useState(prefillEnd);
  const [error,    setError]    = useState("");

  const clearError = () => setError("");

  const submit = () => {
    const startHour = parseTime(startVal);
    const endHour   = parseTime(endVal);
    if (startHour === null) return setError("Invalid start time");
    if (endHour   === null) return setError("Invalid end time");

    if (mode === "new-section") {
      if (!newLabel.trim()) return setError("Enter a section name");
      onCreateSection({ label: newLabel.trim(), color: newColor }, startHour, endHour);
    } else {
      if (!pickedId) return setError("Select a section");
      onAdd(pickedId, startHour, endHour);
    }
  };

  // Live preview for the bottom swatch
  const previewSection =
    mode === "pick"
      ? sections.find((s) => s.id === pickedId)
      : newLabel
      ? { label: newLabel, color: newColor }
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)" }}
      onClick={onClose}
    >
      <div
        className="w-80 rounded-2xl border border-white/12 shadow-2xl p-5 flex flex-col gap-4"
        style={{ background: "rgba(12,12,22,0.98)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="text-sm font-medium text-white/80">Add Time Block</div>
          <button onClick={onClose} className="text-white/25 hover:text-white/60 text-xl leading-none">×</button>
        </div>

        {/* Mode tabs */}
        <div className="flex rounded-xl overflow-hidden border border-white/10">
          {sections.length > 0 && (
            <button
              onClick={() => setMode("pick")}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                mode === "pick" ? "bg-white/10 text-white" : "text-white/35 hover:text-white/55"
              }`}
            >
              Existing section
            </button>
          )}
          <button
            onClick={() => setMode("new-section")}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${
              mode === "new-section" ? "bg-white/10 text-white" : "text-white/35 hover:text-white/55"
            }`}
          >
            New section
          </button>
        </div>

        {/* Section picker */}
        {mode === "pick" && (
          <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
            {sections.map((sec) => {
              const count = sessions.filter((ss) => ss.sectionId === sec.id).length;
              return (
                <button
                  key={sec.id}
                  onClick={() => setPickedId(sec.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all text-left ${
                    pickedId === sec.id ? "border-white/20 bg-white/8" : "border-transparent hover:bg-white/4"
                  }`}
                >
                  <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: sec.color }} />
                  <span className="text-sm text-white/75">{sec.label}</span>
                  <span className="ml-auto text-[10px] text-white/25">
                    {count} session{count !== 1 ? "s" : ""}
                  </span>
                  {pickedId === sec.id && <span className="text-white/50 text-xs">✓</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* New section form */}
        {mode === "new-section" && (
          <div className="space-y-3">
            <input
              value={newLabel}
              onChange={(e) => { setNewLabel(e.target.value); clearError(); }}
              placeholder="Section name (e.g. Gym)"
              className="w-full bg-white/5 border border-white/12 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/30 placeholder-white/20"
            />
            <div>
              <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5">Color</div>
              <ColorPicker value={newColor} onChange={setNewColor} />
            </div>
          </div>
        )}

        {/* Time range inputs */}
        <div>
          <div className="text-[10px] text-white/30 uppercase tracking-wider mb-1.5">Time range</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Start", startVal, setStartVal],
              ["End",   endVal,   setEndVal],
            ].map(([lbl, val, set]) => (
              <div key={lbl}>
                <div className="text-[10px] text-white/25 mb-1">{lbl}</div>
                <input
                  value={val}
                  onChange={(e) => { set(e.target.value); clearError(); }}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  placeholder="HH:MM"
                  className="w-full bg-white/5 border border-white/12 rounded-lg px-2 py-1.5 text-sm text-white outline-none focus:border-white/25 text-center"
                  style={{ fontFamily: "'DM Mono', monospace" }}
                />
              </div>
            ))}
          </div>
        </div>

        {error && <div className="text-xs text-red-400 text-center -mt-1">{error}</div>}

        {/* Preview swatch */}
        {previewSection && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/4 border border-white/8">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: previewSection.color }} />
            <div className="text-xs text-white/55 truncate">{previewSection.label}</div>
            <div className="ml-auto text-[10px] text-white/30" style={{ fontFamily: "'DM Mono', monospace" }}>
              {startVal} – {endVal}
            </div>
          </div>
        )}

        <button
          onClick={submit}
          className="w-full py-2.5 rounded-xl text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/15 hover:border-white/25 transition-all active:scale-[0.98]"
        >
          Add Block
        </button>
      </div>
    </div>
  );
};
