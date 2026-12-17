# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, build-free 3D block-tiling puzzle game (three.js r128, vendored inline), a personal copy of the original at `https://aaffffffffff123-lang.github.io/block-puzzle/` (credited in the pause dialog). Share tags point to `https://dbsuarez.github.io/block-puzzle/`. There is no package.json, bundler, linter, or test framework. Edit the files directly; open `index.html` in a browser (or serve the folder with any static server) to run it.

## Commands

- `node tools/check-bin-rounds.cjs` — verifies the precomputed bin-stage rounds in `bin.js`: every hint plan is valid, and every base round has exactly one solution. Takes about 2 s. Run it after touching the round data, the decoder, or the shared geometry/cut functions.
- `node tools/check-bin-rounds.cjs --all` — also checks uniqueness for the derived (symmetry-transformed) rounds, not only the base rounds. Much slower.

The checker has no dependencies. It extracts source by text markers and runs it in a `vm` context: `const DIRS4 = …;`, `function normCells(` … `function partition(`, `function splitBySeam(` … `function solverUnit(` in `index.html`, and `const BIN_ROUNDS_RAW` … `function rescueAnswer(` in `bin.js`. Renaming or reordering those functions breaks the checker.

## Files

- `index.html` (~2 MB, ~8100 lines) — the whole main game in one inline `<script>`, plus CSS and UI markup. Several lines are huge embedded blobs: three.js (line ~408), `window.__PUZZLES__` (puzzle data), `window.__PIANO__` and `window.__SCREAM__` (base64 audio). Never read the file whole, and avoid printing those lines. Use grep with line numbers and `cut -c` to read it.
- `bin.js` — the "bin stage" (rescue rounds inside the trash bin, the kiln and tiles, the bin's society of discarded blocks). It is lazy-loaded once the player is at `BIN_UNLOCK_LEVEL` or above. The original game uses 20; this copy sets it to 1, so the bin stage is open from the start. `loadBinScript()` in `index.html` fetches it and runs it as a blob URL, with retries.
- `messages.js` — `blockPuzzleMessages`, the i18n catalog (`ko` is the fallback and source language; also `ja`, `en`, `zh-Hans`, `zh-Hant`). Values use `{name}` placeholders.
- `manifest.webmanifest`, `sw.js`, `icons/` — make the game an installable, offline web app. `sw.js` precaches the game files. Files with `?v=N` are served from the cache forever. The page itself is served from the cache and refreshed in the background, so a pushed update appears on the second launch. The service worker is skipped under `file:`.
- `game-i18n.js` — `createGameI18n()`, a generic helper shared with other games. It binds `data-i18n`, `data-i18n-aria-label`, `data-i18n-title`, and `data-i18n-content` attributes and stores the language choice under `bp.language`.

## Architecture

`index.html` is organized into numbered sections marked `/* ---------- N. name ---------- */`. Grep for `/\* ---------- ` to navigate. The numbering is not strictly in file order (for example 15b/15c/9c/19g appear late). The main sections are:

- **1–1d: puzzle logic** (no three.js). Levels come from `levelSpec(L)` → `buildPuzzle(spec)`. The first 18 levels follow `RAMP` across six `TIERS` (board size n, pieces k, decoy pieces `left`). Each tier first draws from hand-made sets in `__PUZZLES__` (`dataPuzzle`, with 8 symmetries applied by `decode`). Later levels are procedurally generated (`generatePuzzle`). From level 2 on, `withCuts` changes puzzles so they need 1–2 scissor cuts. A cut is one straight seam across a block (`splitBySeam`, `cutOptions`). `solveTiling` is an exact-cover solver that allows optional cuts and is used to check that solutions are unique.
- **2–9: rendering.** Scene, board tray, the bin, block "characters" with faces and moods, cut-surface (meat/flesh) materials, mesh slicing, layout and camera, particles, juice, and puddles.
- **10–19: gameplay.** Piece rules, animation, level setup, input (drag/tap), hints, cutting, disposing of pieces in the sensor bin, level clear, and the "tower" of finished boards.
- **20–23.** The per-frame update, procedural sound (`SND`), the DOM UI, and boot plus the main loop.

**The bin.js contract.** `createBinStage(engine)` receives one large object of host functions and state from `initBinStage()` in `index.html`, and returns its own API. When bin.js needs a new host symbol, add it to both the destructuring at the top of `bin.js` and the object passed in `initBinStage()`. Bin rounds are precomputed and encoded one per line in `BIN_ROUNDS_RAW`, decoded by `decodeRound`/`rescuePuzzle(T)`. Rounds beyond the base set are symmetry variants (`symRound`).

**Persistence.** Everything is in `localStorage` under `bp.*` keys, such as `bp.level`, `bp.clear`, `bp.tower`, `bp.clock`, `bp.bin`, `bp.tiles`, `bp.stains`, `bp.sci`, `bp.sound`, `bp.cutKnown`, `bp.splashStyle`, and `bp.language`. Saved records carry a `v` field. Keep loaders tolerant of old or missing data. Every storage access is wrapped in try/catch.

## Conventions

- **Cache busting.** Scripts and assets are referenced with `?v=N` (`messages.js?v=18`, `game-i18n.js?v=2`, `BIN_SCRIPT = 'bin.js?v=20'`, `favicon.png?v=1`). Bump the number when you change the file, or returning players keep the stale copy. Also update the same URL in `PRECACHE` in `sw.js` and bump its `CACHE` name, or the installed app won't have the new file offline.
- **User-facing text.** Add a key to every language in `messages.js`. Don't hardcode strings. Static markup keeps the Korean text inline as a pre-i18n fallback. In code, use `gameText.bind(element, key, values)` so the text re-renders when the language changes.
- Comments are terse prose explaining intent. Code style is dense: many single-line functions, with short names in the puzzle and geometry code.
