// Void Harvest — tiny WebAudio synth.
//
// No sound files: every blip is an oscillator shaped in code. Audio starts
// only after the player's first gesture (browsers demand that), and every
// call is guarded so a browser without audio still plays fine.
export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freqA, freqB, dur, type, gain) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === "suspended") void c.resume();
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqA, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    // The player's first click or keypress warms the context up.
    unlock() {
      ensure();
    },
    collect(combo) {
      // Pitch climbs with the combo: the streak sounds like a streak.
      const base = 520 + Math.min(combo, 10) * 45;
      blip(base, base * 1.6, 0.09, "sine", 0.12);
    },
    rare() {
      blip(880, 1320, 0.16, "triangle", 0.14);
    },
    hit() {
      blip(220, 55, 0.28, "sawtooth", 0.2);
    },
    powerup() {
      blip(440, 880, 0.18, "triangle", 0.14);
      blip(660, 1320, 0.22, "sine", 0.1);
    },
    wave() {
      blip(330, 495, 0.25, "square", 0.08);
    },
    over() {
      blip(392, 98, 0.7, "sawtooth", 0.16);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
