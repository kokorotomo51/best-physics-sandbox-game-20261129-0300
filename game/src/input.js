// Pointer and keyboard state, translated into the world's 1280x720 coordinates.
// The main loop polls the justDown / justUp / justPressed flags and clears them
// once per frame, so one press never fires twice.
import { WORLD } from './config.js';

export function createInput(canvas) {
  const input = {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    down: false,
    justDown: false,
    justUp: false,
    keysDown: new Set(),
    justPressed: new Set(),
  };

  function toWorld(event) {
    const rect = canvas.getBoundingClientRect();
    // A zero-size canvas (hidden or not yet laid out) has no meaningful
    // mapping; report the world centre rather than dividing by zero.
    if (rect.width === 0 || rect.height === 0) {
      return { x: WORLD.width / 2, y: WORLD.height / 2 };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const pos = toWorld(event);
    input.x = pos.x;
    input.y = pos.y;
    input.down = true;
    input.justDown = true;
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    const pos = toWorld(event);
    input.x = pos.x;
    input.y = pos.y;
  });
  canvas.addEventListener('pointerup', (event) => {
    const pos = toWorld(event);
    input.x = pos.x;
    input.y = pos.y;
    input.down = false;
    input.justUp = true;
  });
  canvas.addEventListener('pointercancel', () => {
    // A cancelled pointer is a release, not a continuing drag: report it as
    // an up event so the main loop drops any drag in progress.
    input.down = false;
    input.justUp = true;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keysDown.add(event.code);
    input.justPressed.add(event.code);
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    input.keysDown.delete(event.code);
  });
  window.addEventListener('blur', () => {
    // Losing focus ends any press in progress: clear held keys, the pointer
    // state, and all one-frame flags, so a key or button held across the
    // blur cannot fire again when focus returns.
    input.keysDown.clear();
    input.justPressed.clear();
    input.down = false;
    input.justDown = false;
    input.justUp = false;
  });

  input.clearFrame = () => {
    input.justDown = false;
    input.justUp = false;
    input.justPressed.clear();
  };

  return input;
}
