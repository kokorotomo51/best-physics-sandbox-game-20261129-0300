// Procedural sound effects with WebAudio: no audio files, no network. The
// context is created on the first user gesture; every call before that is a
// silent no-op, which keeps headless screenshot runs quiet.
export function createAudio() {
  const audio = {
    context: null,

    unlock() {
      if (audio.context) {
        if (audio.context.state === 'suspended') audio.context.resume().catch(() => {});
        return;
      }
      try {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return;
        audio.context = new Ctor();
      } catch {
        audio.context = null;
      }
    },

    /** True once a usable context exists and is not closed. */
    get ready() {
      return Boolean(audio.context) && audio.context.state !== 'closed';
    },

    tone(frequency, duration, type, gain, slideTo) {
      if (!audio.ready) return;
      // exponentialRampToValueAtTime rejects non-positive targets, so only
      // slide when the destination is a usable positive frequency; a bad
      // slide target must never silence the tone by throwing.
      const slide = Number.isFinite(slideTo) && slideTo > 0 ? slideTo : null;
      try {
        const now = audio.context.currentTime;
        const oscillator = audio.context.createOscillator();
        const amp = audio.context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, now + duration);
        amp.gain.setValueAtTime(gain, now);
        amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        oscillator.connect(amp).connect(audio.context.destination);
        oscillator.start(now);
        oscillator.stop(now + duration);
      } catch {
        // Audio is decoration: never let it break the game.
      }
    },

    thud(strength) {
      audio.tone(90 + strength * 40, 0.12, 'sine', 0.12 + strength * 0.2, 45);
    },

    crack() {
      audio.tone(1400, 0.07, 'square', 0.06, 300);
    },

    pop() {
      audio.tone(520, 0.08, 'triangle', 0.1, 760);
    },

    chime() {
      audio.tone(660, 0.16, 'sine', 0.12);
      // Re-check readiness inside each delayed note: if the context was
      // closed in between, tone() stays silent instead of scheduling on a
      // dead context.
      setTimeout(() => { if (audio.ready) audio.tone(880, 0.22, 'sine', 0.12); }, 90);
      setTimeout(() => { if (audio.ready) audio.tone(1320, 0.3, 'sine', 0.1); }, 190);
    },
  };
  return audio;
}
