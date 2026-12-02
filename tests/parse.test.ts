import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { colorsEqual, parseColor } from "../src/colors";

describe("parseColor", () => {
  it("parses 6-digit hex", () => {
    assert.deepEqual(parseColor("#ff0000"), { r: 255, g: 0, b: 0, a: 1 });
    assert.deepEqual(parseColor("#00ff80"), { r: 0, g: 255, b: 128, a: 1 });
  });

  it("parses 3-digit hex by doubling each digit", () => {
    assert.deepEqual(parseColor("#f08"), { r: 255, g: 0, b: 136, a: 1 });
  });

  it("parses 8-digit hex with alpha", () => {
    const c = parseColor("#ff008080");
    assert.ok(c);
    assert.equal(c.r, 255);
    assert.equal(c.g, 0);
    assert.equal(c.b, 128);
    assert.ok(Math.abs(c.a - 128 / 255) < 0.001);
  });

  it("parses 4-digit hex with alpha", () => {
    assert.deepEqual(parseColor("#f008"), {
      r: 255,
      g: 0,
      b: 0,
      a: 136 / 255,
    });
  });

  it("parses rgb() with numbers and percentages", () => {
    assert.deepEqual(parseColor("rgb(255, 0, 128)"), { r: 255, g: 0, b: 128, a: 1 });
    assert.deepEqual(parseColor("rgb(100%, 0%, 50%)"), { r: 255, g: 0, b: 128, a: 1 });
  });

  it("parses rgba() with decimal and percentage alpha", () => {
    assert.deepEqual(parseColor("rgba(255, 0, 0, 0.5)"), { r: 255, g: 0, b: 0, a: 0.5 });
    assert.deepEqual(parseColor("rgb(255 0 0 / 50%)"), { r: 255, g: 0, b: 0, a: 0.5 });
  });

  it("parses hsl() into rgb", () => {
    assert.deepEqual(parseColor("hsl(0, 100%, 50%)"), { r: 255, g: 0, b: 0, a: 1 });
    assert.deepEqual(parseColor("hsl(120, 100%, 50%)"), { r: 0, g: 255, b: 0, a: 1 });
    assert.deepEqual(parseColor("hsla(240, 100%, 50%, 0.25)"), {
      r: 0,
      g: 0,
      b: 255,
      a: 0.25,
    });
  });

  it("wraps hues past 360 and below 0", () => {
    assert.ok(colorsEqual(parseColor("hsl(360, 100%, 50%)")!, parseColor("#ff0000")!));
    assert.ok(colorsEqual(parseColor("hsl(480, 100%, 50%)")!, parseColor("#00ff00")!));
  });

  it("parses CSS named colors case-insensitively", () => {
    assert.deepEqual(parseColor("tomato"), { r: 255, g: 99, b: 71, a: 1 });
    assert.deepEqual(parseColor("RebeccaPurple"), { r: 102, g: 51, b: 153, a: 1 });
    assert.deepEqual(parseColor("WHITE"), { r: 255, g: 255, b: 255, a: 1 });
  });

  it("is case-insensitive and trims whitespace for hex", () => {
    assert.deepEqual(parseColor("  #FF0000  "), { r: 255, g: 0, b: 0, a: 1 });
  });

  it("returns null for malformed input", () => {
    for (const bad of [
      "",
      "notacolor",
      "#gg0000",
      "#12345",
      "rgb(300, 0, 0)",
      "rgb(255, 0)",
      "rgb(255, 0, 0, 2)",
      "hsl(0, 50, 50%)",
      "hsl(0, 100%, 150%)",
      "hsl(0, 100%, 50%, 1.5)",
    ]) {
      assert.equal(parseColor(bad), null, bad);
    }
  });
});
