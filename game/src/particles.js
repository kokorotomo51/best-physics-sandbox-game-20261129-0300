// Short-lived visual effects: dust puffs when sticks snap, sparks on hard hits,
// and screen shake that scales with the impact. Purely cosmetic; the physics
// never reads them. Motes are capped so a long collapse cannot grow the list
// without bound; staged scenes stay far below the cap, so their pixels are
// untouched by it.
const MAX_MOTES = 400;

export function createEffects() {
  const effects = {
    motes: [],
    shake: 0,

    burst(x, y, count, color, speed = 90) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = speed * (0.3 + Math.random() * 0.9);
        effects.motes.push({
          x, y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity - 40,
          life: 0.45 + Math.random() * 0.4,
          age: 0,
          size: 2 + Math.random() * 4,
          color,
        });
      }
      // Drop the oldest motes first when the cap is hit, keeping the newest
      // burst visible instead of silently discarding it.
      if (effects.motes.length > MAX_MOTES) {
        effects.motes.splice(0, effects.motes.length - MAX_MOTES);
      }
    },

    dust(x, y) {
      effects.burst(x, y, 9, '#c9b18a', 70);
    },

    sparks(x, y) {
      effects.burst(x, y, 6, '#ffd94d', 150);
    },

    addShake(amount) {
      // Negative or non-finite amounts must never reduce or poison the shake.
      if (!Number.isFinite(amount) || amount <= 0) return;
      effects.shake = Math.min(14, effects.shake + amount);
    },

    update(dt) {
      // Clamp the step so a single long frame cannot fling motes or drain
      // the shake in one jump; the fixed 1/60 s step is unaffected.
      const step = Math.max(0, Math.min(dt, 0.05));
      effects.shake = Math.max(0, effects.shake - step * 26);
      for (const mote of effects.motes) {
        mote.age += step;
        mote.x += mote.vx * step;
        mote.y += mote.vy * step;
        mote.vy += 260 * step;
        mote.vx *= 0.98;
      }
      effects.motes = effects.motes.filter((mote) => mote.age < mote.life);
    },

    offset() {
      if (effects.shake <= 0.1) return { x: 0, y: 0 };
      return {
        x: (Math.random() - 0.5) * effects.shake,
        y: (Math.random() - 0.5) * effects.shake,
      };
    },
  };
  return effects;
}
