// ─── Clock geometry ───────────────────────────────────────────
export const CX = 240;
export const CY = 240;
export const R_OUTER = 200;
export const R_INNER = 118;
export const R_HIT   = 14;       // drag handle hit radius
export const SVG_SIZE = 480;

export const DEG_PER_HOUR = 15;  // 360 / 24
export const SNAP = 0.5;         // snap precision in hours

// ─── Color palette ────────────────────────────────────────────
export const PALETTE = [
  "#60a5fa", "#34d399", "#f87171", "#fbbf24",
  "#a78bfa", "#f472b6", "#fb923c", "#2dd4bf",
  "#818cf8", "#e879f9", "#4ade80", "#f97316",
];

// ─── Default sections & sessions ──────────────────────────────
export const DEFAULT_SECTIONS = [
  { id: "s1", label: "Sleep", color: "#60a5fa" },
  { id: "s2", label: "Work",  color: "#34d399" },
];

export const DEFAULT_SESSIONS = [
  { id: "ss1", sectionId: "s1", startHour: 23, endHour: 7  },
  { id: "ss2", sectionId: "s2", startHour: 9,  endHour: 13 },
];

// ─── Sidebar ──────────────────────────────────────────────────
export const SIDEBAR_DEFAULT_W = 288;  // px
export const SIDEBAR_MIN_W     = 200;
export const SIDEBAR_MAX_W     = 480;
