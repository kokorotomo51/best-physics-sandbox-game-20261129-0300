// Verlet particle physics: points, distance sticks (beams, ropes), round bodies
// (balls, wrecking weights) and boxy crates built from corner points. Sticks snap
// when stretched past their material's break strain, which is what makes
// structures collapse instead of stretching forever. The numeric constants
// below are the tuned values the staged scenes were captured with; renaming
// them here changes no behaviour, only readability.
import { CONSTRAINT_ITERATIONS, GRAVITY, MATERIAL, WORLD } from './config.js';

// Per-step velocity retention (1 = no damping) and the fraction of sliding
// velocity kept after a ground contact. Kept as names so the step and
// collision code below read as intent rather than bare literals.
const VELOCITY_RETENTION = 0.999;
const GROUND_SLIDE_RETENTION = 0.72;

let nextPieceId = 1;

export function createPhysics() {
  const physics = {
    particles: [],
    sticks: [],
    pieces: [],

    reset() {
      physics.particles.length = 0;
      physics.sticks.length = 0;
      physics.pieces.length = 0;
    },

    groundYAt(x) {
      if (x > WORLD.ditchLeft && x < WORLD.ditchRight) return WORLD.ditchFloorY;
      return WORLD.groundY;
    },

    addPiece(kind, label) {
      const piece = { id: nextPieceId, kind, label: label ?? kind, particles: [], sticks: [] };
      nextPieceId += 1;
      physics.pieces.push(piece);
      return piece;
    },

    addParticle(x, y, radius, mass, piece) {
      const particle = {
        x, y, px: x, py: y,
        r: radius,
        invMass: mass > 0 ? 1 / mass : 0,
        pinned: false, ax: x, ay: y,
        piece,
      };
      physics.particles.push(particle);
      if (piece) piece.particles.push(particle);
      return particle;
    },

    addStick(a, b, kind, piece) {
      const stick = {
        a, b, kind,
        rest: Math.hypot(b.x - a.x, b.y - a.y),
        broken: false,
        strain: 0,
        piece,
      };
      physics.sticks.push(stick);
      if (piece) piece.sticks.push(stick);
      return stick;
    },

    removePiece(piece) {
      // A null/foreign piece is a no-op: callers erase whatever the pointer
      // found, and removing nothing must never drop the whole world.
      if (!piece || !physics.pieces.includes(piece)) return;
      const doomed = new Set(piece.particles);
      physics.particles = physics.particles.filter((p) => !doomed.has(p));
      physics.sticks = physics.sticks.filter((s) => !doomed.has(s.a) && !doomed.has(s.b));
      physics.pieces = physics.pieces.filter((p) => p !== piece);
    },

    nearestParticle(x, y, maxDist) {
      let best = null;
      let bestDist = maxDist;
      for (const p of physics.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
      return best;
    },

    pieceNear(x, y, maxDist) {
      const particle = physics.nearestParticle(x, y, maxDist);
      return particle ? particle.piece : null;
    },

    /** Advance one fixed step. `events` collects {type, x, y, strength} for effects. */
    step(dt, gravityOn, events) {
      const dt2 = dt * dt;
      for (const p of physics.particles) {
        if (p.pinned) {
          p.x = p.ax;
          p.y = p.ay;
          p.px = p.ax;
          p.py = p.ay;
          continue;
        }
        const vx = (p.x - p.px) * VELOCITY_RETENTION;
        const vy = (p.y - p.py) * VELOCITY_RETENTION;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + (gravityOn ? GRAVITY * dt2 : 0);
      }

      for (let iteration = 0; iteration < CONSTRAINT_ITERATIONS; iteration += 1) {
        for (const stick of physics.sticks) {
          if (stick.broken) continue;
          const { a, b } = stick;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.0001;
          if (stick.kind === 'rope' && dist <= stick.rest) continue;
          dx /= dist;
          dy /= dist;
          const diff = dist - stick.rest;
          const w = a.invMass + b.invMass;
          if (w === 0) continue;
          const stiffness = stick.kind === 'rope' ? 0.9 : 1;
          const pull = (diff * stiffness) / w;
          a.x += dx * pull * a.invMass;
          a.y += dy * pull * a.invMass;
          b.x -= dx * pull * b.invMass;
          b.y -= dy * pull * b.invMass;
        }
      }

      physics.collide(events);
      physics.checkBreaks(events);
    },

    collide(events) {
      const { particles, sticks } = physics;
      for (const p of particles) {
        const gy = physics.groundYAt(p.x);
        if (p.y + p.r > gy) {
          p.y = gy - p.r;
          // Ground friction: drag the previous position toward the current one.
          p.px = p.x - (p.x - p.px) * GROUND_SLIDE_RETENTION;
        }
        if (p.x - p.r < 0) p.x = p.r;
        if (p.x + p.r > WORLD.width) p.x = WORLD.width - p.r;
        if (p.y - p.r < 0) p.y = p.r;
      }

      // Round bodies (balls, weights) bounce off each other.
      const rounds = particles.filter((p) => p.r >= 10);
      for (let i = 0; i < rounds.length; i += 1) {
        for (let j = i + 1; j < rounds.length; j += 1) {
          const a = rounds[i];
          const b = rounds[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const overlap = a.r + b.r - dist;
          if (overlap <= 0 || dist === 0) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          const w = a.invMass + b.invMass;
          if (w === 0) continue;
          a.x -= nx * overlap * (a.invMass / w);
          a.y -= ny * overlap * (a.invMass / w);
          b.x += nx * overlap * (b.invMass / w);
          b.y += ny * overlap * (b.invMass / w);
          if (overlap > 3 && events) {
            events.push({ type: 'impact', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, overlap / 14) });
          }
        }
      }

      // Round bodies push against sticks (beams, crate edges, ropes).
      for (const rp of rounds) {
        for (const stick of sticks) {
          if (stick.broken || stick.kind === 'rope') continue;
          const { a, b } = stick;
          const sx = b.x - a.x;
          const sy = b.y - a.y;
          const len2 = sx * sx + sy * sy || 0.0001;
          let t = ((rp.x - a.x) * sx + (rp.y - a.y) * sy) / len2;
          t = Math.max(0, Math.min(1, t));
          const cx = a.x + sx * t;
          const cy = a.y + sy * t;
          const dx = rp.x - cx;
          const dy = rp.y - cy;
          const dist = Math.hypot(dx, dy);
          const minDist = rp.r + 3;
          if (dist >= minDist || dist === 0) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          const push = minDist - dist;
          rp.x += nx * push * 0.8;
          rp.y += ny * push * 0.8;
          a.x -= nx * push * 0.1 * a.invMass;
          a.y -= ny * push * 0.1 * a.invMass;
          b.x -= nx * push * 0.1 * b.invMass;
          b.y -= ny * push * 0.1 * b.invMass;
          if (push > 4 && events) {
            events.push({ type: 'impact', x: cx, y: cy, strength: Math.min(1, push / 16) });
          }
        }
      }
    },

    checkBreaks(events) {
      for (const stick of physics.sticks) {
        // Ropes never snap: they only pull, so they are exempt from the
        // break-strain test that applies to beams and crate edges.
        if (stick.broken || stick.kind === 'rope') continue;
        const dist = Math.hypot(stick.b.x - stick.a.x, stick.b.y - stick.a.y);
        // Guard the zero-length case: a stick built between coincident
        // points has no rest length, so treat its strain as unbounded and
        // let the normal break test below snap it instead of leaving a
        // NaN strain that could never break.
        const strain = stick.rest > 0 ? Math.abs(dist - stick.rest) / stick.rest : Number.POSITIVE_INFINITY;
        stick.strain = strain;
        if (strain > MATERIAL[stick.kind].breakStrain) {
          stick.broken = true;
          if (events) {
            events.push({
              type: 'break',
              x: (stick.a.x + stick.b.x) / 2,
              y: (stick.a.y + stick.b.y) / 2,
              strength: Math.min(1, strain),
            });
          }
        }
      }
    },
  };
  return physics;
}
