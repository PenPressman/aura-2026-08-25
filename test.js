/* Aura Verdict — automated tests. Run with: node test.js */
"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

var Aura = require("./aura.js");

var passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("  ✓ " + name);
}

console.log("Aura Verdict tests\n");

test("judge() returns the documented shape", function () {
  var r = Aura.judge("went for a run");
  assert.ok(typeof r.delta === "number", "delta is a number");
  assert.ok(Array.isArray(r.tags), "tags is an array");
  assert.ok(typeof r.line === "string" && r.line.length > 0, "line is a non-empty string");
  assert.strictEqual(r.empty, false);
});

test("empty input is flagged and scores zero", function () {
  var r = Aura.judge("   ");
  assert.strictEqual(r.empty, true);
  assert.strictEqual(r.delta, 0);
  assert.deepStrictEqual(r.tags, []);
});

test("scoring is deterministic for identical input", function () {
  var a = Aura.judge("woke up early and cleaned the kitchen");
  var b = Aura.judge("woke up early and cleaned the kitchen");
  assert.strictEqual(a.delta, b.delta);
  assert.strictEqual(a.line, b.line);
  assert.deepStrictEqual(a.tags, b.tags);
});

test("clearly good deeds earn positive aura", function () {
  assert.ok(Aura.judge("helped a stranger carry groceries").delta > 0);
  assert.ok(Aura.judge("did a full workout at the gym").delta > 0);
  assert.ok(Aura.judge("studied for three hours").delta > 0);
});

test("clearly bad deeds drain aura", function () {
  assert.ok(Aura.judge("overslept and missed the meeting").delta < 0);
  assert.ok(Aura.judge("drunk texted my ex again").delta < 0);
  assert.ok(Aura.judge("procrastinated and doomscrolled all day").delta < 0);
});

test("matched deeds surface their tags", function () {
  var r = Aura.judge("helped my neighbor and then cleaned up");
  assert.ok(r.tags.indexOf("kindness") !== -1);
  assert.ok(r.tags.indexOf("order") !== -1);
});

test("unknown input still yields a bounded verdict", function () {
  var r = Aura.judge("purple hexagon telephone");
  assert.ok(Math.abs(r.delta) <= 60, "wobble stays within a sane range");
  assert.strictEqual(r.empty, false);
});

test("rankFor() climbs and falls with the total", function () {
  assert.strictEqual(Aura.rankFor(0).name, "Neutral");
  assert.strictEqual(Aura.rankFor(2500).name, "Ascended");
  assert.strictEqual(Aura.rankFor(-600).name, "Voidbound");
  assert.strictEqual(Aura.rankFor(300).name, "Glowing");
});

test("seedFrom() is stable and unsigned", function () {
  var s = Aura.seedFrom("hello aura");
  assert.strictEqual(s, Aura.seedFrom("hello aura"));
  assert.ok(s >= 0);
});

// Smoke test: the page wires up the expected elements and scripts.
test("index.html contains the key elements", function () {
  var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  ["id=\"deed\"", "id=\"total\"", "id=\"rank\"", "id=\"verdict\"", "id=\"log\"",
   "aura.js", "app.js", "styles.css"].forEach(function (needle) {
    assert.ok(html.indexOf(needle) !== -1, "index.html is missing: " + needle);
  });
});

console.log("\nAll " + passed + " tests passed.");
