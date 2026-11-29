# Lullock — the bedtime puzzle that dims you to sleep

[![u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/oliversmith74928-oss/lullock-20261129/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/oliversmith74928-oss/lullock-20261129/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a slow bedtime puzzle for an adult who plays to switch off. One session
is one slowly turning ring of eight soft petals. Swap petals — click two, or lift
one with Space and set it down — until they settle into dusk order, from pale gold
to night blue. As each petal settles, the room dims and the low hum quiets, a little
at a time, never in a jump. When the last petal settles, the ring rests and three
slow breaths close the session: breathe in… breathe out… goodnight.

There is no score, no timer, no fail state and no fast action. The whole point is
a calm wind down.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome, or
run `node serve.ts` and open http://localhost:8080.

- **Mouse:** click a petal to lift it, click another slot to swap them there.
- **Keyboard:** ← → move the highlight, Space lift and set down, M toggle sound.
- **Sound:** a low synthesized hum (WebAudio, no sound files) that quiets as the
  ring settles, and one soft chime when a petal finds its place. It starts only
  after your first click or key press.

## Screenshots

The three pictures in `screenshots/` show the session as it goes: near its start,
dimmed and quieted later on, and the closing breathing cue. Open the game with
`?shot=start`, `?shot=dimmed` or `?shot=breathing` (plus an optional `?seed=`) to
see each moment exactly as photographed.

## Files

- `game/` — the whole app, plain static files, no build step, no network.
  - `src/main.js` — session state and the game loop.
  - `src/puzzle.js` — the petals, the dusk order, swaps and settling.
  - `src/render.js` — the dusk sky, the turning ring, the dim, the breathing cue.
  - `src/audio.js` — the hum and the chime, synthesized with WebAudio.
  - `src/breath.js` — the closing breathing cue.
  - `src/input.js` — mouse and keyboard.
  - `src/shots.js` — the `?shot=` presets for the screenshots.
  - `src/random.js` — a small seeded random source.
- `main.ts` — hands the app in: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, standard library only).
- `screenshots/` — three real renders of the app's own code in a browser.
