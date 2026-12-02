import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import * as path from "node:path";

const CLI = path.join(__dirname, "..", "src", "cli.js");

function run(args: string[]) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

describe("cli", () => {
  it("convert prints all formats", () => {
    const r = run(["convert", "#ff0000"]);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /#ff0000/);
    assert.match(r.stdout, /rgb\(255, 0, 0\)/);
    assert.match(r.stdout, /hsl\(0, 100%, 50%\)/);
    assert.match(r.stdout, /hsv\(0, 100%, 100%\)/);
  });

  it("convert --to hex prints just the hex value", () => {
    const r = run(["convert", "tomato", "--to", "hex"]);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "#ff6347\n");
  });

  it("convert --json emits parseable JSON", () => {
    const r = run(["convert", "#ff0000", "--json"]);
    assert.equal(r.status, 0);
    const parsed = JSON.parse(r.stdout) as Record<string, unknown>;
    assert.equal(parsed.hex, "#ff0000");
    assert.equal(parsed.rgb, "rgb(255, 0, 0)");
  });

  it("contrast reports the 21:1 black/white ratio with WCAG verdicts", () => {
    const r = run(["contrast", "#000000", "#ffffff"]);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /21:1/);
    assert.match(r.stdout, /AA normal text\s+pass/);
    assert.match(r.stdout, /AAA normal text\s+pass/);
  });

  it("contrast --json reports a failing AA pair for #777777 on white", () => {
    const r = run(["contrast", "#777777", "#ffffff", "--json"]);
    assert.equal(r.status, 0);
    const parsed = JSON.parse(r.stdout) as Record<string, unknown>;
    assert.ok(Math.abs((parsed.ratio as number) - 4.48) < 0.01);
    assert.equal(parsed.aaNormal, false);
    assert.equal(parsed.aaLarge, true);
  });

  it("text picks black text on a white background", () => {
    const r = run(["text", "#ffffff"]);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /black text on #ffffff/);
  });

  it("palette complementary lists red and cyan", () => {
    const r = run(["palette", "#ff0000", "complementary"]);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "#ff0000\n#00ffff\n");
  });

  it("tints --steps 2 walks to white", () => {
    const r = run(["tints", "#ff0000", "--steps", "2"]);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "#ff8080\n#ffffff\n");
  });

  it("info --json includes luminance and the best text color", () => {
    const r = run(["info", "tomato", "--json"]);
    assert.equal(r.status, 0);
    const parsed = JSON.parse(r.stdout) as Record<string, unknown>;
    assert.equal(parsed.hex, "#ff6347");
    assert.equal(parsed.bestText, "black");
    assert.ok(typeof parsed.luminance === "number");
  });

  it("exits 2 on an invalid color", () => {
    const r = run(["convert", "notacolor"]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /invalid color/);
  });

  it("exits 1 on an unknown command or bad option", () => {
    assert.equal(run(["bogus"]).status, 1);
    assert.equal(run(["convert", "#ff0000", "--to", "cmyk"]).status, 1);
    assert.equal(run(["palette", "#ff0000", "rainbow"]).status, 1);
  });

  it("--help and --version exit 0", () => {
    assert.equal(run(["--help"]).status, 0);
    assert.match(run(["--version"]).stdout, /colorkit 1\.0\.0/);
  });
});
