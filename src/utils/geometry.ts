import { CX, CY, DEG_PER_HOUR, SNAP, R_OUTER, R_INNER, SVG_SIZE } from "../constants";
import type { Session } from "../types";

export type { Session };

export interface Point {
  x: number;
  y: number;
}

export interface HourTick {
  hour: number;
  isMajor: boolean;
  inner: Point;
  outer: Point;
  label: Point;
}

export const hourToAngle = (h: number): number => h * DEG_PER_HOUR - 90;

export const angleToHour = (deg: number): number => ((deg + 90) / DEG_PER_HOUR + 24) % 24;

export const snapHour = (h: number): number => Math.round(h / SNAP) * SNAP;

export const polar = (deg: number, r: number): Point => ({
  x: CX + r * Math.cos((deg * Math.PI) / 180),
  y: CY + r * Math.sin((deg * Math.PI) / 180),
});

export const arcDuration = (start: number, end: number): number => ((end - start + 24) % 24) || 24;

export const buildArcPath = (s: number, e: number, rO: number = R_OUTER, rI: number = R_INNER, gap: number = 2): string => {
  const dur = arcDuration(s, e);
  const aS = hourToAngle(s);
  const aE = hourToAngle(s + dur);
  const large = dur > 12 ? 1 : 0;
  const gd = gap > 0 ? (gap / (2 * Math.PI * rO)) * 360 : 0;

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

export const getCursorAngle = (e: MouseEvent, svgEl: SVGSVGElement): number => {
  const rect = svgEl.getBoundingClientRect();
  const scaleX = SVG_SIZE / rect.width;
  const scaleY = SVG_SIZE / rect.height;
  const dx = (e.clientX - rect.left) * scaleX - CX;
  const dy = (e.clientY - rect.top) * scaleY - CY;
  return Math.atan2(dy, dx) * (180 / Math.PI);
};

export const getDistFromCenter = (e: MouseEvent, svgEl: SVGSVGElement): number => {
  const rect = svgEl.getBoundingClientRect();
  const scaleX = SVG_SIZE / rect.width;
  const scaleY = SVG_SIZE / rect.height;
  const dx = (e.clientX - rect.left) * scaleX - CX;
  const dy = (e.clientY - rect.top) * scaleY - CY;
  return Math.sqrt(dx * dx + dy * dy);
};

export const fmt = (h: number): string => {
  const hh = Math.floor(((h % 24) + 24) % 24);
  const mm = Math.round((h % 1) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

export const parseTime = (str: string): number | null => {
  const m = str.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  if (h > 23 || min > 59) return null;
  return h + min / 60;
};

export interface Slot {
  startHour: number;
  endHour: number;
}

export const findFreeSlot = (sessions: Session[], needed: number = 2, from: number = 0): Slot | null => {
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

export const hasOverlap = (sessions: Session[]): boolean => {
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      const a = sessions[i], b = sessions[j];
      const aS = a.startHour, aE = aS + arcDuration(a.startHour, a.endHour);
      const bS = b.startHour, bE = bS + arcDuration(b.startHour, b.endHour);
      if (aS < bE && aE > bS) return true;
      if ((aS + 24) < bE && (aE + 24) > bS) return true;
      if (aS < (bE + 24) && aE > (bS + 24)) return true;
    }
  }
  return false;
};

export const buildHourTicks = (): HourTick[] =>
  Array.from({ length: 24 }, (_, i) => {
    const angle = hourToAngle(i);
    const isMajor = i % 6 === 0;
    return {
      hour: i,
      isMajor,
      inner: polar(angle, R_INNER - 5),
      outer: polar(angle, R_OUTER + 5),
      label: polar(angle, R_OUTER + 26),
    };
  });
