#!/usr/bin/env node
// colorkit — zero-dependency CLI color toolkit.
//
// Usage:
//   colorkit convert <color> [--to hex|rgb|hsl|hsv] [--json]
//   colorkit contrast <color> <color> [--json]
//   colorkit text <color> [--json]
//   colorkit palette <color> <kind> [--json]
//   colorkit tints <color> [--steps n] [--json]
//   colorkit shades <color> [--steps n] [--json]
//   colorkit gradient <color> <color> [--steps n] [--json]
//   colorkit info <color> [--json]
//
// Colors may be hex (#ff0080, #f08, #ff008080), rgb()/rgba(), hsl()/hsla(),
// or a CSS named color (e.g. "tomato"). Exit codes: 0 ok, 1 usage error,
// 2 invalid color.

import { bestTextColor, contrastRatio, nearestAccessible, relativeLuminance, wcagVerdict } from "./contrast";
import { toHex, toHslString, toHsvString, toRgbString } from "./convert";
import { color, parseColor, type Color } from "./colors";
import { HARMONY_KINDS, gradient, harmony, shades, tints, type HarmonyKind } from "./palette";

const VERSION = "1.0.0";

const HELP = `colorkit ${VERSION} — parse, convert, compare and harmonize colors.

Usage:
  colorkit convert <color> [--to hex|rgb|hsl|hsv] [--json]
  colorkit contrast <color> <color> [--json]
  colorkit text <color> [--json]
  colorkit palette <color> <kind> [--json]
  colorkit tints <color> [--steps n] [--json]
  colorkit shades <color> [--steps n] [--json]
  colorkit gradient <color> <color> [--steps n] [--json]
  colorkit info <color> [--json]

Palette kinds: ${HARMONY_KINDS.join(", ")}
Colors: #ff0080, #f08, rgb(255, 0, 128), hsl(330, 100%, 50%), tomato
Exit codes: 0 ok, 1 usage error, 2 invalid color.`;

function fail(message: string, code: 1 | 2): never {
  process.stderr.write(`colorkit: ${message}\n`);
  process.exit(code);
}

function needColor(raw: string | undefined, label: string): Color {
  if (raw === undefined) fail(`missing ${label}`, 1);
  const c = parseColor(raw);
  if (!c) fail(`invalid color: ${raw}`, 2);
  return c;
}

function asJson(value: unknown): void {
  process.stdout.write(JSON.stringify(value, null, 2) + "\n");
}

interface Flags {
  json: boolean;
  to: string | null;
  steps: number;
}

function parseFlags(args: string[]): { flags: Flags; positional: string[] } {
  const flags: Flags = { json: false, to: null, steps: 5 };
  const positional: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--json") flags.json = true;
    else if (arg === "--to") {
      const v = args[++i];
      if (v === undefined) fail("--to needs a value (hex|rgb|hsl|hsv)", 1);
      flags.to = v;
    } else if (arg.startsWith("--to=")) {
      flags.to = arg.slice("--to=".length);
    } else if (arg === "--steps") {
      const v = Number(args[++i]);
      if (!Number.isInteger(v) || v < 1 || v > 32) {
        fail("--steps needs an integer between 1 and 32", 1);
      }
      flags.steps = v;
    } else if (arg.startsWith("--steps=")) {
      const v = Number(arg.slice("--steps=".length));
      if (!Number.isInteger(v) || v < 1 || v > 32) {
        fail("--steps needs an integer between 1 and 32", 1);
      }
      flags.steps = v;
    } else if (arg.startsWith("-")) {
      fail(`unknown option: ${arg}`, 1);
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

function allFormats(c: Color): Record<string, string> {
  return {
    hex: toHex(c),
    rgb: toRgbString(c),
    hsl: toHslString(c),
    hsv: toHsvString(c),
  };
}

function cmdConvert(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 1) fail("convert takes exactly one color", 1);
  const c = needColor(positional[0], "color");
  if (flags.to) {
    const formats = allFormats(c);
    const key = flags.to as keyof typeof formats;
    if (!(key in formats)) fail(`--to must be one of hex, rgb, hsl, hsv (got ${flags.to})`, 1);
    if (flags.json) asJson({ [key]: formats[key] });
    else process.stdout.write(formats[key] + "\n");
    return;
  }
  if (flags.json) {
    asJson({ ...allFormats(c), alpha: c.a });
    return;
  }
  const formats = allFormats(c);
  for (const [name, value] of Object.entries(formats)) {
    process.stdout.write(`${name.padEnd(4)} ${value}\n`);
  }
}

function cmdContrast(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 2) fail("contrast takes exactly two colors", 1);
  const a = needColor(positional[0], "first color");
  const b = needColor(positional[1], "second color");
  const ratio = contrastRatio(a, b);
  const verdict = wcagVerdict(ratio);
  if (flags.json) {
    asJson({ ratio: Math.round(ratio * 100) / 100, ...verdict });
    return;
  }
  const mark = (ok: boolean): string => (ok ? "pass" : "fail");
  process.stdout.write(`ratio  ${Math.round(ratio * 100) / 100}:1\n`);
  process.stdout.write(`AA normal text  ${mark(verdict.aaNormal)}\n`);
  process.stdout.write(`AA large text   ${mark(verdict.aaLarge)}\n`);
  process.stdout.write(`AAA normal text ${mark(verdict.aaaNormal)}\n`);
  process.stdout.write(`AAA large text  ${mark(verdict.aaaLarge)}\n`);
}

function cmdText(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 1) fail("text takes exactly one color", 1);
  const bg = needColor(positional[0], "background color");
  const best = bestTextColor(bg);
  if (flags.json) {
    asJson({ background: toHex(bg), text: best.text, ratio: Math.round(best.ratio * 100) / 100 });
    return;
  }
  process.stdout.write(`${best.text} text on ${toHex(bg)} (${Math.round(best.ratio * 100) / 100}:1)\n`);
}

function cmdPalette(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 2) fail("palette takes a color and a kind", 1);
  const base = needColor(positional[0], "color");
  const kind = positional[1] as HarmonyKind;
  if (!HARMONY_KINDS.includes(kind)) {
    fail(`unknown palette kind: ${kind} (one of ${HARMONY_KINDS.join(", ")})`, 1);
  }
  const colors = harmony(base, kind);
  if (flags.json) {
    asJson({ base: toHex(base), kind, colors: colors.map(toHex) });
    return;
  }
  for (const c of colors) process.stdout.write(toHex(c) + "\n");
}

function cmdScale(
  args: string[],
  label: string,
  build: (base: Color, steps: number) => Color[],
): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 1) fail(`${label} takes exactly one color`, 1);
  const base = needColor(positional[0], "color");
  const colors = build(base, flags.steps);
  if (flags.json) {
    asJson({ base: toHex(base), [label]: colors.map(toHex) });
    return;
  }
  for (const c of colors) process.stdout.write(toHex(c) + "\n");
}

function cmdGradient(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 2) fail("gradient takes exactly two colors", 1);
  const from = needColor(positional[0], "first color");
  const to = needColor(positional[1], "second color");
  const colors = gradient(from, to, flags.steps);
  if (flags.json) {
    asJson({ from: toHex(from), to: toHex(to), steps: colors.map(toHex) });
    return;
  }
  for (const c of colors) process.stdout.write(toHex(c) + "\n");
}

function cmdInfo(args: string[]): void {
  const { flags, positional } = parseFlags(args);
  if (positional.length !== 1) fail("info takes exactly one color", 1);
  const c = needColor(positional[0], "color");
  const luminance = relativeLuminance(c);
  const best = bestTextColor(c);
  const accessible = nearestAccessible(color(255, 255, 255), c, 4.5);
  if (flags.json) {
    asJson({
      ...allFormats(c),
      alpha: c.a,
      luminance: Math.round(luminance * 10000) / 10000,
      bestText: best.text,
      bestTextRatio: Math.round(best.ratio * 100) / 100,
      nearestAaOnWhite: accessible ? toHex(accessible) : null,
    });
    return;
  }
  const formats = allFormats(c);
  for (const [name, value] of Object.entries(formats)) {
    process.stdout.write(`${name.padEnd(10)} ${value}\n`);
  }
  process.stdout.write(`luminance  ${Math.round(luminance * 10000) / 10000}\n`);
  process.stdout.write(`best text  ${best.text} (${Math.round(best.ratio * 100) / 100}:1)\n`);
  process.stdout.write(
    `nearest AA on white  ${accessible ? toHex(accessible) : "none"}\n`,
  );
}

function main(argv: string[]): void {
  if (argv.length === 0 || argv[0] === "--help" || argv[0] === "-h") {
    process.stdout.write(HELP + "\n");
    return;
  }
  if (argv[0] === "--version" || argv[0] === "-v") {
    process.stdout.write(`colorkit ${VERSION}\n`);
    return;
  }
  const [command, ...rest] = argv;
  switch (command) {
    case "convert":
      cmdConvert(rest);
      break;
    case "contrast":
      cmdContrast(rest);
      break;
    case "text":
      cmdText(rest);
      break;
    case "palette":
      cmdPalette(rest);
      break;
    case "tints":
      cmdScale(rest, "tints", tints);
      break;
    case "shades":
      cmdScale(rest, "shades", shades);
      break;
    case "gradient":
      cmdGradient(rest);
      break;
    case "info":
      cmdInfo(rest);
      break;
    default:
      fail(`unknown command: ${command}\n${HELP}`, 1);
  }
}

main(process.argv.slice(2));
