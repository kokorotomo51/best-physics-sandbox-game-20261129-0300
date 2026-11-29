// Staged screenshot scenes behind ?shot=cover|build|collapse|play. Each one
// builds a real scene with the game's own spawn functions, then plays the
// physics forward a fixed number of steps, so the frame is what a short play
// session really looks like — and the same seed always gives the same frame.
import { STEP, WORLD } from './config.js';
import { createRandom } from './random.js';
import {
  spawnBall,
  spawnBridge,
  spawnCatapult,
  spawnSwinger,
  spawnTargets,
  spawnTower,
  spawnWeight,
} from './structures.js';

function tossBall(physics, x, y, vx, vy, radius) {
  const piece = spawnBall(physics, x, y, radius);
  const p = piece.particles[0];
  p.px = x - vx * STEP;
  p.py = y - vy * STEP;
  return piece;
}

function freshScene(game, seed) {
  game.physics.reset();
  game.fx.motes.length = 0;
  game.fx.shake = 0;
  game.paused = false;
  game.gravityOn = true;
  game.drag = null;
  game.time = 0;
  game.banner = null;
  // No real pointer in a staged scene: park it off-canvas so no ghost shows.
  game.pointer = { x: -100, y: -100 };
  return createRandom(seed);
}

function runSteps(game, advance, count) {
  for (let i = 0; i < count; i += 1) advance();
}

/** Stage a named scene; any other name stages the cover scene. */
export function stageShot(name, game, advance) {
  const seed = game.shotSeed ?? 7;
  if (name === 'build') {
    freshScene(game, seed);
    game.tool = 'beam';
    game.challenges.reset(spawnTargets(game.physics));
    spawnTower(game.physics, 300, 3);
    spawnBridge(game.physics);
    tossBall(game.physics, WORLD.ditchLeft - 70, WORLD.groundY - 30, 260, -30, 16);
    tossBall(game.physics, 240, 300, 60, 0, 18);
    runSteps(game, advance, 55);
    return;
  }
  if (name === 'collapse') {
    freshScene(game, seed);
    game.tool = 'wreck';
    game.challenges.reset(spawnTargets(game.physics));
    spawnTower(game.physics, 300, 6);
    tossBall(game.physics, 640, 260, -420, 60, 26);
    spawnWeight(game.physics, 700, 180);
    runSteps(game, advance, 80);
    return;
  }
  if (name === 'play') {
    const random = freshScene(game, seed);
    game.tool = 'crate';
    game.challenges.reset(spawnTargets(game.physics));
    spawnTower(game.physics, 210, 3);
    spawnBridge(game.physics);
    spawnCatapult(game.physics, 560);
    for (let i = 0; i < 4; i += 1) {
      tossBall(game.physics, 120 + random.range(0, 500), 120 + random.range(0, 200), random.range(-80, 120), random.range(0, 60), 15 + random.range(0, 6));
    }
    runSteps(game, advance, 85);
    return;
  }
  // Cover: the full yard at its busiest — tower, bridge, catapult, a swinging
  // wrecking ball, targets, and balls in the air.
  freshScene(game, seed);
  game.tool = 'beam';
  game.challenges.reset(spawnTargets(game.physics));
  spawnTower(game.physics, 210, 5);
  spawnBridge(game.physics);
  spawnCatapult(game.physics, 560);
  spawnSwinger(game.physics, 880, 60, 300, 2.4);
  // Loose balls arc through the yard without smashing the tower, so the
  // cover shows the build standing and the sandbox in motion at once.
  tossBall(game.physics, 400, 150, 30, 0, 18);
  tossBall(game.physics, 620, 130, -40, 0, 15);
  tossBall(game.physics, 1010, 200, -60, 0, 18);
  runSteps(game, advance, 110);
}
