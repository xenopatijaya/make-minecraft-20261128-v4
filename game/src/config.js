// FLIPSTEAD — shared tuning, block ids and palette.
// The whole game hangs off one idea: gravity is a switch, so the same world is two floors.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 32;
export const WORLD_W = 108;
export const WORLD_H = 88;

// Block ids. A tile is one of these; zero is empty air.
export const AIR = 0;
export const TURF = 1;
export const SOIL = 2;
export const ROCK = 3;
export const ANCHOR = 4;
export const GLOW = 5;
export const SHARD = 6;
export const EMBER = 7;
export const GATE = 8;

export const TOTAL_SHARDS = 8;
export const START_LIVES = 3;

// Player body in tiles.
export const PLAYER_HW = 0.34;
export const PLAYER_H = 1.3;

// Movement and gravity, in tiles per second.
export const GRAVITY = 36;
export const MAX_FALL = 27;
export const MOVE_SPEED = 7.6;
export const GROUND_ACCEL = 80;
export const AIR_ACCEL = 42;
export const FRICTION = 58;
export const JUMP_SPEED = 12.7;

export const REACH = 5.4;
export const MINE_COOLDOWN = 0.085;
export const FLIP_COOLDOWN = 0.38;
export const RESPAWN_INVULN = 1.6;
export const WIN_TIME_CAP = 900;

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSE = 'pause';
export const MODE_WIN = 'win';
export const MODE_LOSE = 'lose';

// The three blocks the player can carry and place.
export const SLOT_ORDER = [SOIL, ROCK, GLOW];
export const BLOCK_NAMES = { [SOIL]: 'SOIL', [ROCK]: 'STONE', [GLOW]: 'GLOWMOSS' };

export const COLOR = {
  ink: '#0a0818',
  panel: 'rgba(9, 8, 24, 0.76)',
  panelLine: 'rgba(126, 249, 255, 0.30)',
  text: '#eef7ff',
  dim: '#93a4c4',
  cyan: '#7ef9ff',
  teal: '#3fbf8f',
  gold: '#ffca6b',
  pink: '#ff6fd8',
  violet: '#b47bff',
  ember: '#ff7a3d',
  danger: '#ff6b8a',
  turf: '#3fbf8f',
  soil: '#8a5b3c',
  rock: '#4b4762',
  anchor: '#211d33',
  glow: '#70f2ff',
  shard: '#ffca6b',
};
