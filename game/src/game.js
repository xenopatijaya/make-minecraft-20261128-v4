// FLIPSTEAD's rules: mine, place, collect the eight sealed shards, flip gravity between the
// under-isle and the hanging isle, then reach the sky gate. Three lives, one tight loop.

import * as C from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Particles } from './particles.js';
import { screenToWorld, clamp } from './view.js';

const BEST_KEY = 'flipstead.best.v1';
const DEBRIS = {
  [C.TURF]: ['#5fe3b0', '#3fbf8f', '#2b8d6b', '#8a5b3c'],
  [C.SOIL]: ['#a9764f', '#8a5b3c', '#6b442c'],
  [C.ROCK]: ['#69648a', '#4b4762', '#353149'],
  [C.GLOW]: ['#c9fbff', '#70f2ff', '#2bb9d6'],
  [C.SHARD]: ['#fff2c4', '#ffca6b', '#ff9f4a'],
};

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export class Game {
  constructor({ canvas, seed = 7, sound = null } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seed = seed | 0;
    this.sound = sound;
    this.world = new World(this.seed);
    this.player = new Player(this.world);
    this.particles = new Particles();
    this.cam = { x: 56 * C.TILE, y: 44 * C.TILE, zoom: 0.34, zoomTarget: 0.34, shakeX: 0, shakeY: 0, shake: 0 };
    this.mouse = { x: C.VIEW_W / 2, y: C.VIEW_H / 2 };
    this.mode = C.MODE_TITLE;
    this.titleT = 0;
    this.animT = 0;
    this.runTime = 0;
    this.shards = 0;
    this.lives = C.START_LIVES;
    this.gateOpen = false;
    this.blocksMined = 0;
    this.blocksPlaced = 0;
    this.slot = 0;
    this.inv = { [C.SOIL]: 8, [C.ROCK]: 6, [C.GLOW]: 3 };
    this.invuln = 0;
    this.flipCd = 0;
    this.mineCd = 0;
    this.mineLock = 0;
    this.flash = 0;
    this.hurtFlash = 0;
    this.flipFx = 0;
    this.message = '';
    this.messageTimer = 0;
    this.finalScore = 0;
    this.bonus = 0;
    this.best = readBest();
    this.frozen = false;
    this.shotMode = false;
    this.mouseTile = { x: 0, y: 0, valid: false };
    this.lastTile = { x: -1, y: -1 };
    this.deathReason = '';
  }

  get score() {
    return this.shards * 200 + this.blocksMined * 10;
  }

  setSound(sound) {
    this.sound = sound;
  }

  resetWorld(seed = this.seed) {
    this.seed = seed | 0;
    this.world = new World(this.seed);
    this.player = new Player(this.world);
    this.particles.clear();
    this.shards = 0;
    this.lives = C.START_LIVES;
    this.gateOpen = false;
    this.blocksMined = 0;
    this.blocksPlaced = 0;
    this.inv = { [C.SOIL]: 8, [C.ROCK]: 6, [C.GLOW]: 3 };
    this.invuln = 0;
    this.hurtFlash = 0;
    this.flash = 0;
    this.flipFx = 0;
    this.finalScore = 0;
    this.bonus = 0;
    this.runTime = 0;
  }

  startRun() {
    this.resetWorld(this.seed);
    this.mode = C.MODE_PLAY;
    this.player.spawnAt(this.world.spawn.x, this.world.spawn.y, 1);
    this.mineLock = 0.25;
    this.message = 'Harvest eight shards — F flips gravity';
    this.messageTimer = 3.4;
    this.cam.zoom = 0.9;
    this.cam.zoomTarget = 1;
    if (this.sound) {
      this.sound.startAmbient();
      this.sound.ui();
    }
  }

  restart() {
    this.startRun();
  }

  setGravity(gdir) {
    this.player.gdir = gdir;
  }

  flipGravity(silent = false) {
    if (this.mode !== C.MODE_PLAY || this.flipCd > 0) return false;
    this.player.gdir *= -1;
    this.player.vy = -this.player.vy * 0.3;
    this.player.grounded = false;
    this.flipCd = C.FLIP_COOLDOWN;
    this.flipFx = 1;
    this.flash = 0.5;
    this.cam.shake = Math.max(this.cam.shake, 9);
    this.particles.burst(this.player.x, this.player.y, 22, ['#7ef9ff', '#b47bff', '#f3e6ff'], 7, this.player.gdir, {
      life: 0.55,
      size: 0.11,
      gravity: false,
    });
    if (!silent && this.sound) this.sound.flip(this.player.gdir);
    this.message = this.player.gdir < 0 ? 'GRAVITY UP — the ceiling is the floor' : 'GRAVITY DOWN';
    this.messageTimer = 1.6;
    return true;
  }

  togglePause() {
    if (this.mode === C.MODE_PLAY) {
      this.mode = C.MODE_PAUSE;
      if (this.sound) this.sound.ui();
    } else if (this.mode === C.MODE_PAUSE) {
      this.mode = C.MODE_PLAY;
      if (this.sound) this.sound.ui();
    }
  }

  toggleMute(sound) {
    if (!sound) return;
    sound.setMuted(!sound.muted);
    if (!sound.muted) {
      sound.unlock();
      this.message = 'Sound on';
    } else {
      this.message = 'Sound muted';
    }
    this.messageTimer = 1.2;
  }

  update(dt, input) {
    this.animT += dt;
    if (this.mode === C.MODE_TITLE) this.titleT += dt;

    if (input.once('KeyM')) this.toggleMute(this.sound);

    if (this.mode === C.MODE_TITLE) {
      this.updateCamera(dt);
      this.particles.update(dt, 1);
      if (input.once('Enter') || input.once('Space') || input.once('KeyW') || input.clicked) {
        if (this.sound) this.sound.unlock();
        this.startRun();
      }
      return;
    }

    if (this.mode === C.MODE_PAUSE) {
      if (input.once('KeyP') || input.once('Escape') || input.once('Enter') || input.clicked) this.togglePause();
      if (input.once('KeyR')) this.restart();
      return;
    }

    if (this.mode === C.MODE_WIN || this.mode === C.MODE_LOSE) {
      this.updateCamera(dt);
      this.particles.update(dt, this.player.gdir);
      if (input.once('KeyR') || input.once('Enter') || input.clicked) this.restart();
      return;
    }

    // Playing.
    this.runTime += dt;
    this.flipCd = Math.max(0, this.flipCd - dt);
    this.mineCd = Math.max(0, this.mineCd - dt);
    this.mineLock = Math.max(0, this.mineLock - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.flash = Math.max(0, this.flash - dt * 2.6);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    this.flipFx = Math.max(0, this.flipFx - dt * 2.4);
    this.messageTimer = Math.max(0, this.messageTimer - dt);

    if (input.once('KeyF') || input.once('KeyQ')) this.flipGravity();
    if (input.once('Digit1')) this.slot = 0;
    if (input.once('Digit2')) this.slot = 1;
    if (input.once('Digit3')) this.slot = 2;
    if (input.once('KeyP') || input.once('Escape')) {
      this.togglePause();
      return;
    }

    const p = this.player;
    const jump = input.once('Space') || input.once('KeyW') || input.once('ArrowUp');
    p.step(dt, input.axisX, jump);
    if (p.justJumped && this.sound) this.sound.jump();
    if (p.justLanded) {
      if (this.sound && p.landingSpeed > 7) this.sound.land();
      if (p.landingSpeed > 6) this.cam.shake = Math.max(this.cam.shake, 3);
      if (p.landingSpeed > 4) {
        this.particles.burst(p.x, p.y + p.halfH * p.gdir, 6, ['#a9b7d6', '#6f7fa6'], 2.2, p.gdir, {
          life: 0.3,
          size: 0.07,
        });
      }
    }

    this.updateMouseTile();
    if (input.mining && this.mineCd <= 0 && this.mineLock <= 0) {
      if (this.digAt(this.mouseTile.x, this.mouseTile.y)) this.mineCd = C.MINE_COOLDOWN;
      else this.mineCd = 0.06;
    }
    if (input.placeQueued) this.placeAt(this.mouseTile.x, this.mouseTile.y);

    this.checkDanger();
    this.checkGate();
    this.updateCamera(dt);
    this.particles.update(dt, p.gdir);
    for (const [tx, ty] of this.world.shardCells) {
      if (this.world.get(tx, ty) === C.SHARD && Math.random() < dt * 2.2) {
        this.particles.spark(tx + 0.5 + (Math.random() - 0.5) * 0.8, ty + 0.5, '#ffca6b');
      }
    }
    if (this.gateOpen && Math.random() < dt * 6) {
      const g = this.world.gate;
      if (g) this.particles.spark(g.x + (Math.random() - 0.5) * 2, g.y + (Math.random() - 0.5) * 2, '#b47bff');
    }
  }

  updateCamera(dt) {
    const cam = this.cam;
    let tx;
    let ty;
    let tz;
    if (this.mode === C.MODE_TITLE) {
      tx = 56 * C.TILE;
      ty = (43 + Math.sin(this.titleT * 0.22) * 1.6) * C.TILE;
      tz = 0.335;
    } else {
      const p = this.player;
      tx = (p.x + p.vx * 0.18) * C.TILE;
      ty = (p.y - 2.1 * p.gdir + p.vy * 0.05 * p.gdir) * C.TILE;
      tz = 1;
    }
    const halfW = C.VIEW_W / 2 / tz;
    const halfH = C.VIEW_H / 2 / tz;
    const worldW = C.WORLD_W * C.TILE;
    const worldH = C.WORLD_H * C.TILE;
    if (worldW > halfW * 2) tx = clamp(tx, halfW - 6 * C.TILE, worldW - halfW + 6 * C.TILE);
    else tx = worldW / 2;
    if (worldH > halfH * 2) ty = clamp(ty, halfH - 5 * C.TILE, worldH - halfH + 5 * C.TILE);
    else ty = worldH / 2;

    const k = Math.min(1, dt * 5.5);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
    cam.zoomTarget = tz;
    cam.zoom += (cam.zoomTarget - cam.zoom) * Math.min(1, dt * 4);
    cam.shake = Math.max(0, cam.shake - dt * 36);
    const s = cam.shake;
    cam.shakeX = s > 0 ? (Math.random() - 0.5) * s : 0;
    cam.shakeY = s > 0 ? (Math.random() - 0.5) * s : 0;
  }

  setMouse(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
  }

  updateMouseTile() {
    const [wx, wy] = screenToWorld(this.cam, this.mouse.x, this.mouse.y);
    const tx = Math.floor(wx / C.TILE);
    const ty = Math.floor(wy / C.TILE);
    const p = this.player;
    const dist = Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y);
    this.mouseTile = {
      x: tx,
      y: ty,
      valid: dist <= C.REACH && tx >= 0 && tx < C.WORLD_W && ty >= 0 && ty < C.WORLD_H,
    };
  }

  digAt(tx, ty) {
    if (this.mode !== C.MODE_PLAY) return false;
    const p = this.player;
    if (Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y) > C.REACH) return false;
    const type = this.world.get(tx, ty);
    if (!this.world.isBreakable(tx, ty)) return false;
    this.world.set(tx, ty, C.AIR);
    this.blocksMined += 1;
    this.mineCd = C.MINE_COOLDOWN;
    this.cam.shake = Math.max(this.cam.shake, type === C.SHARD ? 7 : 2.6);
    this.particles.burst(tx + 0.5, ty + 0.5, type === C.SHARD ? 26 : 10, DEBRIS[type] ?? ['#888'], 3.4, p.gdir, {
      life: type === C.SHARD ? 0.9 : 0.45,
      size: type === C.SHARD ? 0.13 : 0.09,
    });
    if (type === C.SHARD) {
      this.shards += 1;
      if (this.sound) this.sound.shard(this.shards - 1);
      this.message =
        this.shards >= C.TOTAL_SHARDS
          ? 'ALL SHARDS — the sky gate is open!'
          : `Shard secured · ${C.TOTAL_SHARDS - this.shards} still sealed`;
      this.messageTimer = 2.6;
      if (this.shards >= C.TOTAL_SHARDS && !this.gateOpen) {
        this.gateOpen = true;
        this.flash = 0.9;
        if (this.sound) this.sound.gate();
      }
    } else {
      const drop = type === C.TURF ? C.SOIL : type;
      this.inv[drop] = (this.inv[drop] ?? 0) + 1;
      if (this.sound) this.sound.mine(type);
      this.message = type === C.GLOW ? 'Glowmoss mined — place it for light' : '';
      if (this.message) this.messageTimer = 1.4;
    }
    return true;
  }

  placeAt(tx, ty) {
    if (this.mode !== C.MODE_PLAY) return false;
    const type = C.SLOT_ORDER[this.slot];
    if (!type || (this.inv[type] ?? 0) <= 0) return false;
    if (this.world.get(tx, ty) !== C.AIR) return false;
    const p = this.player;
    if (Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y) > C.REACH + 0.4) return false;
    const r = p.rect();
    if (tx + 1 > r.x0 && tx < r.x1 && ty + 1 > r.y0 && ty < r.y1) return false;
    this.world.set(tx, ty, type);
    this.inv[type] -= 1;
    this.blocksPlaced += 1;
    if (this.sound) this.sound.place();
    this.particles.burst(tx + 0.5, ty + 0.5, 6, DEBRIS[type] ?? ['#888'], 1.8, p.gdir, { life: 0.3, size: 0.07 });
    return true;
  }

  checkDanger() {
    const p = this.player;
    if (p.y > C.WORLD_H + 2.5 || p.y < -2.5) {
      this.hurt('void');
      return;
    }
    const r = p.rect();
    for (let ty = Math.floor(r.y0); ty <= Math.floor(r.y1); ty += 1) {
      for (let tx = Math.floor(r.x0); tx <= Math.floor(r.x1); tx += 1) {
        if (this.world.get(tx, ty) === C.EMBER) {
          this.hurt('melt');
          return;
        }
      }
    }
  }

  checkGate() {
    if (!this.gateOpen) return;
    const r = this.player.rect();
    for (const [tx, ty] of this.world.gateCells) {
      if (tx + 1 > r.x0 && tx < r.x1 && ty + 1 > r.y0 && ty < r.y1) {
        this.win();
        return;
      }
    }
  }

  hurt(reason) {
    if (this.mode !== C.MODE_PLAY || this.invuln > 0) return;
    this.lives -= 1;
    this.deathReason = reason;
    this.cam.shake = 14;
    this.hurtFlash = 1;
    this.flash = 0.7;
    this.particles.burst(this.player.x, this.player.y, 22, ['#ff6b8a', '#ffca6b', '#ffffff'], 5, this.player.gdir, {
      life: 0.8,
      size: 0.12,
    });
    if (this.sound) this.sound.hurt();
    if (this.lives <= 0) {
      this.mode = C.MODE_LOSE;
      this.finalScore = this.score;
      this.bonus = 0;
      this.recordBest();
      if (this.sound) this.sound.lose();
      return;
    }
    this.player.spawnAt(this.world.spawn.x, this.world.spawn.y, 1);
    this.player.gdir = 1;
    this.invuln = C.RESPAWN_INVULN;
    this.message = reason === 'melt' ? 'Melted by ember — respawned at the meadow' : 'Swallowed by the void — respawned';
    this.messageTimer = 2.8;
  }

  win() {
    if (this.mode !== C.MODE_PLAY) return;
    this.bonus = Math.max(0, C.WIN_TIME_CAP - Math.floor(this.runTime) * 3);
    this.finalScore = this.score + this.bonus;
    this.mode = C.MODE_WIN;
    this.cam.shake = 6;
    this.particles.burst(this.player.x, this.player.y, 60, ['#ffca6b', '#7ef9ff', '#ff6fd8', '#b47bff'], 9, 1, {
      life: 1.4,
      size: 0.14,
      gravity: false,
    });
    this.recordBest();
    if (this.sound) this.sound.win();
  }

  recordBest() {
    const value = Math.max(this.finalScore, this.score);
    if (value > this.best) {
      this.best = value;
      try {
        localStorage.setItem(BEST_KEY, String(value));
      } catch {
        /* best score is optional */
      }
    }
  }
}
