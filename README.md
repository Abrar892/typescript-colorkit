# ColorKit

A zero-dependency CLI color toolkit: parse and convert colors, check WCAG
contrast, and generate harmony palettes. Written in TypeScript, no runtime
dependencies.

## Why this exists

Every frontend project eventually needs to answer three questions about a
color: what is it in another format, can people actually read text on it,
and what goes with it. ColorKit answers all three from the terminal, with
the same math browsers and accessibility checkers use — so the numbers it
prints match what your users experience.

## Install

```bash
npm install
npm run build
```

Requires Node 18+.

## Usage

```bash
# All formats for a color
colorkit convert "#ff6347"
# hex  #ff6347
# rgb  rgb(255, 99, 71)
# hsl  hsl(9.13, 100%, 63.92%)
# hsv  hsv(9.13, 72.16%, 100%)

# Just one format
colorkit convert tomato --to hex
# #ff6347

# WCAG contrast between two colors
colorkit contrast "#777777" "#ffffff"
# ratio  4.48:1
# AA normal text  fail
# AA large text   pass
# AAA normal text fail
# AAA large text  fail

# Which text color reads best on a background
colorkit text "#3b82f6"
# white text on #3b82f6 (3.68:1)

# Harmony palettes (complementary, analogous, triadic, split, tetradic, monochromatic)
colorkit palette "#ff0000" triadic
# #ff0000
# #00ff00
# #0000ff

# Tints, shades, and gradients
colorkit tints "#ff0000" --steps 3
colorkit shades "#3b82f6" --steps 5
colorkit gradient "#ff0000" "#0000ff" --steps 5

# Everything about one color, including its WCAG luminance and the nearest
# shade that passes AA on white
colorkit info "#cccccc"
```

Every command accepts `--json` for machine-readable output. Colors can be
hex (`#ff0080`, `#f08`, `#ff008080`), `rgb()` / `rgba()`, `hsl()` /
`hsla()`, or any of the 148 CSS named colors (`tomato`, `rebeccapurple`).
Exit codes: `0` success, `1` usage error, `2` invalid color.

## Design decisions

- **One canonical representation.** Every color is stored as sRGB channels
  plus alpha (`{r, g, b, a}`). All parsing funnels into that shape, so
  conversions and checks never disagree about what a color is.
- **WCAG 2.1 formulas, exactly.** Relative luminance linearizes sRGB
  channels per the spec, and the contrast ratio is `(L1 + 0.05) / (L2 +
  0.05)`. Translucent colors are composited over white first, because that
  is how they render on a page. Black on white is 21:1, verified in tests.
- **Harmonies rotate hue in HSL space.** Saturation and lightness stay
  constant, so a palette reads as one family instead of unrelated colors.
  Tints and shades mix in RGB space toward white/black, matching how
  design tools build scales.
- **No dependencies, strict TypeScript.** The whole tool is five small
  modules with a single job each; `parseColor` returns `null` on bad input
  instead of throwing, so the CLI can report a clean exit code 2.

## Tech stack

- TypeScript (strict mode), compiled with `tsc`
- `node:test` + `node:assert` for tests — no test framework dependency

## Running tests

```bash
npm test
```

## License

MIT
