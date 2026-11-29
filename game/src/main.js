// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game starts
// straight in play, with a starter yard already built.
//
// ?seed=N fixes the scattered props. ?shot=cover|build|collapse|play stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, TOOLBAR, WORLD } from './config.js';
import { createPhysics } from './physics.js';
import { createEffects } from './particles.js';
import { createAudio } from './sound.js';
import { createChallenges } from './challenges.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { pointerDown, pointerUp, eraseAt, runToolbarAction, selectTool, toolbarHit } from './tools.js';
import { spawnCatapult, spawnTargets, spawnTower } from './structures.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');

const game = {
  physics: createPhysics(),
  fx: createEffects(),
  audio: createAudio(),
  challenges: createChallenges(),
  tool: 'beam',
  pointer: { x: WORLD.width / 2, y: WORLD.height / 2 },
  paused: false,
  gravityOn: true,
  time: 0,
  banner: null,
  bannerUntil: 0,
  drag: null,
  erasing: false,
  showHelp: true,
  shotSeed: seed,
};
const renderer = createRenderer(canvas);

function advanceWorld() {
  const events = [];
  game.physics.step(STEP, game.gravityOn, events);
  game.fx.update(STEP);
  for (const event of events) {
    if (event.type === 'break') {
      game.fx.dust(event.x, event.y);
      game.fx.addShake(3 * event.strength);
      game.audio.crack();
    } else if (event.type === 'impact' && event.strength > 0.45) {
      game.fx.sparks(event.x, event.y);
      game.fx.addShake(2 * event.strength);
      game.audio.thud(event.strength);
    }
  }
  for (const challenge of game.challenges.update(game.physics)) {
    game.banner = `Goal complete: ${challenge.title}!`;
    game.bannerUntil = game.time + 2.6;
    game.audio.chime();
  }
  game.time += STEP;
}

function resetScene() {
  game.physics.reset();
  const targets = spawnTargets(game.physics);
  game.challenges.reset(targets);
  spawnTower(game.physics, 210, 3);
  spawnCatapult(game.physics, 560);
  game.banner = null;
  game.time = 0;
}

function announce(message) {
  // The status element is part of the page shell; if it is ever missing,
  // announcing must be a no-op rather than a crash that stops the game.
  if (!status) return;
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, game, advanceWorld);
  let painted = 0;
  function paint() {
    renderer.draw(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  resetScene();
  let accumulator = 0;
  let last = performance.now();

  const toolKeys = new Map(TOOLBAR.filter((b) => b.kind === 'tool').map((b) => [`Digit${b.key}`, b.id]));

  function handlePointer() {
    game.pointer = { x: input.x, y: input.y };
    if (input.justDown) {
      game.audio.unlock();
      const button = toolbarHit(input.x, input.y);
      if (button) {
        runToolbarAction(game, button.id);
      } else if (input.y < WORLD.toolbarY - 4) {
        pointerDown(game, input.x, input.y);
      }
    }
    if (input.justUp) pointerUp(game, input.x, input.y);
    if (input.down && game.erasing && input.y < WORLD.toolbarY - 4) eraseAt(game, input.x, input.y);
  }

  function handleKeys() {
    for (const code of input.justPressed) {
      if (toolKeys.has(code)) selectTool(game, toolKeys.get(code));
      else if (code === 'Space') game.paused = !game.paused;
      else if (code === 'KeyG') runToolbarAction(game, 'gravity');
      else if (code === 'KeyT') runToolbarAction(game, 'tower');
      else if (code === 'KeyB') runToolbarAction(game, 'bridge');
      else if (code === 'KeyC') runToolbarAction(game, 'catapult');
      else if (code === 'KeyR') runToolbarAction(game, 'targets');
      else if (code === 'KeyX') runToolbarAction(game, 'clear');
      else if (code === 'KeyH') game.showHelp = !game.showHelp;
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    // A non-finite or backwards timestamp (clock adjustment, background
    // tab) must not inject a huge step: resync the clock and treat this
    // frame as having no elapsed time, then continue normally.
    if (!Number.isFinite(now) || now < last) {
      last = Number.isFinite(now) ? now : performance.now();
      now = last;
    }
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handlePointer();
    handleKeys();
    input.clearFrame();
    if (!game.paused) {
      while (accumulator >= STEP) {
        advanceWorld();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(game);
  }

  document.addEventListener('visibilitychange', () => {
    // Hiding the tab pauses the yard instead of letting the fixed-step
    // accumulator run the world unseen while the player is away.
    if (document.hidden && !game.paused) {
      game.paused = true;
      announce('Paused.');
    }
  });

  announce('Tumbleworks Yard. Drag to build, click to drop pieces, finish the three goals.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
