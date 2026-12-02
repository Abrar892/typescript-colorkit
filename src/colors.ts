// colors.ts — the Color type and parsing.
//
// A color is stored as sRGB channels plus an alpha channel. Channels are
// integers in 0..255; alpha is a float in 0..1. Parsing accepts the formats
// people actually write: #rgb / #rrggbb (with optional alpha), rgb()/rgba(),
// hsl()/hsla(), and the 148 CSS named colors.

import { hslToRgb } from "./convert";
import { NAMED_COLORS } from "./named";

export interface Color {
  r: number;
  g: number;
  b: number;
  /** Opacity, 0 (transparent) to 1 (opaque). */
  a: number;
}

export function color(r: number, g: number, b: number, a = 1): Color {
  return {
    r: clampChannel(Math.round(r)),
    g: clampChannel(Math.round(g)),
    b: clampChannel(Math.round(b)),
    a: clampAlpha(a),
  };
}

export function clampChannel(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(255, Math.max(0, Math.round(v)));
}

export function clampAlpha(v: number): number {
  if (!Number.isFinite(v)) return 1;
  return Math.min(1, Math.max(0, v));
}

/** Parse a color string. Returns null instead of throwing on bad input. */
export function parseColor(input: string): Color | null {
  const s = input.trim().toLowerCase();
  if (s === "") return null;

  if (s.startsWith("#")) return parseHex(s);
  if (s.startsWith("rgb")) return parseRgbFunction(s);
  if (s.startsWith("hsl")) return parseHslFunction(s);
  if (s in NAMED_COLORS) return parseHex(NAMED_COLORS[s]);
  return null;
}

function parseHex(s: string): Color | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (!m) return null;
  const h = m[1];
  const expand = (c: string): number => parseInt(c + c, 16);
  if (h.length === 3) {
    return color(expand(h[0]), expand(h[1]), expand(h[2]));
  }
  if (h.length === 4) {
    return color(expand(h[0]), expand(h[1]), expand(h[2]), parseInt(h[3] + h[3], 16) / 255);
  }
  if (h.length === 6) {
    return color(
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    );
  }
  return color(
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    parseInt(h.slice(6, 8), 16) / 255,
  );
}

/** Split a functional color's arguments on commas or whitespace, keeping an optional "/ alpha". */
function splitArgs(inner: string): string[] | null {
  const [main, alpha] = inner.split("/");
  if (alpha !== undefined && alpha.trim() === "") return null;
  const parts = main
    .split(/[,\s]+/)
    .map((p) => p.trim())
    .filter((p) => p !== "");
  if (alpha !== undefined) parts.push(alpha.trim());
  return parts;
}

/** A channel written as a plain number (0..255) or a percentage (0%..100%). */
function parseChannel(token: string | undefined): number | null {
  if (token === undefined) return null;
  if (token.endsWith("%")) {
    const n = Number(token.slice(0, -1));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    return Math.round((n / 100) * 255);
  }
  const n = Number(token);
  if (!Number.isFinite(n) || n < 0 || n > 255) return null;
  return Math.round(n);
}

function parseAlpha(token: string | undefined): number | null {
  if (token === undefined) return 1;
  if (token.endsWith("%")) {
    const n = Number(token.slice(0, -1));
    if (!Number.isFinite(n) || n < 0 || n > 100) return null;
    return n / 100;
  }
  const n = Number(token);
  if (!Number.isFinite(n) || n < 0 || n > 1) return null;
  return n;
}

function parseRgbFunction(s: string): Color | null {
  const m = /^rgba?\((.*)\)$/.exec(s);
  if (!m) return null;
  const args = splitArgs(m[1]);
  if (!args || (args.length !== 3 && args.length !== 4)) return null;
  const r = parseChannel(args[0]);
  const g = parseChannel(args[1]);
  const b = parseChannel(args[2]);
  const a = parseAlpha(args[3]);
  if (r === null || g === null || b === null || a === null) return null;
  return color(r, g, b, a);
}

function parsePercentage(token: string | undefined): number | null {
  if (token === undefined || !token.endsWith("%")) return null;
  const n = Number(token.slice(0, -1));
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return n;
}

function parseHue(token: string | undefined): number | null {
  if (token === undefined) return null;
  const t = token.replace(/deg$/, "");
  const n = Number(t);
  if (!Number.isFinite(n)) return null;
  // Wrap into 0..360; 360 itself is red, same as 0.
  return ((n % 360) + 360) % 360;
}

function parseHslFunction(s: string): Color | null {
  const m = /^hsla?\((.*)\)$/.exec(s);
  if (!m) return null;
  const args = splitArgs(m[1]);
  if (!args || (args.length !== 3 && args.length !== 4)) return null;
  const h = parseHue(args[0]);
  const sat = parsePercentage(args[1]);
  const light = parsePercentage(args[2]);
  const a = parseAlpha(args[3]);
  if (h === null || sat === null || light === null || a === null) return null;
  const { r, g, b } = hslToRgb(h, sat, light);
  return color(r, g, b, a);
}

/** Two colors are equal when every channel matches (alpha compared exactly). */
export function colorsEqual(a: Color, b: Color): boolean {
  return a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
}
