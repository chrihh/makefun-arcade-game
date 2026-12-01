// Procedural sound: every effect is a few oscillators shaped in code, so the game
// ships no audio files. Everything is guarded: in a browser with no audio (or before
// the first gesture) the calls simply do nothing.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  /** A short tone that slides from `from` Hz to `to` Hz over `seconds`. */
  function tone(from, to, seconds, type, gainValue) {
    const ctx = ensure();
    if (ctx === null || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // Sound is garnish; a failure here must never break the game.
    }
  }

  return {
    shoot() {
      tone(880, 320, 0.08, 'square', 0.05);
    },
    pop() {
      tone(220, 40, 0.18, 'sawtooth', 0.09);
    },
    core() {
      tone(660, 990, 0.12, 'sine', 0.08);
    },
    power() {
      tone(440, 1320, 0.25, 'triangle', 0.09);
    },
    hit() {
      tone(160, 50, 0.3, 'sawtooth', 0.12);
    },
    wave() {
      tone(330, 660, 0.2, 'triangle', 0.07);
    },
  };
}
