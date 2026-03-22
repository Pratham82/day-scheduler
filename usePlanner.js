import { useState, useCallback } from "react";
import { DEFAULT_SECTIONS, DEFAULT_SESSIONS, PALETTE } from "../constants";
import { hasOverlap, findFreeSlot, fmt } from "../utils/geometry";

let secCounter = DEFAULT_SECTIONS.length + 1;
let sesCounter = DEFAULT_SESSIONS.length + 1;

const newSecId = () => `s${secCounter++}`;
const newSesId = () => `ss${sesCounter++}`;

/**
 * Central state for all sections and sessions.
 * Exposes pure operation functions so components never mutate state directly.
 */
export function usePlanner() {
  const [sections,  setSections]  = useState(DEFAULT_SECTIONS);
  const [sessions,  setSessions]  = useState(DEFAULT_SESSIONS);
  const [overlap,   setOverlap]   = useState(false);

  // ── Internal helpers ──────────────────────────────────────
  const commitSessions = useCallback((next) => {
    setOverlap(hasOverlap(next));
    setSessions(next);
  }, []);

  const mutateSessions = useCallback((fn) => {
    setSessions((prev) => {
      const next = fn(prev);
      setOverlap(hasOverlap(next));
      return next;
    });
  }, []);

  // ── Session operations ────────────────────────────────────

  /** Add a session to an existing section. Returns the new session id. */
  const addSession = useCallback((sectionId, startHour, endHour) => {
    const id = newSesId();
    mutateSessions((prev) => [...prev, { id, sectionId, startHour, endHour }]);
    return id;
  }, [mutateSessions]);

  /** Partially update a session by id. */
  const updateSession = useCallback((id, patch) => {
    mutateSessions((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  }, [mutateSessions]);

  /** Remove a session by id. */
  const deleteSession = useCallback((id) => {
    mutateSessions((prev) => prev.filter((s) => s.id !== id));
  }, [mutateSessions]);

  /** Move a session, preserving its duration. */
  const moveSession = useCallback((id, newStartHour, duration) => {
    const s = ((newStartHour % 24) + 24) % 24;
    mutateSessions((prev) =>
      prev.map((ss) => ss.id === id ? { ...ss, startHour: s, endHour: (s + duration) % 24 } : ss)
    );
  }, [mutateSessions]);

  /** Resize one edge of a session. */
  const resizeSession = useCallback((id, edge, hour) => {
    const h = ((hour % 24) + 24) % 24;
    mutateSessions((prev) =>
      prev.map((ss) => ss.id === id
        ? edge === "start" ? { ...ss, startHour: h } : { ...ss, endHour: h }
        : ss
      )
    );
  }, [mutateSessions]);

  // ── Section operations ────────────────────────────────────

  /**
   * Create a new section and its first session in one call.
   * Returns { sectionId, sessionId }.
   */
  const createSection = useCallback(({ label, color }, startHour, endHour) => {
    const sectionId = newSecId();
    const sessionId = newSesId();
    setSections((prev) => [...prev, { id: sectionId, label, color }]);
    mutateSessions((prev) => [...prev, { id: sessionId, sectionId, startHour, endHour }]);
    return { sectionId, sessionId };
  }, [mutateSessions]);

  /** Partially update a section (label, color). */
  const updateSection = useCallback((id, patch) => {
    setSections((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  }, []);

  /** Delete a section and all its sessions. */
  const deleteSection = useCallback((id) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
    mutateSessions((prev) => prev.filter((s) => s.sectionId !== id));
  }, [mutateSessions]);

  // ── Convenience lookup ────────────────────────────────────

  /** Find section by id, with a safe fallback. */
  const sectionOf = useCallback(
    (sectionId) => sections.find((s) => s.id === sectionId) ?? { label: "?", color: "#888" },
    [sections]
  );

  /** Sessions belonging to a given section. */
  const sessionsOf = useCallback(
    (sectionId) => sessions.filter((ss) => ss.sectionId === sectionId),
    [sessions]
  );

  /**
   * Find the next free 2-hour slot (falling back to 1 h),
   * starting from `fromHour`. Returns pre-formatted start/end strings.
   */
  const nextFreeSlotFmt = useCallback((fromHour = 8) => {
    const slot =
      findFreeSlot(sessions, 2, fromHour) ??
      findFreeSlot(sessions, 1, 0);
    return slot
      ? { startHour: slot.startHour, endHour: slot.endHour, startStr: fmt(slot.startHour), endStr: fmt(slot.endHour) }
      : { startHour: 8, endHour: 10, startStr: "08:00", endStr: "10:00" };
  }, [sessions]);

  return {
    // state
    sections,
    sessions,
    overlap,
    // session ops
    addSession,
    updateSession,
    deleteSession,
    moveSession,
    resizeSession,
    // section ops
    createSection,
    updateSection,
    deleteSection,
    // lookups
    sectionOf,
    sessionsOf,
    nextFreeSlotFmt,
  };
}
