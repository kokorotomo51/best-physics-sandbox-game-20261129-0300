// What the pointer does: dragging draws beams and ropes, clicking spawns balls,
// crates and wrecking weights, the pin toggles anchors, and the eraser removes
// whole pieces. Toolbar actions (presets, clear, gravity, pause) live here too.
import { WORLD, toolbarRects } from './config.js';
import {
  pinParticle,
  spawnBall,
  spawnBeam,
  spawnBridge,
  spawnCatapult,
  spawnCrate,
  spawnRope,
  spawnTargets,
  spawnTower,
  spawnWeight,
  unpinParticle,
} from './structures.js';

const DRAG_TOOLS = new Set(['beam', 'steel', 'rope']);
const MAX_DRAG = 420;
const MIN_DRAG = 14;

export function toolbarHit(x, y) {
  for (const rect of toolbarRects()) {
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return rect;
  }
  return null;
}

function clampedDragEnd(drag, x, y) {
  const dx = x - drag.x1;
  const dy = y - drag.y1;
  const len = Math.hypot(dx, dy);
  if (len <= MAX_DRAG) return { x, y, len };
  // Beyond the cap, keep the drag direction but shorten the beam to the cap,
  // so long drags still draw something predictable instead of overshooting.
  return { x: drag.x1 + (dx / len) * MAX_DRAG, y: drag.y1 + (dy / len) * MAX_DRAG, len: MAX_DRAG };
}

/** Ignore pointer coordinates that are not finite numbers: a stray event
 *  must never spawn a piece at NaN and poison the simulation. */
function finiteCoordinate(value) {
  return Number.isFinite(value);
}

export function pointerDown(game, x, y) {
  if (!finiteCoordinate(x) || !finiteCoordinate(y)) return;
  const { physics } = game;
  if (DRAG_TOOLS.has(game.tool)) {
    game.drag = { tool: game.tool, x1: x, y1: y };
    return;
  }
  if (game.tool === 'pin') {
    const particle = physics.nearestParticle(x, y, 28);
    if (particle) {
      if (particle.pinned) unpinParticle(particle);
      else pinParticle(particle);
      game.audio.pop();
    }
    return;
  }
  if (game.tool === 'erase') {
    game.erasing = true;
    eraseAt(game, x, y);
    return;
  }
  if (game.tool === 'ball') spawnBall(physics, x, y);
  else if (game.tool === 'crate') spawnCrate(physics, x, y);
  else if (game.tool === 'wreck') spawnWeight(physics, x, y);
  game.audio.pop();
}

export function pointerUp(game, x, y) {
  game.erasing = false;
  if (!finiteCoordinate(x) || !finiteCoordinate(y)) {
    // Still drop a dangling drag: a bad release coordinate must not leave
    // the next press continuing a drag that never ended.
    game.drag = null;
    return;
  }
  if (!game.drag) return;
  const { tool, x1, y1 } = game.drag;
  game.drag = null;
  const end = clampedDragEnd({ x1, y1 }, x, y);
  if (end.len < MIN_DRAG) return;
  if (tool === 'beam') spawnBeam(game.physics, x1, y1, end.x, end.y, 'wood');
  else if (tool === 'steel') spawnBeam(game.physics, x1, y1, end.x, end.y, 'steel');
  else if (tool === 'rope') spawnRope(game.physics, x1, y1, end.x, end.y);
  game.audio.pop();
}

export function eraseAt(game, x, y) {
  const piece = game.physics.pieceNear(x, y, 30);
  if (!piece) return;
  // Average the piece's joints for the dust puff; an empty piece has no
  // centre, so the puff falls back to the pointer position.
  const count = Math.max(1, piece.particles.length);
  const cx = piece.particles.reduce((sum, p) => sum + p.x, 0) / count;
  const cy = piece.particles.reduce((sum, p) => sum + p.y, 0) / count;
  game.physics.removePiece(piece);
  game.fx.dust(cx, cy);
  game.audio.pop();
}

/** The drag preview the renderer draws: the clamped end point, or null. */
export function dragPreview(game, x, y) {
  if (!game.drag) return null;
  return clampedDragEnd(game.drag, x, y);
}

export function selectTool(game, id) {
  game.tool = id;
  game.audio.pop();
}

export function runToolbarAction(game, id) {
  const { physics } = game;
  switch (id) {
    case 'tower':
      spawnTower(physics, 170 + Math.random() * 260, 4);
      break;
    case 'bridge':
      spawnBridge(physics);
      break;
    case 'catapult':
      spawnCatapult(physics, 520 + Math.random() * 60);
      break;
    case 'targets': {
      // Replace any existing targets and pedestals first, so re-pressing
      // Targets resets the goal instead of stacking a second set on top.
      for (const piece of [...physics.pieces]) {
        if (piece.kind === 'target' || piece.kind === 'pedestal') physics.removePiece(piece);
      }
      game.challenges.reset(spawnTargets(physics));
      break;
    }
    case 'clear':
      physics.reset();
      game.challenges.reset([]);
      game.banner = 'Yard cleared. Build something new!';
      game.bannerUntil = game.time + 2.2;
      break;
    case 'gravity':
      game.gravityOn = !game.gravityOn;
      game.banner = game.gravityOn ? 'Gravity on' : 'Gravity off — free float';
      game.bannerUntil = game.time + 1.6;
      break;
    case 'pause':
      game.paused = !game.paused;
      break;
    default:
      selectTool(game, id);
      break;
  }
  if (id !== 'pause') game.audio.pop();
}
