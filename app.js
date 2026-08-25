/* Aura Verdict — browser wiring (state, rendering, localStorage). */
(function () {
  "use strict";

  var STORAGE_KEY = "auraVerdict.v1";
  var MAX_LOG = 12;

  var els = {
    form: document.getElementById("form"),
    deed: document.getElementById("deed"),
    total: document.getElementById("total"),
    rank: document.getElementById("rank"),
    rankGlyph: document.getElementById("rank-glyph"),
    verdict: document.getElementById("verdict"),
    delta: document.getElementById("delta"),
    line: document.getElementById("line"),
    tags: document.getElementById("tags"),
    log: document.getElementById("log"),
    reset: document.getElementById("reset")
  };

  var state = load();

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return { total: Number(parsed.total) || 0, log: Array.isArray(parsed.log) ? parsed.log : [] };
      }
    } catch (e) { /* ignore corrupt storage */ }
    return { total: 0, log: [] };
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* storage may be unavailable; app still works in-session */ }
  }

  function fmtDelta(d) {
    return (d >= 0 ? "+" : "") + d;
  }

  function renderScore() {
    els.total.textContent = state.total;
    els.total.style.color = state.total > 0 ? "var(--gain)" : state.total < 0 ? "var(--loss)" : "var(--ink)";
    var r = Aura.rankFor(state.total);
    els.rank.textContent = r.name;
    els.rankGlyph.textContent = r.glyph;
  }

  function renderLog() {
    els.log.innerHTML = "";
    for (var i = 0; i < state.log.length; i++) {
      var entry = state.log[i];
      var li = document.createElement("li");

      var text = document.createElement("span");
      text.className = "deed-text";
      text.textContent = entry.text;

      var delta = document.createElement("span");
      delta.className = "deed-delta " + (entry.delta >= 0 ? "gain" : "loss");
      delta.textContent = fmtDelta(entry.delta);

      li.appendChild(text);
      li.appendChild(delta);
      els.log.appendChild(li);
    }
  }

  function showVerdict(result) {
    els.delta.textContent = fmtDelta(result.delta);
    els.delta.className = "delta " + (result.delta >= 0 ? "gain" : "loss");
    els.line.textContent = result.line;

    els.tags.innerHTML = "";
    var unique = [];
    for (var i = 0; i < result.tags.length; i++) {
      if (unique.indexOf(result.tags[i]) === -1) unique.push(result.tags[i]);
    }
    for (var j = 0; j < unique.length; j++) {
      var span = document.createElement("span");
      span.textContent = unique[j];
      els.tags.appendChild(span);
    }

    els.verdict.classList.remove("hidden");
    // Retrigger the pop animation.
    els.verdict.classList.remove("pop");
    void els.verdict.offsetWidth;
    els.verdict.classList.add("pop");
  }

  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = els.deed.value.trim();
    if (!text) return;

    var result = Aura.judge(text);

    state.total += result.delta;
    state.log.unshift({ text: text, delta: result.delta });
    if (state.log.length > MAX_LOG) state.log.length = MAX_LOG;

    save();
    renderScore();
    renderLog();
    showVerdict(result);

    els.deed.value = "";
    els.deed.focus();
  });

  els.reset.addEventListener("click", function () {
    state = { total: 0, log: [] };
    save();
    renderScore();
    renderLog();
    els.verdict.classList.add("hidden");
  });

  // Initial paint.
  renderScore();
  renderLog();
})();
