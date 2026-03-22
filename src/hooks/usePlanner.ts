import { useState, useCallback } from "react";
import { DEFAULT_SECTIONS, DEFAULT_SESSIONS } from "../constants";
import { hasOverlap, findFreeSlot, fmt } from "../utils/geometry";
import type { Section, Session } from "../types";

export type { Section, Session };

let secCounter = DEFAULT_SECTIONS.length + 1;
let sesCounter = DEFAULT_SESSIONS.length + 1;

const newSecId = () => `s${secCounter++}`;
const newSesId = () => `ss${sesCounter++}`;

export function usePlanner() {
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const [sessions, setSessions] = useState<Session[]>(DEFAULT_SESSIONS);
  const [overlap, setOverlap] = useState(false);

  const mutateSessions = useCallback((fn: (prev: Session[]) => Session[]) => {
    setSessions((prev) => {
      const next = fn(prev);
      setOverlap(hasOverlap(next));
      return next;
    });
  }, []);

  const addSession = useCallback((sectionId: string, startHour: number, endHour: number) => {
    const id = newSesId();
    mutateSessions((prev) => [...prev, { id, sectionId, startHour, endHour }]);
    return id;
  }, [mutateSessions]);

  const updateSession = useCallback((id: string, patch: Partial<Session>) => {
    mutateSessions((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  }, [mutateSessions]);

  const deleteSession = useCallback((id: string) => {
    mutateSessions((prev) => prev.filter((s) => s.id !== id));
  }, [mutateSessions]);

  const moveSession = useCallback((id: string, newStartHour: number, duration: number) => {
    const s = ((newStartHour % 24) + 24) % 24;
    mutateSessions((prev) =>
      prev.map((ss) => ss.id === id ? { ...ss, startHour: s, endHour: (s + duration) % 24 } : ss)
    );
  }, [mutateSessions]);

  const resizeSession = useCallback((id: string, edge: "start" | "end", hour: number) => {
    const h = ((hour % 24) + 24) % 24;
    mutateSessions((prev) =>
      prev.map((ss) => ss.id === id
        ? edge === "start" ? { ...ss, startHour: h } : { ...ss, endHour: h }
        : ss
      )
    );
  }, [mutateSessions]);

  const createSection = useCallback(({ label, color }: { label: string; color: string }, startHour: number, endHour: number) => {
    const sectionId = newSecId();
    const sessionId = newSesId();
    setSections((prev) => [...prev, { id: sectionId, label, color }]);
    mutateSessions((prev) => [...prev, { id: sessionId, sectionId, startHour, endHour }]);
    return { sectionId, sessionId };
  }, [mutateSessions]);

  const updateSection = useCallback((id: string, patch: Partial<Section>) => {
    setSections((prev) => prev.map((s) => s.id === id ? { ...s, ...patch } : s));
  }, []);

  const deleteSection = useCallback((id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
    mutateSessions((prev) => prev.filter((s) => s.sectionId !== id));
  }, [mutateSessions]);

  const sectionOf = useCallback(
    (sectionId: string): Section => sections.find((s) => s.id === sectionId) ?? { id: "", label: "?", color: "#888" },
    [sections]
  );

  const nextFreeSlotFmt = useCallback((fromHour: number = 8) => {
    const slot =
      findFreeSlot(sessions, 2, fromHour) ??
      findFreeSlot(sessions, 1, 0);
    return slot
      ? { startHour: slot.startHour, endHour: slot.endHour, startStr: fmt(slot.startHour), endStr: fmt(slot.endHour) }
      : { startHour: 8, endHour: 10, startStr: "08:00", endStr: "10:00" };
  }, [sessions]);

  return {
    sections,
    sessions,
    overlap,
    addSession,
    updateSession,
    deleteSession,
    moveSession,
    resizeSession,
    createSection,
    updateSection,
    deleteSection,
    sectionOf,
    nextFreeSlotFmt,
  };
}
