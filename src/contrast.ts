// contrast.ts — WCAG 2.1 relative luminance and contrast ratios.
//
// The formulas follow the WCAG 2.1 spec exactly: sRGB channels are
// linearized, luminance is the weighted sum (0.2126 R + 0.7152 G + 0.0722 B),
// and the ratio is (L1 + 0.05) / (L2 + 0.05). Translucent colors are
// composited over white first, because that is how they render on a page.

import { hslToRgb, rgbToHsl } from "./convert";
import { color, type Color } from "./colors";

/** Composite a translucent color over opaque white. */
export function overWhite(c: Color): Color {
  if (c.a >= 1) return c;
  return color(
    Math.round(c.r * c.a + 255 * (1 - c.a)),
    Math.round(c.g * c.a + 255 * (1 - c.a)),
    Math.round(c.b * c.a + 255 * (1 - c.a)),
  );
}

function linearize(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(c: Color): number {
  const o = overWhite(c);
  return (
    0.2126 * linearize(o.r) +
    0.7152 * linearize(o.g) +
    0.0722 * linearize(o.b)
  );
}

/** Contrast ratio, 1 (identical) to 21 (black on white). */
export function contrastRatio(a: Color, b: Color): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export interface WcagVerdict {
  /** Normal text: 4.5:1. */
  aaNormal: boolean;
  /** Large text (18pt+, or 14pt bold): 3:1. */
  aaLarge: boolean;
  /** Normal text: 7:1. */
  aaaNormal: boolean;
  /** Large text: 4.5:1. */
  aaaLarge: boolean;
}

export function wcagVerdict(ratio: number): WcagVerdict {
  return {
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
  };
}

/** Which text color — black or white — reads better on this background. */
export function bestTextColor(
  background: Color,
): { text: "black" | "white"; ratio: number } {
  const black = color(0, 0, 0);
  const white = color(255, 255, 255);
  const onBlack = contrastRatio(background, black);
  const onWhite = contrastRatio(background, white);
  return onBlack >= onWhite
    ? { text: "black", ratio: onBlack }
    : { text: "white", ratio: onWhite };
}

function withLightness(c: Color, lightness: number): Color {
  const { h, s } = rgbToHsl(c.r, c.g, c.b);
  const { r, g, b } = hslToRgb(h, s, lightness);
  return color(r, g, b, c.a);
}

/**
 * Nudge `target`'s lightness (up or down, whichever gets there with the
 * smaller change) until it reaches `minRatio` contrast against `base`.
 * Returns null when no lightness in 0..100 reaches the ratio.
 */
export function nearestAccessible(
  base: Color,
  target: Color,
  minRatio: number,
): Color | null {
  if (contrastRatio(base, target) >= minRatio) return target;
  const { l } = rgbToHsl(target.r, target.g, target.b);
  for (let step = 1; step <= 100; step++) {
    const lighter = l + step <= 100 ? withLightness(target, l + step) : null;
    const darker = l - step >= 0 ? withLightness(target, l - step) : null;
    // Prefer the direction that already clears the bar; on a tie, the
    // lighter shade keeps more of the original hue's feel.
    if (lighter && contrastRatio(base, lighter) >= minRatio) return lighter;
    if (darker && contrastRatio(base, darker) >= minRatio) return darker;
  }
  return null;
}
