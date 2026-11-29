// Lullock: one slow rotating puzzle that dims you to sleep.
// The session is a single ring of eight petals. Swap petals to settle them into
// dusk order; as they settle, the room dims and the hum quiets; when the last one
// settles, the ring rests and a short breathing cue closes the session.
// No score, no timer, no fail state, no fast action.

import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { createBreath } from './breath.js';
import { readShotParams, shotState, freshScramble } from './shots.js';
import { swapPetals, settledCount, allSettled, PETAL_COUNT } from './puzzle.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const fallback = document.getElementById('fallback');

// Without a canvas there is no game; say so plainly instead of failing quietly.
if (!canvas || !canvas.getContext) {
  if (fallback) fallback.hidden = false;
  throw new Error('Lullock needs a canvas to play.');
}

const renderer = createRenderer(canvas);
const sound = createSound();
const breath = createBreath();

// ---- session state -------------------------------------------------------

const { shot, seed } = readShotParams(window.location.search);
const preset = shot === null ? null : shotState(shot, seed);

const session = {
  // One slow turn: the ring drifts at about two and a half degrees a second.
  ringAngle: preset ? preset.ringAngle : 0,
  ringSpeed: 0.043,
  petals: preset ? preset.petals : freshScramble(),
  phase: preset ? preset.phase : 'play',
  // Which slot the highlight rests on, and which petal is lifted, if any.
  selectedSlot: 0,
  liftedSlot: null,
  // Progress eases toward the settled share, so the dim and the quiet arrive
  // gradually, never in a jump.
  progress: 0,
  dim: 0,
  // Seconds since the ring settled, before the breathing cue fades in.
  settledFor: 0,
  // The last swap, for the status line's gentle narration.
  lastSwap: null,
  frozen: Boolean(preset && preset.frozen),
};

for (const petal of session.petals) {
  petal.displaySlot = petal.slot;
  petal.lift = 0;
}
if (preset && preset.phase === 'breathing') {
  breath.elapsed = preset.breathElapsed ?? 2;
  breath.phaseTime = preset.breathElapsed ?? 2;
  breath.inhaling = true;
  session.progress = 1;
  session.dim = 1;
}
session.progress = settledCount(session.petals) / PETAL_COUNT;
session.dim = session.progress;

// ---- words ---------------------------------------------------------------

function statusText() {
  const settled = settledCount(session.petals);
  if (session.phase === 'breathing') {
    return breath.done
      ? 'The ring is settled. Three slow breaths, done. Goodnight.'
      : `The ring is settled. ${breath.caption()}`;
  }
  if (settled === 0) return 'The ring is turning, slowly. Settle the petals into dusk order.';
  if (settled === PETAL_COUNT) return 'The last petal settles. The room dims…';
  if (settled >= 6) return `${settled} of ${PETAL_COUNT} petals settled — the room is dimming, the hum is softening.`;
  if (settled >= 3) return `${settled} of ${PETAL_COUNT} petals settled — the light is lowering, gently.`;
  return `${settled} of ${PETAL_COUNT} petals settled. The ring keeps turning, slowly.`;
}

function hintText() {
  if (session.phase === 'breathing') return breath.done ? '' : 'Follow the circle. In… and out…';
  if (session.liftedSlot !== null) return 'A petal is lifted — choose a slot to set it down, or press Space again to let go.';
  return 'Click a petal, then another, to swap them · ← → to choose · Space to lift and set down · M for sound';
}

function soundText() {
  if (sound.muted) return 'sound off — press M to bring the hum back';
  if (session.progress > 0.66) return 'the hum is nearly a whisper now';
  if (session.progress > 0.33) return 'the hum is softening as the ring settles';
  return 'a low hum plays — it quiets as the ring settles';
}

// ---- the moves -----------------------------------------------------------

function petalAt(slot) {
  return session.petals.find((p) => p.slot === slot);
}

function liftOrDrop(slot) {
  if (session.phase !== 'play') return;
  sound.start();
  if (session.liftedSlot === null) {
    session.liftedSlot = slot;
    session.selectedSlot = slot;
    const petal = petalAt(slot);
    if (petal) petal.lift = 1;
  } else if (session.liftedSlot === slot) {
    const petal = petalAt(slot);
    if (petal) petal.lift = 0;
    session.liftedSlot = null;
  } else {
    doSwap(session.liftedSlot, slot);
  }
}

function doSwap(from, to) {
  const before = settledCount(session.petals);
  const moved = swapPetals(session.petals, from, to);
  if (!moved) return;
  for (const petal of session.petals) {
    if (petal.slot === from || petal.slot === to) {
      petal.lift = 0;
    }
  }
  session.liftedSlot = null;
  session.selectedSlot = to;
  session.lastSwap = { from, to };
  const settled = settledCount(session.petals);
  sound.progress = settled / PETAL_COUNT;
  // Only a swap that settles another petal earns a chime.
  if (settled > before) sound.chime(settled);
  sound.update();
}

function stepSelection(direction) {
  if (session.phase !== 'play') return;
  sound.start();
  if (session.liftedSlot !== null) {
    // A lifted petal travels with the highlight, to the slot it will land in.
    const from = session.liftedSlot;
    const to = (from + direction + PETAL_COUNT) % PETAL_COUNT;
    const before = settledCount(session.petals);
    session.selectedSlot = to;
    session.liftedSlot = to;
    // Move the lifted petal's display along with it, one slot at a time.
    const petal = session.petals.find((p) => p.slot === from);
    if (petal) {
      petal.slot = to;
      petal.displaySlot = (petal.displaySlot ?? from) + direction;
      const other = session.petals.find((p) => p !== petal && p.slot === to);
      if (other) {
        other.slot = from;
        other.displaySlot = (other.displaySlot ?? to) - direction;
      }
      petal.settled = petal.hue === petal.slot;
      if (other) other.settled = other.hue === other.slot;
    }
    session.lastSwap = { from, to };
    const settled = settledCount(session.petals);
    sound.progress = settled / PETAL_COUNT;
    if (settled > before) sound.chime(settled);
    sound.update();
    return;
  }
  session.selectedSlot = (session.selectedSlot + direction + PETAL_COUNT) % PETAL_COUNT;
}

function confirmKey() {
  if (session.phase === 'breathing') {
    if (breath.done) restart();
    return;
  }
  liftOrDrop(session.selectedSlot);
}

function restart() {
  session.petals = freshScramble();
  for (const petal of session.petals) {
    petal.displaySlot = petal.slot;
    petal.lift = 0;
  }
  session.phase = 'play';
  session.ringAngle = 0;
  session.selectedSlot = 0;
  session.liftedSlot = null;
  session.progress = settledCount(session.petals) / PETAL_COUNT;
  session.dim = session.progress;
  session.settledFor = 0;
  breath.reset();
  sound.progress = session.progress;
  sound.update();
}

// ---- input wiring --------------------------------------------------------

createInput(canvas, {
  ringAngle: () => session.ringAngle,
  ringRadius: () => renderer.RING_RADIUS,
  press(slot) {
    if (session.phase === 'breathing') {
      if (breath.done) restart();
      return;
    }
    session.selectedSlot = slot;
    liftOrDrop(slot);
  },
  swap(from, to) {
    if (session.phase === 'play') doSwap(from, to);
  },
  step(direction) {
    stepSelection(direction);
  },
  confirm() {
    confirmKey();
  },
  toggleSound() {
    sound.start();
    sound.toggleMute();
  },
});

canvas.addEventListener('pointerdown', () => sound.start(), { once: false });

// ---- the loop ------------------------------------------------------------

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  const time = now / 1000;

  if (session.phase === 'play' && !session.frozen) {
    session.ringAngle += session.ringSpeed * dt;
  }

  // Petals ease toward their slots, about a second a slot — never a snap.
  // The display slot is kept near its target across the ring's seam, so a petal
  // never spins the long way around to reach the slot beside it.
  for (const petal of session.petals) {
    const target = petal.slot;
    let display = petal.displaySlot ?? target;
    if (target - display > PETAL_COUNT / 2) display += PETAL_COUNT;
    else if (display - target > PETAL_COUNT / 2) display -= PETAL_COUNT;
    const diff = target - display;
    if (Math.abs(diff) < 0.002) {
      petal.displaySlot = target;
    } else {
      petal.displaySlot = display + diff * Math.min(1, dt * 3.2);
    }
    if (petal.lift > 0 && session.liftedSlot !== petal.slot) petal.lift = Math.max(0, petal.lift - dt * 2);
    if (petal.lift < 1 && session.liftedSlot === petal.slot) petal.lift = Math.min(1, petal.lift + dt * 2);
  }

  // Progress and dim ease toward the settled share, a few seconds behind it.
  const targetProgress = settledCount(session.petals) / PETAL_COUNT;
  session.progress += (targetProgress - session.progress) * Math.min(1, dt * 0.5);
  session.dim = session.progress;
  sound.progress = session.progress;
  sound.update();

  if (session.phase === 'play' && allSettled(session.petals) && !session.frozen) {
    session.settledFor += dt;
    if (session.settledFor > 2.5) {
      session.phase = 'breathing';
      breath.reset();
    }
  }

  if (session.phase === 'breathing' && !session.frozen) {
    breath.update(dt);
  }

  const view = {
    petals: session.petals,
    ringAngle: session.ringAngle,
    selectedSlot: session.phase === 'play' ? session.selectedSlot : null,
    liftedSlot: session.liftedSlot,
    phase: session.phase,
    breath,
    dim: session.dim,
    progress: session.progress,
    statusLine: statusText(),
    hintLine: hintText(),
    soundLine: soundText(),
  };
  renderer.draw(view, time);
  const spoken = `${view.statusLine} ${view.hintLine}`;
  if (statusLine.textContent !== spoken) statusLine.textContent = spoken;

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
