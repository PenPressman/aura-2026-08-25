/*
 * Aura Verdict — scoring engine
 *
 * Given a line of text describing something you just did, it returns a
 * dramatic aura verdict: a signed point value, a flavor of the judgement,
 * and a punchy one-liner. The score is a keyword heuristic nudged by a
 * seeded "cosmic wobble" derived from the text itself, so the same input
 * always produces the same verdict (which makes it testable and fair).
 */

(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Aura = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Deeds that radiate aura.
  var POSITIVE = [
    { words: ["helped", "help", "volunteer", "donated", "gave"], pts: 55, tag: "kindness" },
    { words: ["woke up early", "early", "sunrise", "5am", "6am"], pts: 40, tag: "discipline" },
    { words: ["workout", "gym", "ran", "run", "lifted", "exercise", "yoga"], pts: 45, tag: "vitality" },
    { words: ["cleaned", "tidied", "organized", "laundry", "dishes"], pts: 30, tag: "order" },
    { words: ["cooked", "meal prep", "home cooked", "baked"], pts: 35, tag: "nourishment" },
    { words: ["studied", "learned", "read", "practiced", "coded", "built"], pts: 42, tag: "growth" },
    { words: ["apologized", "forgave", "made up", "reconciled"], pts: 50, tag: "grace" },
    { words: ["meditated", "journaled", "breathed", "walked"], pts: 33, tag: "stillness" },
    { words: ["saved", "budget", "invested", "paid off"], pts: 38, tag: "foresight" },
    { words: ["water", "hydrated", "slept", "rested"], pts: 25, tag: "care" },
    { words: ["stayed calm", "kept cool", "let it go"], pts: 48, tag: "composure" }
  ];

  // Deeds that drain aura.
  var NEGATIVE = [
    { words: ["tripped", "fell", "stumbled", "slipped"], pts: -35, tag: "gravity" },
    { words: ["overslept", "snoozed", "late", "missed the"], pts: -40, tag: "sloth" },
    { words: ["forgot", "lost", "misplaced", "left my"], pts: -30, tag: "scattered" },
    { words: ["procrastinated", "doomscroll", "scrolled", "binged"], pts: -38, tag: "drift" },
    { words: ["argued", "yelled", "snapped", "rage"], pts: -45, tag: "friction" },
    { words: ["texted my ex", "ex", "drunk text"], pts: -60, tag: "chaos" },
    { words: ["cried in public", "embarrassed", "cringe", "awkward"], pts: -28, tag: "exposure" },
    { words: ["junk food", "fast food", "ate the whole", "skipped the gym"], pts: -32, tag: "indulgence" },
    { words: ["gossiped", "lied", "ghosted", "flaked"], pts: -42, tag: "shadow" },
    { words: ["gave up", "quit", "gave in", "caved"], pts: -36, tag: "surrender" }
  ];

  // Rank ladder, evaluated from the top down against the running total.
  var RANKS = [
    { min: 2000, name: "Ascended", glyph: "✦" },
    { min: 1000, name: "Luminous", glyph: "◈" },
    { min: 500, name: "Radiant", glyph: "❖" },
    { min: 200, name: "Glowing", glyph: "✧" },
    { min: 50, name: "Warm", glyph: "•" },
    { min: -49, name: "Neutral", glyph: "·" },
    { min: -199, name: "Dim", glyph: "◦" },
    { min: -499, name: "Faded", glyph: "▪" },
    { min: -Infinity, name: "Voidbound", glyph: "☓" }
  ];

  // Deterministic 32-bit string hash (FNV-1a style) — our seed source.
  function seedFrom(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h >>> 0;
  }

  // Small deterministic PRNG (mulberry32) seeded by the text.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Whole-word match so "ex" doesn't fire on "hexagon".
  function containsWord(haystack, word) {
    return new RegExp("(^|[^a-z0-9])" + escapeRe(word) + "([^a-z0-9]|$)").test(haystack);
  }

  function matchAll(haystack, table) {
    var hits = [];
    for (var i = 0; i < table.length; i++) {
      for (var j = 0; j < table[i].words.length; j++) {
        if (containsWord(haystack, table[i].words[j])) {
          hits.push(table[i]);
          break;
        }
      }
    }
    return hits;
  }

  function rankFor(total) {
    for (var i = 0; i < RANKS.length; i++) {
      if (total >= RANKS[i].min) return RANKS[i];
    }
    return RANKS[RANKS.length - 1];
  }

  var WIN_LINES = [
    "The universe took notes.",
    "Aura farmers hate this one trick.",
    "Certified main character behavior.",
    "The cosmos gently applauds.",
    "Your ancestors are proud.",
    "That's generational aura right there."
  ];
  var LOSS_LINES = [
    "The aura audit was not kind.",
    "Somewhere, a monk sighed.",
    "That'll cost you at the aura register.",
    "The vibes have filed a complaint.",
    "Character development, we'll call it.",
    "The universe saw. The universe always sees."
  ];
  var NEUTRAL_LINES = [
    "The cosmos shrugged, respectfully.",
    "Perfectly balanced, as all things should be.",
    "The aura meter didn't even blink.",
    "A neutral event in the grand ledger."
  ];

  /**
   * Judge a single deed.
   * @param {string} input raw text from the user
   * @returns {{delta:number, tags:string[], line:string, empty:boolean}}
   */
  function judge(input) {
    var text = String(input == null ? "" : input).toLowerCase().trim();
    if (!text) {
      return { delta: 0, tags: [], line: "Say what you did and the aura will decide.", empty: true };
    }

    var seed = seedFrom(text);
    var rand = rng(seed);

    var pos = matchAll(text, POSITIVE);
    var neg = matchAll(text, NEGATIVE);

    var base = 0;
    var tags = [];
    var k;
    for (k = 0; k < pos.length; k++) { base += pos[k].pts; tags.push(pos[k].tag); }
    for (k = 0; k < neg.length; k++) { base += neg[k].pts; tags.push(neg[k].tag); }

    // No keywords matched: let the cosmos improvise a modest verdict.
    if (pos.length === 0 && neg.length === 0) {
      base = Math.round((rand() - 0.5) * 60); // roughly -30..+30
    }

    // Cosmic wobble: seeded jitter so verdicts feel alive but stay repeatable.
    var wobble = Math.round((rand() - 0.5) * 24); // -12..+12
    var delta = base + wobble;

    // Longer, more effortful confessions get a small aura bonus.
    if (text.length > 60) delta += 8;

    var pool;
    if (delta > 8) pool = WIN_LINES;
    else if (delta < -8) pool = LOSS_LINES;
    else pool = NEUTRAL_LINES;

    var line = pool[Math.floor(rand() * pool.length) % pool.length];

    return { delta: delta, tags: tags, line: line, empty: false };
  }

  return {
    judge: judge,
    rankFor: rankFor,
    seedFrom: seedFrom,
    RANKS: RANKS
  };
});
