import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { color } from "../src/colors";
import {
  bestTextColor,
  contrastRatio,
  nearestAccessible,
  relativeLuminance,
  wcagVerdict,
} from "../src/contrast";

describe("relativeLuminance", () => {
  it("is 0 for black and 1 for white", () => {
    assert.equal(relativeLuminance(color(0, 0, 0)), 0);
    assert.equal(relativeLuminance(color(255, 255, 255)), 1);
  });

  it("matches the WCAG example for mid gray", () => {
    // #808080 linearizes to ~0.2159.
    assert.ok(Math.abs(relativeLuminance(color(128, 128, 128)) - 0.2159) < 0.001);
  });

  it("weights green far more than blue", () => {
    assert.ok(relativeLuminance(color(0, 255, 0)) > relativeLuminance(color(0, 0, 255)));
    assert.ok(Math.abs(relativeLuminance(color(0, 255, 0)) - 0.7152) < 0.001);
    assert.ok(Math.abs(relativeLuminance(color(255, 0, 0)) - 0.2126) < 0.001);
  });
});

describe("contrastRatio", () => {
  it("is 21 for black on white and 1 for identical colors", () => {
    assert.equal(contrastRatio(color(0, 0, 0), color(255, 255, 255)), 21);
    assert.equal(contrastRatio(color(255, 0, 0), color(255, 0, 0)), 1);
  });

  it("is symmetric", () => {
    const a = contrastRatio(color(255, 0, 0), color(0, 0, 255));
    const b = contrastRatio(color(0, 0, 255), color(255, 0, 0));
    assert.equal(a, b);
  });

  it("gives ~5.32 for black on mid gray", () => {
    const ratio = contrastRatio(color(0, 0, 0), color(128, 128, 128));
    assert.ok(Math.abs(ratio - 5.32) < 0.01);
  });
});

describe("wcagVerdict", () => {
  it("passes everything at 21:1", () => {
    assert.deepEqual(wcagVerdict(21), {
      aaNormal: true,
      aaLarge: true,
      aaaNormal: true,
      aaaLarge: true,
    });
  });

  it("fails AA normal but passes AA large at 3:1", () => {
    const v = wcagVerdict(3);
    assert.equal(v.aaNormal, false);
    assert.equal(v.aaLarge, true);
    assert.equal(v.aaaNormal, false);
    assert.equal(v.aaaLarge, false);
  });

  it("fails everything below 3:1", () => {
    const v = wcagVerdict(2.5);
    assert.equal(v.aaNormal, false);
    assert.equal(v.aaLarge, false);
    assert.equal(v.aaaNormal, false);
    assert.equal(v.aaaLarge, false);
  });
});

describe("bestTextColor", () => {
  it("picks black on white and white on black", () => {
    assert.deepEqual(bestTextColor(color(255, 255, 255)), { text: "black", ratio: 21 });
    assert.deepEqual(bestTextColor(color(0, 0, 0)), { text: "white", ratio: 21 });
  });

  it("picks black on mid gray (higher ratio than white)", () => {
    const best = bestTextColor(color(128, 128, 128));
    assert.equal(best.text, "black");
    assert.ok(Math.abs(best.ratio - 5.32) < 0.01);
  });
});

describe("nearestAccessible", () => {
  it("returns the color unchanged when it already passes", () => {
    const black = color(0, 0, 0);
    assert.deepEqual(
      nearestAccessible(color(255, 255, 255), black, 4.5),
      black,
    );
  });

  it("darkens a light gray until it passes AA on white", () => {
    const fixed = nearestAccessible(color(255, 255, 255), color(204, 204, 204), 4.5);
    assert.ok(fixed);
    assert.ok(contrastRatio(color(255, 255, 255), fixed) >= 4.5);
    assert.ok(relativeLuminance(fixed) < relativeLuminance(color(204, 204, 204)));
  });

  it("can reach 21:1 by going all the way to black", () => {
    const fixed = nearestAccessible(color(255, 255, 255), color(255, 255, 255), 21);
    assert.deepEqual(fixed, color(0, 0, 0));
  });
});
