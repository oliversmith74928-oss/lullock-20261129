// Screenshot presets, so the three pictures the maker takes show the session as
// it goes: near its start, dimmed and quieted later on, and the closing breathing
// cue. Open the game with ?shot=start, ?shot=dimmed or ?shot=breathing (and an
// optional ?seed= number for a fixed scramble). Without a shot, the game plays
// normally from a fresh scramble.

import { makeRandom } from './random.js';
import { scrambledPetals, nearlySettledPetals } from './puzzle.js';

export function readShotParams(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seedText = params.get('seed');
  const seed = seedText === null ? 7 : Number.parseInt(seedText, 10) || 7;
  return { shot: shot === 'start' || shot === 'dimmed' || shot === 'breathing' ? shot : null, seed };
}

// Build the opening state for a screenshot preset. Returns null for normal play.
export function shotState(shot, seed) {
  if (shot === 'start') {
    return {
      petals: scrambledPetals(makeRandom(seed)),
      ringAngle: 0.35,
      frozen: true,
      phase: 'play',
    };
  }
  if (shot === 'dimmed') {
    return {
      petals: nearlySettledPetals(),
      ringAngle: 0.9,
      frozen: true,
      phase: 'play',
    };
  }
  if (shot === 'breathing') {
    // A settled ring behind the breathing cue: every petal home, ring at rest.
    const petals = scrambledPetals(makeRandom(seed));
    petals.forEach((petal) => {
      petal.hue = petal.slot;
      petal.settled = true;
    });
    return {
      petals,
      ringAngle: 0.35,
      frozen: true,
      phase: 'breathing',
      // Mid-inhale, so the circle reads large and calm in the picture.
      breathElapsed: 2.0,
    };
  }
  return null;
}

// A fresh scramble for normal play: the seed changes with the day, so each
// evening's ring is a new one, but never the same scramble twice in a row.
export function freshScramble() {
  const daySeed = Math.floor(Date.now() / 86400000);
  const random = makeRandom(daySeed * 97 + 13);
  return scrambledPetals(random);
}
