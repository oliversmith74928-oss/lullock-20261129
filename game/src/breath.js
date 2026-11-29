// The closing breathing cue: three slow breaths, in and out, then goodnight.
// One breath is four seconds in and six seconds out — slow enough to follow with
// tired eyes. The cue never rushes: it is the last thing the session does.

export const BREATHS_TOTAL = 3;
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;

export function createBreath() {
  return {
    // Seconds since the cue began. In shot mode the caller sets this directly.
    elapsed: 0,
    // Which breath we are on, 0-based, and whether it is an inhale.
    breathIndex: 0,
    inhaling: true,
    // Seconds into the current half-breath.
    phaseTime: 0,
    done: false,

    reset() {
      this.elapsed = 0;
      this.breathIndex = 0;
      this.inhaling = true;
      this.phaseTime = 0;
      this.done = false;
    },

    // Advance the cue by `dt` seconds. Returns true while the cue is still going.
    update(dt) {
      if (this.done) return false;
      this.elapsed += dt;
      this.phaseTime += dt;
      const phaseLength = this.inhaling ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
      if (this.phaseTime >= phaseLength) {
        this.phaseTime = 0;
        if (this.inhaling) {
          this.inhaling = false;
        } else {
          this.breathIndex += 1;
          this.inhaling = true;
          if (this.breathIndex >= BREATHS_TOTAL) {
            this.done = true;
            return false;
          }
        }
      }
      return true;
    },

    // 0 (fully out) to 1 (fully in): how big the breathing circle should be.
    // Eased, so it swells and settles instead of snapping.
    circleScale() {
      const phaseLength = this.inhaling ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
      const t = Math.min(1, Math.max(0, this.phaseTime / phaseLength));
      const eased = t * t * (3 - 2 * t);
      return this.inhaling ? 0.45 + 0.55 * eased : 1 - 0.55 * eased;
    },

    // The words the cue shows, paced to the breath it is on.
    label() {
      if (this.done) return 'Goodnight.';
      if (this.inhaling) return 'Breathe in…';
      return 'Breathe out…';
    },

    // "Breath 1 of 3", for the small caption under the circle.
    caption() {
      if (this.done) return 'The ring is settled. Sleep well.';
      return `Slow breath ${Math.min(BREATHS_TOTAL, this.breathIndex + 1)} of ${BREATHS_TOTAL} — nothing left to do.`;
    },
  };
}
