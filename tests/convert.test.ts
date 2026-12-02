import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { color } from "../src/colors";
import {
  hslToRgb,
  hsvToRgb,
  mix,
  rgbToHsl,
  rgbToHsv,
  toHex,
  toHslString,
  toHsvString,
  toRgbString,
} from "../src/convert";

describe("rgbToHsl / hslToRgb", () => {
  it("converts the primaries", () => {
    assert.deepEqual(rgbToHsl(255, 0, 0), { h: 0, s: 100, l: 50 });
    assert.deepEqual(rgbToHsl(0, 255, 0), { h: 120, s: 100, l: 50 });
    assert.deepEqual(rgbToHsl(0, 0, 255), { h: 240, s: 100, l: 50 });
  });

  it("gives achromatic colors hue 0 and saturation 0", () => {
    assert.deepEqual(rgbToHsl(128, 128, 128), { h: 0, s: 0, l: 50.2 });
    assert.deepEqual(rgbToHsl(0, 0, 0), { h: 0, s: 0, l: 0 });
    assert.deepEqual(rgbToHsl(255, 255, 255), { h: 0, s: 0, l: 100 });
  });

  it("converts a steel blue by hand-checked values", () => {
    assert.deepEqual(hslToRgb(210, 50, 40), { r: 51, g: 102, b: 153 });
    assert.deepEqual(rgbToHsl(51, 102, 153), { h: 210, s: 50, l: 40 });
  });

  it("round-trips exact colors through hsl", () => {
    for (const [r, g, b] of [
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [255, 136, 0],
      [128, 128, 128],
      [51, 102, 153],
    ] as const) {
      const { h, s, l } = rgbToHsl(r, g, b);
      assert.deepEqual(hslToRgb(h, s, l), { r, g, b });
    }
  });
});

describe("rgbToHsv / hsvToRgb", () => {
  it("converts the primaries", () => {
    assert.deepEqual(rgbToHsv(255, 0, 0), { h: 0, s: 100, v: 100 });
    assert.deepEqual(rgbToHsv(0, 255, 0), { h: 120, s: 100, v: 100 });
    assert.deepEqual(rgbToHsv(128, 128, 128), { h: 0, s: 0, v: 50.2 });
  });

  it("converts hsv back to rgb", () => {
    assert.deepEqual(hsvToRgb(120, 100, 100), { r: 0, g: 255, b: 0 });
    assert.deepEqual(hsvToRgb(0, 0, 50), { r: 128, g: 128, b: 128 });
    assert.deepEqual(hsvToRgb(210, 50, 60), { r: 77, g: 115, b: 153 });
  });
});

describe("formatters", () => {
  it("formats hex, appending alpha only when translucent", () => {
    assert.equal(toHex(color(255, 0, 128)), "#ff0080");
    assert.equal(toHex(color(255, 0, 0, 0.5)), "#ff000080");
    assert.equal(toHex(color(0, 0, 0)), "#000000");
  });

  it("formats rgb/hsl/hsv strings", () => {
    const red = color(255, 0, 0);
    assert.equal(toRgbString(red), "rgb(255, 0, 0)");
    assert.equal(toHslString(red), "hsl(0, 100%, 50%)");
    assert.equal(toHsvString(red), "hsv(0, 100%, 100%)");
    assert.equal(toRgbString(color(255, 0, 0, 0.5)), "rgba(255, 0, 0, 0.5)");
    assert.equal(toHslString(color(255, 0, 0, 0.5)), "hsla(0, 100%, 50%, 0.5)");
  });
});

describe("mix", () => {
  it("interpolates linearly in rgb", () => {
    assert.deepEqual(mix(color(255, 0, 0), color(0, 0, 255), 0.5), {
      r: 128,
      g: 0,
      b: 128,
      a: 1,
    });
    assert.deepEqual(mix(color(0, 0, 0), color(255, 255, 255), 0), {
      r: 0,
      g: 0,
      b: 0,
      a: 1,
    });
    assert.deepEqual(mix(color(0, 0, 0), color(255, 255, 255), 1), {
      r: 255,
      g: 255,
      b: 255,
      a: 1,
    });
  });

  it("clamps t outside 0..1", () => {
    assert.deepEqual(mix(color(0, 0, 0), color(255, 255, 255), 2), {
      r: 255,
      g: 255,
      b: 255,
      a: 1,
    });
  });
});
