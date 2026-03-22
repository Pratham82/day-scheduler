// ============================================================
// Circular 24-Hour Time Planner
//
// Entry point — thin orchestration layer only.
// All logic lives in hooks; all UI lives in components.
//
// File tree:
//   App.jsx                          ← you are here
//   constants.js                     ← clock geometry, palette, defaults
//   utils/geometry.js                ← pure math: angles, arcs, time parsing
//   hooks/usePlanner.js              ← section/session state & operations
//   hooks/useClockDrag.js            ← SVG drag, resize, keyboard delete
//   hooks/useSidebarResize.js        ← sidebar width drag handle
//   components/Primitives.jsx        ← TimeInput, ColorPicker, Tooltip, ConfirmDelete
//   components/AddSessionModal.jsx   ← "add block" modal dialog
//   components/Sidebar.jsx           ← left panel: sections + sessions list
//   components/ClockCanvas.jsx       ← SVG clock (pure rendering, no logic)
// ============================================================

import { useState, useCallback } from "react";
import { usePlanner }        from "./hooks/usePlanner";
import { useClockDrag }      from "./hooks/useClockDrag";
import { useSidebarResize }  from "./hooks/useSidebarResize";
import { Sidebar }           from "./components/Sidebar";
import { ClockCanvas }       from "./components/ClockCanvas";
import { AddSessionModal }   from "./components/AddSessionModal";
import { Tooltip }           from "./components/Primitives";
import { fmt }               from "./utils/geometry";

export default function App() {
  const planner = usePlanner();

  // ── Modal state ──────────────────────────────────────────
  // null | { prefillSectionId, prefillStart, prefillEnd }
  const [modal, setModal] = useState(null);

  const openModal = useCallback((prefillSectionId) => {
    const slot = planner.nextFreeSlotFmt(8);
    setModal({
      prefillSectionId,
      prefillStart: slot.startStr,
      prefillEnd:   slot.endStr,
    });
  }, [planner.nextFreeSlotFmt]);

  const closeModal = useCallback(() => setModal(null), []);

  // ── Modal submit handlers ─────────────────────────────────
  const handleAdd = useCallback((sectionId, startHour, endHour) => {
    planner.addSession(sectionId, startHour, endHour);
    closeModal();
  }, [planner.addSession, closeModal]);

  const handleCreate = useCallback(({ label, color }, startHour, endHour) => {
    planner.createSection({ label, color }, startHour, endHour);
    closeModal();
  }, [planner.createSection, closeModal]);

  // ── Clock drag ───────────────────────────────────────────
  const clock = useClockDrag({
    sessions:       planner.sessions,
    moveSession:    planner.moveSession,
    resizeSession:  planner.resizeSession,
    deleteSession:  planner.deleteSession,
    // Called when user clicks the empty ring
    onRingClick: useCallback((slot) => {
      if (!slot) return;
      setModal({
        prefillSectionId: null,
        prefillStart:     fmt(slot.startHour),
        prefillEnd:       fmt(slot.endHour),
      });
    }, []),
  });

  // ── Sidebar resize ───────────────────────────────────────
  const sidebar = useSidebarResize();

  // ── Tooltip data ─────────────────────────────────────────
  const tooltipData = clock.tooltip
    ? {
        session: clock.tooltip.ss,
        section: clock.tooltip.sec,
      }
    : null;

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{
        background:  "linear-gradient(135deg, #09090f 0%, #0d0d1a 100%)",
        fontFamily:  "'DM Sans', system-ui, sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        ::-webkit-scrollbar       { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 2px; }
        .block-arc { cursor: grab; }
        .drag-hdl  { cursor: ew-resize; }
        input { font-family: 'DM Sans', system-ui, sans-serif; }
        .resize-handle:hover .resize-line { opacity: 1 !important; }
      `}</style>

      {/* ── Sidebar ── */}
      <div
        className="flex-shrink-0 flex flex-col relative border-r border-white/6"
        style={{ width: sidebar.width, background: "rgba(255,255,255,0.02)" }}
      >
        <Sidebar
          sections={planner.sections}
          sessions={planner.sessions}
          selectedSessionId={clock.selectedId}
          onSelectSession={clock.setSelectedId}
          onUpdateSession={planner.updateSession}
          onDeleteSession={planner.deleteSession}
          onUpdateSection={planner.updateSection}
          onDeleteSection={planner.deleteSection}
          onOpenAddModal={openModal}
        />

        {/* Drag handle — right edge of sidebar */}
        <div
          className="resize-handle absolute top-0 right-0 h-full flex items-center justify-center"
          style={{ width: 12, cursor: "ew-resize", zIndex: 20 }}
          onMouseDown={sidebar.onHandleMouseDown}
        >
          <div
            className="resize-line h-16 rounded-full transition-opacity duration-150"
            style={{ width: 3, background: "rgba(255,255,255,0.12)", opacity: 0.4 }}
          />
        </div>
      </div>

      {/* ── Clock canvas ── */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6">
        {planner.overlap && (
          <div className="px-4 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-xs text-red-400">
            ⚠ Sessions are overlapping
          </div>
        )}

        <ClockCanvas
          sessions={planner.sessions}
          sections={planner.sections}
          selectedId={clock.selectedId}
          hoveredId={clock.hoveredId}
          svgRef={clock.svgRef}
          onSvgMouseDown={clock.handleSvgMouseDown}
          onBeginMove={clock.beginMove}
          onBeginResize={clock.beginResize}
          onSelectSession={clock.setSelectedId}
          onDeleteSession={planner.deleteSession}
          hoverHandlers={clock.hoverHandlers}
        />

        <div
          className="flex flex-wrap justify-center gap-3 text-[11px] select-none"
          style={{ color: "rgba(255,255,255,0.18)" }}
        >
          <span>Click ring → add</span><span>·</span>
          <span>Drag → move</span><span>·</span>
          <span>S/E → resize</span><span>·</span>
          <span>Click → select</span><span>·</span>
          <span>Del or ✕ → remove</span>
        </div>
      </div>

      {/* ── Add session modal ── */}
      {modal && (
        <AddSessionModal
          sections={planner.sections}
          sessions={planner.sessions}
          prefillSectionId={modal.prefillSectionId}
          prefillStart={modal.prefillStart}
          prefillEnd={modal.prefillEnd}
          onAdd={handleAdd}
          onCreateSection={handleCreate}
          onClose={closeModal}
        />
      )}

      {/* ── Hover tooltip ── */}
      {!clock.isDragging && tooltipData && (
        <Tooltip
          label={tooltipData.section.label}
          color={tooltipData.section.color}
          session={tooltipData.session}
          x={clock.tooltip.x}
          y={clock.tooltip.y}
        />
      )}
    </div>
  );
}
