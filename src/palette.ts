// palette.ts — color harmonies, tints/shades, and gradients.
//
// Harmonies rotate the hue in HSL space, which keeps saturation and
// lightness constant so the palette stays coherent. Tints and shades mix in
// RGB space toward white and black, which matches how design tools do it.

import { hslToRgb, mix, rgbToHsl } from "./convert";
import { color, type Color } from "./colors";

export type HarmonyKind =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split"
  | "tetradic"
  | "monochromatic";

export const HARMONY_KINDS: HarmonyKind[] = [
  "complementary",
  "analogous",
  "triadic",
  "split",
  "tetradic",
  "monochromatic",
];

function rotateHue(c: Color, degrees: number): Color {
  const { h, s, l } = rgbToHsl(c.r, c.g, c.b);
  const { r, g, b } = hslToRgb(h + degrees, s, l);
  return color(r, g, b, c.a);
}

function withLightness(c: Color, lightness: number): Color {
  const { h, s } = rgbToHsl(c.r, c.g, c.b);
  const { r, g, b } = hslToRgb(h, s, lightness);
  return color(r, g, b, c.a);
}

/**
 * A harmony always starts with the base color itself, then its partners.
 * Monochromatic keeps the hue and steps lightness ±20/±40.
 */
export function harmony(base: Color, kind: HarmonyKind): Color[] {
  switch (kind) {
    case "complementary":
      return [base, rotateHue(base, 180)];
    case "analogous":
      return [base, rotateHue(base, -30), rotateHue(base, 30)];
    case "triadic":
      return [base, rotateHue(base, 120), rotateHue(base, 240)];
    case "split":
      return [base, rotateHue(base, 150), rotateHue(base, 210)];
    case "tetradic":
      return [base, rotateHue(base, 90), rotateHue(base, 180), rotateHue(base, 270)];
    case "monochromatic": {
      const { l } = rgbToHsl(base.r, base.g, base.b);
      return [
        base,
        withLightness(base, Math.min(100, l + 20)),
        withLightness(base, Math.min(100, l + 40)),
        withLightness(base, Math.max(0, l - 20)),
        withLightness(base, Math.max(0, l - 40)),
      ];
    }
  }
}

/**
 * `steps` colors from the base toward white. The last one is pure white,
 * so `tints(c, 1)` is `[white]` and `tints(c, 5)` is five even steps.
 */
export function tints(base: Color, steps: number): Color[] {
  const white = color(255, 255, 255, base.a);
  return range(steps).map((i) => mix(base, white, i / steps));
}

/** Like tints, but toward black. */
export function shades(base: Color, steps: number): Color[] {
  const black = color(0, 0, 0, base.a);
  return range(steps).map((i) => mix(base, black, i / steps));
}

/**
 * `steps` colors from `from` to `to`, inclusive of both endpoints.
 * Needs at least 2 steps; fewer returns the endpoints as given.
 */
export function gradient(from: Color, to: Color, steps: number): Color[] {
  if (steps < 2) return [from, to];
  const out: Color[] = [];
  for (let i = 0; i < steps; i++) out.push(mix(from, to, i / (steps - 1)));
  return out;
}

function range(n: number): number[] {
  const out: number[] = [];
  for (let i = 1; i <= n; i++) out.push(i);
  return out;
}
