// The puzzle model: eight soft petals around one ring, to be settled into dusk order.
// A petal is settled when the hue it carries sits in the slot that hue belongs to.
// There is no score, no timer and no fail state — settling is the whole game.

export const PETAL_COUNT = 8;

// Dusk order, from the last light of the day to the deep of night. Each entry is the
// petal's hue, its soft fill, and the name the status line uses for it.
export const DUSK_ORDER = [
  { name: 'pale gold', fill: '#e8c98a', glow: '#f4dcab' },
  { name: 'amber', fill: '#e0a878', glow: '#eec39c' },
  { name: 'peach', fill: '#d99a8e', glow: '#eab6a8' },
  { name: 'rose', fill: '#c98a9b', glow: '#ddaab8' },
  { name: 'mauve', fill: '#b08aa8', glow: '#c6a4c0' },
  { name: 'lavender', fill: '#9a92bd', glow: '#b3abd0' },
  { name: 'periwinkle', fill: '#8798c4', glow: '#a2b0d4' },
  { name: 'night blue', fill: '#6f87b3', glow: '#8ba0c6' },
];

// A petal carries one hue (its index into DUSK_ORDER) and lives in one slot.
export function newPetal(hue) {
  return { hue, slot: -1, settled: false, lift: 0, wobble: 0 };
}

// Scramble the petals with the given seeded random source. The scramble is never
// already solved, and never leaves a petal sitting in its own slot by accident of
// a single swap: it shuffles until at least three petals are out of place.
export function scrambledPetals(random) {
  const hues = DUSK_ORDER.map((_, i) => i);
  let order = hues;
  let misplaced = 0;
  do {
    order = shuffleOrder(hues, random);
    misplaced = order.filter((hue, slot) => hue !== slot).length;
  } while (misplaced < 3);
  return order.map((hue, slot) => {
    const petal = newPetal(hue);
    petal.slot = slot;
    petal.settled = hue === slot;
    return petal;
  });
}

// A near-finished ring for the dimmed screenshot: six petals settled, the last two
// swapped with each other, so the scene is dim and quiet but not yet done.
export function nearlySettledPetals() {
  const petals = DUSK_ORDER.map((_, slot) => {
    const petal = newPetal(slot);
    petal.slot = slot;
    petal.settled = true;
    return petal;
  });
  // Swap the last two hues so exactly six are settled.
  petals[6].hue = 7;
  petals[7].hue = 6;
  petals[6].settled = false;
  petals[7].settled = false;
  return petals;
}

function shuffleOrder(items, random) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Swap the petals sitting in slots `a` and `b`, then refresh which are settled.
export function swapPetals(petals, a, b) {
  if (a === b) return false;
  const petalA = petals.find((p) => p.slot === a);
  const petalB = petals.find((p) => p.slot === b);
  if (!petalA || !petalB) return false;
  petalA.slot = b;
  petalB.slot = a;
  petalA.settled = petalA.hue === petalA.slot;
  petalB.settled = petalB.hue === petalB.slot;
  return true;
}

// How many petals sit where they belong, from 0 to PETAL_COUNT.
export function settledCount(petals) {
  return petals.reduce((n, p) => n + (p.settled ? 1 : 0), 0);
}

export function allSettled(petals) {
  return settledCount(petals) === PETAL_COUNT;
}
