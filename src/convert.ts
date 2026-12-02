// convert.ts — conversions between RGB, HSL, HSV and hex.
//
// All conversions use the standard textbook algorithms. Hue is in degrees
// (0..360), saturation/lightness/value are percentages (0..100). Results are
// rounded to integers for RGB channels and to two decimals for HSL/HSV,
// which keeps `convert` output stable and round-trips exact for the colors
// people actually type.

import { clampAlpha, clampChannel, type Color } from "./colors";

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export interface Hsv {
  h: number;
  s: number;
  v: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = clampChannel(r) / 255;
  const gn = clampChannel(g) / 255;
  const bn = clampChannel(b) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: round2(l * 100) };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: round2(h * 60), s: round2(s * 100), l: round2(l * 100) };
}

export function hslToRgb(
  h: number,
  s: number,
  l: number,
): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const ln = Math.min(100, Math.max(0, l)) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const channel = (t: number): number => {
    const tt = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: Math.round(channel(hn + 1 / 3) * 255),
    g: Math.round(channel(hn) * 255),
    b: Math.round(channel(hn - 1 / 3) * 255),
  };
}

export function rgbToHsv(r: number, g: number, b: number): Hsv {
  const rn = clampChannel(r) / 255;
  const gn = clampChannel(g) / 255;
  const bn = clampChannel(b) / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) h = ((bn - rn) / d + 2) * 60;
    else h = ((rn - gn) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : (d / max) * 100;
  return { h: round2(h), s: round2(s), v: round2(max * 100) };
}

export function hsvToRgb(
  h: number,
  s: number,
  v: number,
): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 60;
  const sn = Math.min(100, Math.max(0, s)) / 100;
  const vn = Math.min(100, Math.max(0, v)) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs((hn % 2) - 1));
  const m = vn - c;
  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (hn < 1) [rn, gn, bn] = [c, x, 0];
  else if (hn < 2) [rn, gn, bn] = [x, c, 0];
  else if (hn < 3) [rn, gn, bn] = [0, c, x];
  else if (hn < 4) [rn, gn, bn] = [0, x, c];
  else if (hn < 5) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];
  return {
    r: Math.round((rn + m) * 255),
    g: Math.round((gn + m) * 255),
    b: Math.round((bn + m) * 255),
  };
}

function hexByte(n: number): string {
  return clampChannel(n).toString(16).padStart(2, "0");
}

/** "#rrggbb", or "#rrggbbaa" when the color is translucent. */
export function toHex(c: Color): string {
  const base = `#${hexByte(c.r)}${hexByte(c.g)}${hexByte(c.b)}`;
  if (clampAlpha(c.a) >= 1) return base;
  return base + hexByte(Math.round(clampAlpha(c.a) * 255));
}

export function toRgbString(c: Color): string {
  if (c.a >= 1) return `rgb(${c.r}, ${c.g}, ${c.b})`;
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${round2(c.a)})`;
}

export function toHslString(c: Color): string {
  const { h, s, l } = rgbToHsl(c.r, c.g, c.b);
  if (c.a >= 1) return `hsl(${h}, ${s}%, ${l}%)`;
  return `hsla(${h}, ${s}%, ${l}%, ${round2(c.a)})`;
}

export function toHsvString(c: Color): string {
  const { h, s, v } = rgbToHsv(c.r, c.g, c.b);
  return `hsv(${h}, ${s}%, ${v}%)`;
}

/** Linear interpolation between two colors in RGB space (alpha included). */
export function mix(a: Color, b: Color, t: number): Color {
  const tt = Math.min(1, Math.max(0, t));
  return {
    r: Math.round(a.r + (b.r - a.r) * tt),
    g: Math.round(a.g + (b.g - a.g) * tt),
    b: Math.round(a.b + (b.b - a.b) * tt),
    a: clampAlpha(a.a + (b.a - a.a) * tt),
  };
}
