// A small seeded random generator (mulberry32) so staged screenshot scenes and
// scattered props play out the same way every time a seed is given. The
// algorithm and its constants are unchanged: only the guards and comments
// around them are new, so a given seed still yields the same sequence.
export function createRandom(seed) {
  let state = seed >>> 0;
  // Seed 0 would still produce a sequence, but normalise it to a fixed
  // non-zero state so "seed 0" is explicit and reproducible, not accidental.
  if (state === 0) state = 0x9e3779b9;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(min, max) {
      // A reversed range is a caller mistake; swap the ends rather than
      // returning values outside the intended interval.
      const lo = Math.min(min, max);
      const hi = Math.max(min, max);
      return lo + next() * (hi - lo);
    },
    int(min, max) {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return Math.floor(next() * (hi - lo + 1)) + lo;
    },
    pick(items) {
      // An empty list has nothing to pick; return undefined explicitly
      // instead of indexing into it.
      if (!items || items.length === 0) return undefined;
      return items[Math.floor(next() * items.length)];
    },
  };
}
