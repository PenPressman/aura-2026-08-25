# Aura Verdict

A single-page toy that judges your life choices. Type what you just did —
*"woke up at 5am and cleaned the whole kitchen"* or *"drunk texted my ex
again"* — and the cosmos dramatically awards or subtracts **aura points**,
updates your running total, and assigns you a rank from **Voidbound** all the
way up to **Ascended**.

It's a self-contained web page: no backend, no build step, no accounts. Your
running tally is saved in your browser's `localStorage`, so it survives a
refresh.

## How it works

Each deed is scored by a keyword heuristic (kindness, discipline, and vitality
earn aura; sloth, chaos, and doomscrolling drain it) nudged by a small
"cosmic wobble." The wobble is seeded from the text itself, so the **same
input always produces the same verdict** — the judge is capricious but fair.

## How to run

It's a static page. Just open it:

```
# from the project directory
open index.html        # macOS
xdg-open index.html    # Linux
```

Or serve it locally if your browser restricts `file://`:

```
python3 -m http.server 8000
# then visit http://localhost:8000
```

No dependencies to install.

## Running the tests

The scoring engine and a page smoke-check are covered by a zero-dependency
Node test:

```
node test.js
```

Expected output ends with:

```
All 10 tests passed.
```

## What "working correctly" looks like

- Opening `index.html` shows the scoreboard at **0 / Neutral**.
- Typing `helped a stranger and studied for an hour` then pressing **Judge me**
  produces a **positive** verdict (green `+` number), a flavor line, and tags
  like `kindness` and `growth`; the total rises and the log gains a row.
- Typing `overslept and doomscrolled all day` produces a **negative** verdict
  (pink `−` number); the total drops.
- Refreshing the page keeps your total and log (persisted in `localStorage`);
  **Reset** clears them back to 0.
- `node test.js` reports **All 10 tests passed.**

## Files

- `index.html` — the page
- `styles.css` — starfield styling
- `aura.js` — the scoring engine (shared by the page and the tests)
- `app.js` — browser wiring (state, rendering, storage)
- `test.js` — automated tests
