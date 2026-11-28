// Staged screenshot scenes. Each one builds a real state from the seed, then the loop renders
// it: the title over the whole world, a mine shaft, an upside-down ceiling walk, and the gate.

import * as C from './config.js';
import { worldToScreen } from './view.js';

function aimAt(game, tx, ty) {
  const [sx, sy] = worldToScreen(game.cam, tx * C.TILE + C.TILE / 2, ty * C.TILE + C.TILE / 2);
  game.mouse.x = sx;
  game.mouse.y = sy;
  game.updateMouseTile();
}

function lockCamera(game, x, y, zoom) {
  game.cam.x = x * C.TILE;
  game.cam.y = y * C.TILE;
  game.cam.zoom = zoom;
  game.cam.zoomTarget = zoom;
  game.cam.shake = 0;
  game.cam.shakeX = 0;
  game.cam.shakeY = 0;
}

export function stageShot(name, game) {
  game.resetWorld(7);
  game.shotMode = true;

  if (name === 'cover') {
    game.mode = C.MODE_TITLE;
    game.time = 0;
    game.player.spawnAt(24.5, game.world.surface[24] - C.PLAYER_H / 2 - 0.02, 1);
    game.player.facing = 1;
    game.particles.burst(62, 33, 16, ['#7ef9ff', '#b47bff'], 2.2, -1, { life: 2.2, size: 0.06, gravity: false });
    lockCamera(game, 56, 43.5, 0.335);
    return;
  }

  if (name === 'mining') {
    game.startRun();
    const w = game.world;
    const bx = 58;
    const top = w.surface[bx];
    for (let y = top - 1; y <= top + 10; y += 1) {
      w.set(bx, y, C.AIR);
      w.set(bx + 1, y, C.AIR);
    }
    for (let x = bx - 5; x < bx; x += 1) {
      w.set(x, top + 8, C.AIR);
      w.set(x, top + 9, C.AIR);
      w.set(x, top + 10, C.AIR);
    }
    w.set(bx - 2, top + 9, C.SHARD);
    w.set(bx - 4, top + 7, C.GLOW);
    w.set(bx + 2, top + 10, C.ROCK);
    w.set(bx + 2, top + 9, C.SOIL);
    w.set(bx + 3, top + 10, C.SOIL);
    game.player.spawnAt(bx + 1.15, top + 11 - C.PLAYER_H / 2 - 0.03, 1);
    game.player.facing = -1;
    game.shards = 3;
    game.blocksMined = 37;
    game.blocksPlaced = 9;
    game.inv = { [C.SOIL]: 11, [C.ROCK]: 8, [C.GLOW]: 4 };
    game.slot = 1;
    game.runTime = 71;
    game.message = 'Shard secured · 5 still sealed';
    game.messageTimer = 8;
    game.particles.burst(bx - 1.6, top + 9, 18, ['#a9764f', '#8a5b3c', '#69648a'], 2.6, 1, { life: 3.2, size: 0.09 });
    game.particles.spark(bx - 2.5, top + 8.6, '#ffca6b');
    lockCamera(game, bx + 0.4, top + 8.4, 1);
    aimAt(game, bx - 1, top + 9);
    return;
  }

  if (name === 'flipped') {
    game.startRun();
    game.setGravity(-1);
    const w = game.world;
    const px = 68;
    const under = w.ceiling[px];
    for (let y = under - 5; y <= under - 1; y += 1) {
      w.set(px, y, C.AIR);
      w.set(px + 1, y, C.AIR);
    }
    w.set(px - 1, under - 2, C.SHARD);
    w.set(px - 2, under - 1, C.GLOW);
    w.set(px + 2, under + 1, C.GLOW);
    w.set(px + 3, under + 1, C.SOIL);
    w.set(px + 3, under + 2, C.SOIL);
    game.player.spawnAt(px + 0.55, under + 1 + C.PLAYER_H / 2 + 0.03, -1);
    game.player.facing = 1;
    game.shards = 4;
    game.blocksMined = 48;
    game.blocksPlaced = 14;
    game.inv = { [C.SOIL]: 7, [C.ROCK]: 5, [C.GLOW]: 3 };
    game.slot = 2;
    game.runTime = 96;
    game.message = 'GRAVITY UP — the ceiling is the floor';
    game.messageTimer = 8;
    game.particles.burst(px - 0.4, under - 1.4, 26, ['#7ef9ff', '#d8fdff', '#b47bff'], 3.4, -1, { life: 3.4, size: 0.1 });
    lockCamera(game, 78, 33.5, 1);
    aimAt(game, px - 1, under - 2);
    return;
  }

  // goal
  game.startRun();
  game.setGravity(-1);
  game.shards = C.TOTAL_SHARDS;
  game.gateOpen = true;
  game.blocksMined = 61;
  game.blocksPlaced = 18;
  game.runTime = 142;
  const g = game.world.gate;
  game.player.spawnAt(g.x, g.y + 0.1, -1);
  game.win();
  lockCamera(game, 88, 27.5, 1);
}
