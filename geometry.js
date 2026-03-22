import { CX, CY, DEG_PER_HOUR, SNAP, R_OUTER, R_INNER, SVG_SIZE } from "./constants";

// ─── Angle ↔ hour conversions ─────────────────────────────────

/** Hour (0–24) → SVG angle in degrees. 0 h = top = −90°. */
export const hourToAngle = (h) => h * DEG_PER_HOUR - 90;

/** SVG angle → fractional hour (0–24). */
export const angleToHour = (deg) => ((deg + 90) / DEG_PER_HOUR + 24) % 24;

/** Snap fractional hour to nearest SNAP boundary (default 0.5 h). */
export const snapHour = (h) => Math.round(h / SNAP) * SNAP;

// ─── Polar → Cartesian ────────────────────────────────────────

/** Convert polar (angleDeg, radius) to { x, y } in SVG space. */
export const polar = (deg, r) => ({
  x: CX + r * Math.cos((deg * Math.PI) / 180),
  y: CY + r * Math.sin((deg * Math.PI) / 180),
});

// ─── Arc math ────────────────────────────────────────────────

/**
 * Duration of an arc in hours, handling midnight wrap.
 * arcDuration(23, 7) = 8, not −16.
 * A full 24-hour arc returns 24 (not 0).
 */
export const arcDuration = (start, end) => ((end - start + 24) % 24) || 24;

/**
 * Build an SVG donut arc path for a time range.
 * @param {number} s       - start hour
 * @param {number} e       - end hour
 * @param {number} rO      - outer radius
 * @param {number} rI      - inner radius
 * @param {number} gap     - visual gap in px (converted to degrees)
 */
export const buildArcPath = (s, e, rO = R_OUTER, rI = R_INNER, gap = 2) => {
  const dur   = arcDuration(s, e);
  const aS    = hourToAngle(s);
  const aE    = hourToAngle(s + dur);
  const large = dur > 12 ? 1 : 0;
  const gd    = gap > 0 ? (gap / (2 * Math.PI * rO)) * 360 : 0;

  const a0 = aS + gd, a1 = aE - gd;
  const p0 = polar(a0, rO), p1 = polar(a1, rO);
  const p2 = polar(a1, rI), p3 = polar(a0, rI);

  return [
    `M${p0.x} ${p0.y}`,
    `A${rO} ${rO} 0 ${large} 1 ${p1.x} ${p1.y}`,
    `L${p2.x} ${p2.y}`,
    `A${rI} ${rI} 0 ${large} 0 ${p3.x} ${p3.y}`,
    "Z",
  ].join(" ");
};

// ─── Mouse helpers ────────────────────────────────────────────

/** Get cursor angle (degrees) relative to SVG center, accounting for scaling. */
export const getCursorAngle = (e, svgEl) => {
  const rect = svgEl.getBoundingClientRect();
  const scaleX = SVG_SIZE / rect.width;
  const scaleY = SVG_SIZE / rect.height;
  const dx = (e.clientX - rect.left) * scaleX - CX;
  const dy = (e.clientY - rect.top)  * scaleY - CY;
  return Math.atan2(dy, dx) * (180 / Math.PI);
};

/** Get cursor distance from SVG center, accounting for scaling. */
export const getDistFromCenter = (e, svgEl) => {
  const rect = svgEl.getBoundingClientRect();
  const scaleX = SVG_SIZE / rect.width;
  const scaleY = SVG_SIZE / rect.height;
  const dx = (e.clientX - rect.left) * scaleX - CX;
  const dy = (e.clientY - rect.top)  * scaleY - CY;
  return Math.sqrt(dx * dx + dy * dy);
};

// ─── Time formatting ──────────────────────────────────────────

/** Format fractional hour as "HH:MM". */
export const fmt = (h) => {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.round((h % 1) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

/** Parse "HH" or "HH:MM" string → fractional hour, or null if invalid. */
export const parseTime = (str) => {
  const m = str.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h   = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  if (h > 23 || min > 59) return null;
  return h + min / 60;
};

// ─── Slot finder ──────────────────────────────────────────────

/**
 * Find the first free time slot of `needed` hours starting at `from`.
 * Scans the full 24 h clock in 0.5 h steps.
 * Returns { startHour, endHour } or null if the clock is completely full.
 */
export const findFreeSlot = (sessions, needed = 2, from = 0) => {
  const intervals = sessions.map((b) => [
    b.startHour,
    b.startHour + arcDuration(b.startHour, b.endHour),
  ]);

  for (let t = from; t < from + 24; t += 0.5) {
    const s = t % 24;
    const e = s + needed;
    const overlaps = intervals.some(([is, ie]) =>
      [0, 24, -24].some((sh) => is + sh < e && ie + sh > s)
    );
    if (!overlaps) return { startHour: s, endHour: e % 24 };
  }
  return null;
};

/**
 * Check whether any two sessions overlap on the clock.
 * Used to show the overlap warning banner.
 */
export const hasOverlap = (sessions) => {
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i], b = sessions[j];
      const aS = a.startHour, aE = aS + arcDuration(a.startHour, a.endHour);
      const bS = b.startHour, bE = bS + arcDuration(b.startHour, b.endHour);
      if (aS < bE && aE > bS)           return true;
      if ((aS + 24) < bE && (aE + 24) > bS) return true;
      if (aS < (bE + 24) && aE > (bS + 24)) return true;
    }
  }
  return false;
};

// ─── Pre-computed clock tick data ─────────────────────────────

/** Returns the 24 hour-tick objects used to render grid lines + labels. */
export const buildHourTicks = () =>
  Array.from({ length: 24 }, (_, i) => {
    const angle   = hourToAngle(i);
    const isMajor = i % 6 === 0;
    return {
      hour:    i,
      isMajor,
      inner:   polar(angle, R_INNER - 5),
      outer:   polar(angle, R_OUTER + 5),
      label:   polar(angle, R_OUTER + 26),
    };
  });
