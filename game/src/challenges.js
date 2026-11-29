// The three goals beyond free play. Each one is checked against the live
// world every step; completing one raises a banner and a chime exactly once.
// Checks are read-only: they never move particles or mutate the world, so
// running them cannot change how a scene plays out.
import { STAR, WORLD } from './config.js';

/** Mean position of a piece's particles; null when the piece has none. */
function pieceCentroid(piece) {
  if (piece.particles.length === 0) return null;
  const cx = piece.particles.reduce((sum, p) => sum + p.x, 0) / piece.particles.length;
  const cy = piece.particles.reduce((sum, p) => sum + p.y, 0) / piece.particles.length;
  return { x: cx, y: cy };
}

export function createChallenges() {
  const challenges = {
    list: [
      { id: 'star', title: 'Reach the Star', desc: 'Lift any part up to the star', done: false },
      { id: 'bridge', title: 'Bridge the Gap', desc: 'Span the ditch, end to end', done: false },
      { id: 'targets', title: 'Knock Them Down', desc: 'Topple all three gold targets', done: false },
    ],
    targets: [],

    reset(targets = []) {
      // Tolerate a missing argument so a caller resetting without targets
      // cannot leave a stale target list behind.
      challenges.targets = targets ?? [];
      for (const challenge of challenges.list) challenge.done = false;
    },

    starReached(physics) {
      for (const p of physics.particles) {
        if (Math.hypot(p.x - STAR.x, p.y - STAR.y) < STAR.radius + 6) return true;
      }
      return false;
    },

    /** A chain of unbroken sticks joining the ditch's two banks above the pit. */
    bridgeSpans(physics) {
      const left = new Set();
      const right = new Set();
      const neighbours = new Map();
      const addEdge = (a, b) => {
        if (!neighbours.has(a)) neighbours.set(a, []);
        neighbours.get(a).push(b);
      };
      for (const stick of physics.sticks) {
        if (stick.broken || stick.kind === 'rope') continue;
        if (stick.a.y > WORLD.groundY - 60 || stick.b.y > WORLD.groundY - 60) continue;
        addEdge(stick.a, stick.b);
        addEdge(stick.b, stick.a);
        if (stick.a.x <= WORLD.ditchLeft + 4) left.add(stick.a);
        if (stick.b.x <= WORLD.ditchLeft + 4) left.add(stick.b);
        if (stick.a.x >= WORLD.ditchRight - 4) right.add(stick.a);
        if (stick.b.x >= WORLD.ditchRight - 4) right.add(stick.b);
      }
      const seen = new Set(left);
      const queue = [...left];
      // Depth-first walk over unbroken beam sticks only (ropes and sticks
      // sagging into the pit were excluded when the graph was built). A
      // left-bank particle that can reach a right-bank one means the ditch
      // is spanned end to end.
      while (queue.length > 0) {
        const current = queue.pop();
        if (right.has(current)) return true;
        for (const next of neighbours.get(current) ?? []) {
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }
      return false;
    },

    targetsDown() {
      if (challenges.targets.length === 0) return false;
      return challenges.targets.every((piece) => {
        const centroid = pieceCentroid(piece);
        // A piece with no particles left counts as displaced: it was erased
        // or destroyed, so it can no longer be standing at home.
        if (!centroid) return true;
        return Math.hypot(centroid.x - piece.homeX, centroid.y - piece.homeY) > 70;
      });
    },

    /** Returns the challenges completed by this check (usually zero or one). */
    update(physics) {
      const finished = [];
      for (const challenge of challenges.list) {
        if (challenge.done) continue;
        const complete =
          challenge.id === 'star' ? challenges.starReached(physics) :
          challenge.id === 'bridge' ? challenges.bridgeSpans(physics) :
          challenges.targetsDown();
        if (complete) {
          challenge.done = true;
          finished.push(challenge);
        }
      }
      return finished;
    },
  };
  return challenges;
}
