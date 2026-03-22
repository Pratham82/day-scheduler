import { useRef, useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";
import {
  getCursorAngle, getDistFromCenter,
  angleToHour, snapHour, arcDuration,
  findFreeSlot,
} from "../utils/geometry";
import { R_INNER, R_OUTER } from "../constants";
import type { Session, Section } from "../types";

interface DragState {
  type: "move" | "resize";
  sessionId: string;
  offsetHour?: number;
  duration?: number;
  edge?: "start" | "end";
}

interface TooltipData {
  sessionId: string;
  sec: Section;
  ss: Session;
  x: number;
  y: number;
}

interface UseClockDragProps {
  sessions: Session[];
  moveSession: (id: string, newStartHour: number, duration: number) => void;
  resizeSession: (id: string, edge: "start" | "end", hour: number) => void;
  deleteSession: (id: string) => void;
  onRingClick: (slot: { startHour: number; endHour: number } | null) => void;
}

export function useClockDrag({ sessions, moveSession, resizeSession, deleteSession, onRingClick }: UseClockDragProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragState = useRef<DragState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  const handleSvgMouseDown = useCallback((e: React.MouseEvent) => {
    const cls = (e.target as Element).getAttribute("class") || "";
    const isRing = e.target instanceof SVGSVGElement || cls.includes("hour-ring");
    if (!isRing || !svgRef.current) return;

    const dist = getDistFromCenter(e.nativeEvent, svgRef.current);
    if (dist < R_INNER || dist > R_OUTER) return;

    const hour = snapHour(angleToHour(getCursorAngle(e.nativeEvent, svgRef.current)));
    const slot = findFreeSlot(sessions, 2, hour) ?? findFreeSlot(sessions, 1, 0);
    onRingClick(slot);
  }, [sessions, onRingClick]);

  const beginMove = useCallback((e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    if (!svgRef.current) return;

    const ss = sessions.find((s) => s.id === sessionId);
    if (!ss) return;

    const cursorHour = angleToHour(getCursorAngle(e.nativeEvent, svgRef.current));
    dragState.current = {
      type: "move",
      sessionId,
      offsetHour: (cursorHour - ss.startHour + 24) % 24,
      duration: arcDuration(ss.startHour, ss.endHour),
    };

    setSelectedId(sessionId);
    setIsDragging(true);
    setTooltip(null);
    document.body.style.cursor = "grabbing";
  }, [sessions]);

  const beginResize = useCallback((e: React.MouseEvent, sessionId: string, edge: "start" | "end") => {
    e.stopPropagation();
    dragState.current = { type: "resize", sessionId, edge };
    setSelectedId(sessionId);
    setIsDragging(true);
    setTooltip(null);
    document.body.style.cursor = "ew-resize";
  }, []);

  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState.current || !svgRef.current) return;
    const hour = snapHour(angleToHour(getCursorAngle(e, svgRef.current)));
    const { type, sessionId, offsetHour, duration, edge } = dragState.current;

    if (type === "move" && offsetHour !== undefined && duration !== undefined) {
      const newStart = ((hour - offsetHour) % 24 + 24) % 24;
      moveSession(sessionId, newStart, duration);
    } else if (type === "resize" && edge) {
      resizeSession(sessionId, edge, hour);
    }
  }, [moveSession, resizeSession]);

  const onMouseUp = useCallback(() => {
    dragState.current = null;
    document.body.style.cursor = "";
    setIsDragging(false);
    setHoveredId(null);
  }, []);

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (!selectedId) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      deleteSession(selectedId);
      setSelectedId(null);
    }
  }, [selectedId, deleteSession]);

  useEffect(() => {
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onMouseMove, onMouseUp, onKeyDown]);

  const hoverHandlers = useCallback((sessionId: string, sec: Section, ss: Session) => ({
    onMouseEnter: (e: React.MouseEvent) => {
      if (dragState.current) return;
      setHoveredId(sessionId);
      setTooltip({ sessionId, sec, ss, x: e.clientX, y: e.clientY });
    },
    onMouseMove: (e: React.MouseEvent) => {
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
    svgRef: svgRef as RefObject<SVGSVGElement | null>,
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
