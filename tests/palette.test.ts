import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { color } from "../src/colors";
import { toHex } from "../src/convert";
import { gradient, harmony, shades, tints } from "../src/palette";

const red = color(255, 0, 0);

describe("harmony", () => {
  it("complementary is the hue opposite", () => {
    assert.deepEqual(harmony(red, "complementary").map(toHex), ["#ff0000", "#00ffff"]);
  });

  it("analogous steps 30 degrees each way", () => {
    assert.deepEqual(harmony(red, "analogous").map(toHex), [
      "#ff0000",
      "#ff0080",
      "#ff8000",
    ]);
  });

  it("triadic hits the three primaries from red", () => {
    assert.deepEqual(harmony(red, "triadic").map(toHex), [
      "#ff0000",
      "#00ff00",
      "#0000ff",
    ]);
  });

  it("split-complementary uses 150 and 210 degrees", () => {
    assert.deepEqual(harmony(red, "split").map(toHex), [
      "#ff0000",
      "#00ff80",
      "#007fff",
    ]);
  });

  it("tetradic has four colors 90 degrees apart", () => {
    assert.deepEqual(harmony(red, "tetradic").map(toHex), [
      "#ff0000",
      "#80ff00",
      "#00ffff",
      "#7f00ff",
    ]);
  });

  it("monochromatic keeps the hue and steps lightness", () => {
    const mono = harmony(red, "monochromatic");
    assert.equal(mono.length, 5);
    assert.equal(toHex(mono[0]), "#ff0000");
    // Lighter two, then darker two (lightness 70/90, 30/10).
    assert.deepEqual(mono.map(toHex), [
      "#ff0000",
      "#ff6666",
      "#ffcccc",
      "#990000",
      "#330000",
    ]);
  });
});

describe("tints and shades", () => {
  it("tints walk evenly toward white, ending on white", () => {
    assert.deepEqual(tints(red, 2).map(toHex), ["#ff8080", "#ffffff"]);
    assert.deepEqual(tints(red, 1).map(toHex), ["#ffffff"]);
  });

  it("shades walk evenly toward black, ending on black", () => {
    assert.deepEqual(shades(red, 2).map(toHex), ["#800000", "#000000"]);
    assert.deepEqual(shades(red, 1).map(toHex), ["#000000"]);
  });
});

describe("gradient", () => {
  it("includes both endpoints and interpolates the middle", () => {
    assert.deepEqual(gradient(red, color(0, 0, 255), 3).map(toHex), [
      "#ff0000",
      "#800080",
      "#0000ff",
    ]);
  });

  it("returns the endpoints when fewer than 2 steps are asked for", () => {
    assert.deepEqual(gradient(red, color(0, 0, 255), 1).map(toHex), [
      "#ff0000",
      "#0000ff",
    ]);
  });
});
