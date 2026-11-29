// World layout, materials, palette and toolbar layout for Tumbleworks Yard.
// One source of truth: the renderer, the tools and the challenges all read from here.
export const WORLD = {
  width: 1280,
  height: 720,
  groundY: 640,
  ditchLeft: 760,
  ditchRight: 980,
  ditchFloorY: 700,
  toolbarY: 664,
  toolbarH: 48,
};

export const STEP = 1 / 60;
export const GRAVITY = 1500;
export const CONSTRAINT_ITERATIONS = 12;

/** Beam / rope behaviour. breakStrain is the stretch fraction at which a stick snaps. */
export const MATERIAL = {
  wood: { breakStrain: 0.22, density: 1.0, width: 11, color: '#b07a3f', edge: '#7a5226', grain: '#8a5f2e' },
  steel: { breakStrain: 0.55, density: 2.6, width: 9, color: '#9aa7b4', edge: '#5f6b78', grain: '#7d8a97' },
  rope: { breakStrain: 10, density: 0.4, width: 3, color: '#e8dcc0', edge: '#b3a67f', grain: '#b3a67f' },
};

export const BALL = { radius: 18, mass: 2.2, color: '#e4572e', edge: '#a83a1c' };
export const WEIGHT = { radius: 27, mass: 9, color: '#3c4654', edge: '#222a34' };
export const CRATE = { size: 46, mass: 1.0, color: '#c99a4b', edge: '#8a6527' };
export const TARGET = { size: 46, mass: 1.0, color: '#e8b93e', edge: '#a8871f' };

export const STAR = { x: 940, y: 130, radius: 46 };

export const PALETTE = {
  skyTop: '#7ec8f7',
  skyBottom: '#dff3ff',
  sun: '#ffd94d',
  hillFar: '#9dc98f',
  hillNear: '#7cb56e',
  dirt: '#8a6742',
  dirtDark: '#6f5233',
  grass: '#58a34a',
  grassLight: '#71bd5f',
  panel: 'rgba(16, 24, 38, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.25)',
  text: '#f4f1e8',
  textDim: '#c9d4e0',
  accent: '#ffd94d',
  good: '#7ddb6a',
  danger: '#ff6b5e',
};

/** Toolbar buttons, left to right. kind 'tool' selects a build tool, 'action' runs once. */
export const TOOLBAR = [
  { id: 'beam', kind: 'tool', label: 'Beam', key: '1' },
  { id: 'steel', kind: 'tool', label: 'Steel', key: '2' },
  { id: 'ball', kind: 'tool', label: 'Ball', key: '3' },
  { id: 'crate', kind: 'tool', label: 'Crate', key: '4' },
  { id: 'rope', kind: 'tool', label: 'Rope', key: '5' },
  { id: 'pin', kind: 'tool', label: 'Pin', key: '6' },
  { id: 'wreck', kind: 'tool', label: 'Wreck', key: '7' },
  { id: 'erase', kind: 'tool', label: 'Erase', key: '8' },
  { id: 'tower', kind: 'action', label: 'Tower', key: 'T' },
  { id: 'bridge', kind: 'action', label: 'Bridge', key: 'B' },
  { id: 'catapult', kind: 'action', label: 'Catapult', key: 'C' },
  { id: 'targets', kind: 'action', label: 'Targets', key: 'R' },
  { id: 'clear', kind: 'action', label: 'Clear', key: 'X' },
  { id: 'gravity', kind: 'action', label: 'Gravity', key: 'G' },
  { id: 'pause', kind: 'action', label: 'Pause', key: 'Space' },
];

/** Pixel rects of the toolbar buttons, computed from the world width. */
export function toolbarRects() {
  const gap = 6;
  const total = WORLD.width - 16;
  const w = Math.floor((total - gap * (TOOLBAR.length - 1)) / TOOLBAR.length);
  return TOOLBAR.map((button, index) => ({
    ...button,
    x: 8 + index * (w + gap),
    y: WORLD.toolbarY,
    w,
    h: WORLD.toolbarH,
  }));
}
