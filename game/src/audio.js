// The sound of the room: a low, soft hum that quiets as the ring settles, and a
// single gentle chime when a petal finds its place. Everything is synthesized with
// WebAudio — no sound files — and nothing starts until the player first touches
// the game, so the browser's autoplay rules are respected.

const HUM_FREQUENCIES = [110, 164.81, 220.5]; // A2, E3, A3 — a soft open chord.
const CHIME_NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5]; // C major pentatonic-ish ladder.

export function createSound() {
  const sound = {
    context: null,
    humGain: null,
    masterGain: null,
    started: false,
    muted: false,
    // progress 0 (bright, full hum) to 1 (settled, nearly silent).
    progress: 0,

    // Begin the hum. Called from the first pointer or key gesture, never before.
    start() {
      if (this.started) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const context = new AudioContext();
        const master = context.createGain();
        master.gain.value = this.muted ? 0 : 1;
        master.connect(context.destination);
        const humGain = context.createGain();
        humGain.gain.value = this.humLevel();
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        filter.connect(humGain);
        humGain.connect(master);
        HUM_FREQUENCIES.forEach((frequency, index) => {
          const voice = context.createOscillator();
          voice.type = 'sine';
          voice.frequency.value = frequency;
          voice.detune.value = index === 2 ? 4 : -3;
          const voiceGain = context.createGain();
          voiceGain.gain.value = index === 0 ? 0.5 : 0.22;
          voice.connect(voiceGain);
          voiceGain.connect(filter);
          voice.start();
        });
        this.context = context;
        this.humGain = humGain;
        this.masterGain = master;
        this.started = true;
      } catch {
        // Silence is fine: the game plays fully without sound.
        this.context = null;
      }
    },

    // The hum's level, from a soft presence down to a whisper as progress grows.
    humLevel() {
      return 0.16 * (1 - this.progress) + 0.02;
    },

    // Ease the hum toward the level the current progress asks for.
    update() {
      if (!this.context || !this.humGain) return;
      try {
        const target = this.humLevel();
        this.humGain.gain.setTargetAtTime(target, this.context.currentTime, 0.8);
      } catch {
        // A suspended context simply stays quiet.
      }
    },

    // One soft chime, pitched by how many petals are settled, so the room sounds
    // a little higher and lighter as it nears sleep.
    chime(settled) {
      if (!this.context || this.muted) return;
      try {
        const note = CHIME_NOTES[Math.max(0, Math.min(CHIME_NOTES.length - 1, settled - 1))];
        const voice = this.context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = note;
        const gain = this.context.createGain();
        const now = this.context.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        voice.connect(gain);
        gain.connect(this.masterGain);
        voice.start(now);
        voice.stop(now + 2.5);
      } catch {
        // A missed chime is never worth an error.
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain && this.context) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, this.context.currentTime, 0.1);
      }
      return this.muted;
    },
  };
  return sound;
}
