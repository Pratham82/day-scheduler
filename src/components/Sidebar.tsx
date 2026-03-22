import { useState, useRef, useEffect } from "react";
import { fmt, arcDuration } from "../utils/geometry";
import { TimeInput, ColorPicker, ConfirmDelete } from "./Primitives";
import type { Section, Session } from "../types";

interface SidebarProps {
  sections: Section[];
  sessions: Session[];
  selectedSessionId: string | null;
  onSelectSession: (id: string | null) => void;
  onUpdateSession: (id: string, patch: Partial<Session>) => void;
  onDeleteSession: (id: string) => void;
  onUpdateSection: (id: string, patch: Partial<Section>) => void;
  onDeleteSection: (id: string) => void;
  onOpenAddModal: (sectionId: string | null) => void;
}

export const Sidebar = ({
  sections,
  sessions,
  selectedSessionId,
  onSelectSession,
  onUpdateSession,
  onDeleteSession,
  onUpdateSection,
  onDeleteSection,
  onOpenAddModal,
}: SidebarProps) => {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: "section" | "session";
    id: string;
    label?: string;
    count?: number;
    time?: string;
    secLabel?: string;
  } | null>(null);
  const renameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId) setTimeout(() => renameRef.current?.select(), 0);
  }, [renamingId]);

  const startRename = (sec: Section) => {
    setRenamingId(sec.id);
    setRenameVal(sec.label);
    setColorPickerFor(null);
    setConfirmDelete(null);
  };

  const commitRename = (id: string) => {
    const trimmed = renameVal.trim();
    if (trimmed) onUpdateSection(id, { label: trimmed });
    setRenamingId(null);
  };

  const askDeleteSection = (sec: Section) => {
    const count = sessions.filter((ss) => ss.sectionId === sec.id).length;
    setConfirmDelete({ type: "section", id: sec.id, label: sec.label, count });
    setColorPickerFor(null);
    setRenamingId(null);
  };

  const askDeleteSession = (ss: Session, secLabel: string) => {
    setConfirmDelete({
      type: "session",
      id: ss.id,
      time: `${fmt(ss.startHour)} – ${fmt(ss.endHour)}`,
      secLabel,
    });
  };

  const confirmAndDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === "section") onDeleteSection(confirmDelete.id);
    else onDeleteSession(confirmDelete.id);
    setConfirmDelete(null);
  };

  return (
    <div className="flex flex-col h-full" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <div className="px-5 pt-5 pb-4 border-b border-white/6">
        <div className="text-[10px] text-white/30 uppercase tracking-widest mb-0.5">Day Planner</div>
        <div className="text-lg font-light text-white/85" style={{ letterSpacing: "-0.02em" }}>Sections</div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {sections.length === 0 && (
          <div className="text-center text-xs text-white/20 py-8">
            No sections yet.<br />Add a block to get started.
          </div>
        )}

        {sections.map((sec) => {
          const mySessions = sessions.filter((ss) => ss.sectionId === sec.id);
          const isRenaming = renamingId === sec.id;
          const isColorOpen = colorPickerFor === sec.id;
          const isConfirmSec = confirmDelete?.type === "section" && confirmDelete.id === sec.id;

          return (
            <div
              key={sec.id}
              className="rounded-xl border border-white/6 overflow-hidden"
              style={{ background: "rgba(255,255,255,0.02)" }}
            >
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button
                  onClick={() => {
                    setColorPickerFor(isColorOpen ? null : sec.id);
                    setConfirmDelete(null);
                    setRenamingId(null);
                  }}
                  className="w-3 h-3 rounded-full flex-shrink-0 hover:scale-125 transition-transform"
                  style={{ background: sec.color }}
                  title="Change color"
                />

                <div className="flex-1 min-w-0">
                  {isRenaming ? (
                    <input
                      ref={renameRef}
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      onBlur={() => commitRename(sec.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") commitRename(sec.id);
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                      className="w-full bg-white/8 border border-white/20 rounded-md px-2 py-0.5 text-sm text-white outline-none"
                    />
                  ) : (
                    <div className="text-sm font-medium text-white/80">{sec.label}</div>
                  )}
                </div>

                <div className="text-[10px] text-white/22 flex-shrink-0 tabular-nums">
                  {mySessions.length} sess.
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => startRename(sec)}
                    title="Rename section"
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/8 text-white/30 hover:text-white/65 transition-colors text-sm"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => askDeleteSection(sec)}
                    title="Delete section"
                    className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors text-sm ${
                      isConfirmSec
                        ? "bg-red-500/15 text-red-400"
                        : "hover:bg-red-500/10 text-white/25 hover:text-red-400"
                    }`}
                  >
                    🗑
                  </button>
                </div>
              </div>

              {isConfirmSec && (
                <ConfirmDelete
                  message={
                    (confirmDelete?.count ?? 0) > 0
                      ? `Delete "${confirmDelete?.label}" and all ${confirmDelete?.count} session${confirmDelete?.count !== 1 ? "s" : ""}?`
                      : `Delete section "${confirmDelete?.label}"?`
                  }
                  onConfirm={confirmAndDelete}
                  onCancel={() => setConfirmDelete(null)}
                />
              )}

              {isColorOpen && (
                <div className="px-3 pb-3">
                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/8">
                    <div className="text-[10px] text-white/25 uppercase tracking-wider mb-2">Color</div>
                    <ColorPicker
                      value={sec.color}
                      onChange={(c) => { onUpdateSection(sec.id, { color: c }); setColorPickerFor(null); }}
                    />
                  </div>
                </div>
              )}

              {mySessions.length > 0 && (
                <div className="border-t border-white/5 divide-y divide-white/5">
                  {mySessions.map((ss) => {
                    const isSel = selectedSessionId === ss.id;
                    const dur = arcDuration(ss.startHour, ss.endHour);
                    const dh = Math.floor(dur), dm = Math.round((dur % 1) * 60);
                    const isConfirmSes = confirmDelete?.type === "session" && confirmDelete.id === ss.id;

                    return (
                      <div key={ss.id}>
                        <div
                          onClick={() => { onSelectSession(ss.id); setConfirmDelete(null); }}
                          className={`px-3 py-2 cursor-pointer transition-all ${
                            isSel ? "bg-white/6" : "hover:bg-white/3"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0 opacity-40" style={{ background: sec.color }} />
                            <div className="flex-1 text-[11px] text-white/50" style={{ fontFamily: "'DM Mono', monospace" }}>
                              {fmt(ss.startHour)} – {fmt(ss.endHour)}
                            </div>
                            <div className="text-[10px] text-white/22 mr-1" style={{ fontFamily: "'DM Mono', monospace" }}>
                              {dh}h{dm > 0 ? ` ${dm}m` : ""}
                            </div>
                            <button
                              onClick={(e) => { e.stopPropagation(); askDeleteSession(ss, sec.label); }}
                              title="Delete session"
                              className={`w-6 h-6 flex items-center justify-center rounded-md transition-colors text-xs flex-shrink-0 ${
                                isConfirmSes
                                  ? "bg-red-500/15 text-red-400"
                                  : "hover:bg-red-500/10 text-white/20 hover:text-red-400"
                              }`}
                            >
                              ✕
                            </button>
                          </div>

                          {isSel && (
                            <div className="mt-2 flex gap-2" onClick={(e) => e.stopPropagation()}>
                              <TimeInput
                                label="Start"
                                value={ss.startHour}
                                onChange={(v) => onUpdateSession(ss.id, { startHour: v })}
                              />
                              <div className="flex items-end pb-1.5 text-white/20 text-xs">→</div>
                              <TimeInput
                                label="End"
                                value={ss.endHour}
                                onChange={(v) => onUpdateSession(ss.id, { endHour: v })}
                              />
                            </div>
                          )}
                        </div>

                        {isConfirmSes && (
                          <ConfirmDelete
                            message={`Delete this ${confirmDelete?.secLabel} session (${confirmDelete?.time})?`}
                            onConfirm={confirmAndDelete}
                            onCancel={() => setConfirmDelete(null)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-white/5 px-3 py-1.5">
                <button
                  onClick={() => { onOpenAddModal(sec.id); setConfirmDelete(null); }}
                  className="flex items-center gap-1.5 text-[10px] transition-colors hover:opacity-80"
                  style={{ color: `${sec.color}70` }}
                >
                  <span className="text-sm leading-none">+</span>
                  <span>Add session</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="px-3 pb-4 pt-2 border-t border-white/6">
        <button
          onClick={() => { onOpenAddModal(null); setConfirmDelete(null); }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-white/15 text-sm text-white/40 hover:text-white/70 hover:border-white/30 hover:bg-white/3 transition-all"
        >
          <span className="text-lg leading-none">+</span>
          <span>Add block</span>
        </button>
      </div>
    </div>
  );
};
