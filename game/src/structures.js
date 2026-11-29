// Builders for single pieces and ready-made structures: beams, balls, crates,
// ropes, towers, a truss bridge over the ditch, a catapult, and the knock-down
// targets on their pedestals. Every builder only adds particles and sticks.
import { BALL, CRATE, TARGET, WEIGHT, WORLD } from './config.js';

function beamEnds(x1, y1, x2, y2, physics, piece, mass) {
  const a = physics.addParticle(x1, y1, 4, mass, piece);
  const b = physics.addParticle(x2, y2, 4, mass, piece);
  return [a, b];
}

export function spawnBeam(physics, x1, y1, x2, y2, kind) {
  const piece = physics.addPiece(kind === 'steel' ? 'steel beam' : 'beam', kind);
  const mass = kind === 'steel' ? 2.6 : 1.0;
  const [a, b] = beamEnds(x1, y1, x2, y2, physics, piece, mass);
  physics.addStick(a, b, kind, piece);
  return piece;
}

export function spawnBall(physics, x, y, radius = BALL.radius) {
  const piece = physics.addPiece('ball', 'ball');
  physics.addParticle(x, y, radius, BALL.mass, piece);
  return piece;
}

export function spawnWeight(physics, x, y) {
  const piece = physics.addPiece('weight', 'wrecking ball');
  physics.addParticle(x, y, WEIGHT.radius, WEIGHT.mass, piece);
  return piece;
}

export function spawnCrate(physics, cx, cy, size = CRATE.size, kind = 'crate') {
  const piece = physics.addPiece(kind, kind);
  const half = size / 2;
  const corners = [
    physics.addParticle(cx - half, cy - half, 4, CRATE.mass, piece),
    physics.addParticle(cx + half, cy - half, 4, CRATE.mass, piece),
    physics.addParticle(cx + half, cy + half, 4, CRATE.mass, piece),
    physics.addParticle(cx - half, cy + half, 4, CRATE.mass, piece),
  ];
  for (let i = 0; i < 4; i += 1) physics.addStick(corners[i], corners[(i + 1) % 4], 'wood', piece);
  physics.addStick(corners[0], corners[2], 'wood', piece);
  return piece;
}

export function spawnRope(physics, x1, y1, x2, y2) {
  const piece = physics.addPiece('rope', 'rope');
  const [a, b] = beamEnds(x1, y1, x2, y2, physics, piece, 0.4);
  physics.addStick(a, b, 'rope', piece);
  return piece;
}

export function pinParticle(particle) {
  particle.pinned = true;
  particle.ax = particle.x;
  particle.ay = particle.y;
}

export function unpinParticle(particle) {
  particle.pinned = false;
}

/** A straight stack of crates joined by breakable wood joints, its base crate
 *  bolted to the ground. The joints are drawn as nailed braces, so the tower
 *  reads as one built structure: it stands on its own, and a hard hit snaps
 *  the joints so the upper stack comes down. */
export function spawnTower(physics, baseX, levels = 4) {
  const groundY = WORLD.groundY;
  let prev = null;
  for (let level = 0; level < levels; level += 1) {
    const y = groundY - CRATE.size / 2 - level * (CRATE.size + 8);
    const crate = spawnCrate(physics, baseX, y);
    if (level === 0) {
      // Bolt the base crate to the ground: a tall stack tips on its own
      // under verlet integration unless its footing is fixed. The joints
      // above still snap under a hard hit, so the tower can be felled.
      pinParticle(crate.particles[2]);
      pinParticle(crate.particles[3]);
    }
    if (prev) {
      // Long posts and diagonals, never short nub sticks: a stick only
      // breaks past 35% stretch, so an 8 px joint would snap from ordinary
      // settling while a 54 px post barely notices it.
      const joints = physics.addPiece('tower joint', 'tower');
      physics.addStick(prev.particles[0], crate.particles[0], 'wood', joints);
      physics.addStick(prev.particles[1], crate.particles[1], 'wood', joints);
      physics.addStick(prev.particles[0], crate.particles[1], 'wood', joints);
      physics.addStick(prev.particles[1], crate.particles[0], 'wood', joints);
    }
    prev = crate;
  }
}

/** A beam truss spanning the ditch, pinned at both ends. */
export function spawnBridge(physics) {
  const { ditchLeft, ditchRight, groundY } = WORLD;
  const span = ditchRight - ditchLeft;
  const segments = 4;
  const topY = groundY - 46;
  const bottomY = groundY - 6;
  const tops = [];
  const bottoms = [];
  for (let i = 0; i <= segments; i += 1) {
    const x = ditchLeft + (span * i) / segments;
    tops.push(physics.addParticle(x, topY, 4, 1, null));
    bottoms.push(physics.addParticle(x, bottomY, 4, 1, null));
  }
  const piece = physics.addPiece('bridge', 'bridge');
  for (const p of [...tops, ...bottoms]) {
    p.piece = piece;
    piece.particles.push(p);
  }
  for (let i = 0; i < segments; i += 1) {
    physics.addStick(tops[i], tops[i + 1], 'wood', piece);
    physics.addStick(bottoms[i], bottoms[i + 1], 'wood', piece);
    physics.addStick(tops[i], bottoms[i], 'wood', piece);
    physics.addStick(tops[i], bottoms[i + 1], 'wood', piece);
  }
  pinParticle(tops[0]);
  pinParticle(bottoms[0]);
  pinParticle(tops[segments]);
  pinParticle(bottoms[segments]);
  return piece;
}

/** A lever plank on a crate fulcrum, with a ball resting on the high end. */
export function spawnCatapult(physics, x) {
  const groundY = WORLD.groundY;
  spawnCrate(physics, x, groundY - CRATE.size / 2, CRATE.size, 'crate');
  const piece = physics.addPiece('catapult', 'catapult');
  const a = physics.addParticle(x - 95, groundY - 88, 4, 1, piece);
  const b = physics.addParticle(x + 95, groundY - 52, 4, 1, piece);
  physics.addStick(a, b, 'wood', piece);
  spawnBall(physics, x + 88, groundY - 78, 15);
  return piece;
}

/** Three target crates on pinned pedestal crates, plus their home positions. */
export function spawnTargets(physics) {
  const groundY = WORLD.groundY;
  const homes = [];
  for (let i = 0; i < 3; i += 1) {
    const x = 1110 + i * 62;
    const pedestal = spawnCrate(physics, x, groundY - CRATE.size / 2, CRATE.size, 'pedestal');
    for (const p of pedestal.particles) pinParticle(p);
    const target = spawnCrate(physics, x, groundY - CRATE.size * 1.5, TARGET.size, 'target');
    target.homeX = x;
    target.homeY = groundY - CRATE.size * 1.5;
    homes.push(target);
  }
  return homes;
}

/** A wrecking ball hung from a pinned anchor by a rope, already swinging. */
export function spawnSwinger(physics, anchorX, anchorY, length, sideways) {
  const piece = physics.addPiece('swinger', 'swinger');
  const anchor = physics.addParticle(anchorX, anchorY, 3, 0, piece);
  pinParticle(anchor);
  const weight = physics.addParticle(anchorX + length * 0.35, anchorY + length * 0.94, WEIGHT.radius, WEIGHT.mass, piece);
  physics.addStick(anchor, weight, 'rope', piece);
  // Give the swing somewhere to go: offset the previous position sideways.
  weight.px = weight.x - sideways;
  weight.py = weight.y;
  return piece;
}
