import { useRef, useCallback, useEffect, useState } from "react";
import {
  getCursorAngle, getDistFromCenter,
  angleToHour, snapHour, arcDuration,
  findFreeSlot,
} from "../utils/geometry";
import { R_INNER, R_OUTER } from "../constants";

/**
 * Manages all mouse interaction with the SVG clock:
 *   - Clicking the empty ring to open the add-session modal
 *   - Dragging a session to move it
 *   - Dragging the S/E handles to resize it
 *   - Keyboard Delete to remove selected session
 */
export function useClockDrag({ sessions, moveSession, resizeSession, deleteSession, onRingClick }) {
  const svgRef      = useRef(null);
  const dragState   = useRef(null);   // active drag descriptor
  const [isDragging,   setIsDragging]   = useState(false);
  const [selectedId,   setSelectedId]   = useState(null);
  const [hoveredId,    setHoveredId]    = useState(null);
  const [tooltip,      setTooltip]      = useState(null); // { sessionId, x, y }

  // ── Ring click → open modal ──────────────────────────────
  const handleSvgMouseDown = useCallback((e) => {
    const cls    = e.target.getAttribute("class") || "";
    const isRing = e.target.tagName.toLowerCase() === "svg" || cls.includes("hour-ring");
    if (!isRing || !svgRef.current) return;

    const dist = getDistFromCenter(e, svgRef.current);
    if (dist < R_INNER || dist > R_OUTER) return;

    const hour = snapHour(angleToHour(getCursorAngle(e, svgRef.current)));
    const slot  = findFreeSlot(sessions, 2, hour) ?? findFreeSlot(sessions, 1, 0);
    onRingClick(slot);
  }, [sessions, onRingClick]);

  // ── Begin moving a session ───────────────────────────────
  const beginMove = useCallback((e, sessionId) => {
    e.stopPropagation();
    if (!svgRef.current) return;

    const ss = sessions.find((s) => s.id === sessionId);
    if (!ss) return;

    const cursorHour = angleToHour(getCursorAngle(e, svgRef.current));
    dragState.current = {
      type:       "move",
      sessionId,
      offsetHour: (cursorHour - ss.startHour + 24) % 24,
      duration:   arcDuration(ss.startHour, ss.endHour),
    };

    setSelectedId(sessionId);
    setIsDragging(true);
    setTooltip(null);
    document.body.style.cursor = "grabbing";
  }, [sessions]);

  // ── Begin resizing a session edge ────────────────────────
  const beginResize = useCallback((e, sessionId, edge) => {
    e.stopPropagation();
    dragState.current = { type: "resize", sessionId, edge };
    setSelectedId(sessionId);
    setIsDragging(true);
    setTooltip(null);
    document.body.style.cursor = "ew-resize";
  }, []);

  // ── Global mouse move ────────────────────────────────────
  const onMouseMove = useCallback((e) => {
    if (!dragState.current || !svgRef.current) return;
    const hour = snapHour(angleToHour(getCursorAngle(e, svgRef.current)));
    const { type, sessionId, offsetHour, duration, edge } = dragState.current;

    if (type === "move") {
      const newStart = ((hour - offsetHour) % 24 + 24) % 24;
      moveSession(sessionId, newStart, duration);
    } else {
      resizeSession(sessionId, edge, hour);
    }
  }, [moveSession, resizeSession]);

  // ── Global mouse up ──────────────────────────────────────
  const onMouseUp = useCallback(() => {
    dragState.current    = null;
    document.body.style.cursor = "";
    setIsDragging(false);
    setHoveredId(null);
  }, []);

  // ── Delete key removes selected session ─────────────────
  const onKeyDown = useCallback((e) => {
    if (!selectedId) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      deleteSession(selectedId);
      setSelectedId(null);
    }
  }, [selectedId, deleteSession]);

  // ── Attach / detach global listeners ────────────────────
  useEffect(() => {
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup",   onMouseUp);
    window.addEventListener("keydown",   onKeyDown);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup",   onMouseUp);
      window.removeEventListener("keydown",   onKeyDown);
    };
  }, [onMouseMove, onMouseUp, onKeyDown]);

  // ── Hover handlers (passed to each arc element) ──────────
  const hoverHandlers = useCallback((sessionId, sec, ss) => ({
    onMouseEnter: (e) => {
      if (dragState.current) return;
      setHoveredId(sessionId);
      setTooltip({ sessionId, sec, ss, x: e.clientX, y: e.clientY });
    },
    onMouseMove: (e) => {
      if (dragState.current) return;
      setTooltip((t) => t ? { ...t, x: e.clientX, y: e.clientY } : t);
    },
    onMouseLeave: () => {
      if (dragState.current) return;
      setHoveredId(null);
      setTooltip(null);
    },
  }), []);

  return {
    svgRef,
    selectedId,
    setSelectedId,
    hoveredId,
    isDragging,
    tooltip,
    handleSvgMouseDown,
    beginMove,
    beginResize,
    hoverHandlers,
  };
}
