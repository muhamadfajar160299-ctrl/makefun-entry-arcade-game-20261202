// Void Harvest — small seeded random numbers.
//
// The game normally draws its seed from the clock, but `?seed=1234` in the
// address bar replays one exact layout: useful when a screenshot has to be
// retaken, and it keeps the menu's background drift reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromLocation() {
  try {
    const q = new URLSearchParams(window.location.search);
    const s = q.get("seed");
    if (s !== null && s !== "") return Number(s) >>> 0;
  } catch {
    // No location (or no search): fall through to a clock seed.
  }
  return (Date.now() % 2147483647) >>> 0;
}

// Pick a value in [min, max) from a rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one entry of an array, uniformly.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
