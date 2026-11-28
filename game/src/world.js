// World generation for FLIPSTEAD: a warm under-isle and a cold hanging isle above it.
// Eight shards are sealed inside the stone — three below, five overhead — and the sky gate
// is carved into the hanging isle's underside, so the goal can only be reached by flipping.

import {
  WORLD_W as W,
  WORLD_H as H,
  AIR,
  TURF,
  SOIL,
  ROCK,
  ANCHOR,
  GLOW,
  SHARD,
  EMBER,
  GATE,
  PLAYER_H,
} from './config.js';
import { mulberry32, fbm1, hash2 } from './rng.js';

const SOLID = new Set([TURF, SOIL, ROCK, ANCHOR, GLOW, SHARD]);

export class World {
  constructor(seed = 7) {
    this.seed = seed | 0;
    this.reset();
  }

  reset() {
    this.tiles = new Uint8Array(W * H);
    this.surface = new Int16Array(W).fill(-1);
    this.ceiling = new Int16Array(W).fill(-1);
    this.shardCells = [];
    this.gateCells = [];
    this.generate();
    this.spawn = { x: 23.5, y: this.surface[23] - PLAYER_H / 2 - 0.02 };
  }

  get(x, y) {
    if (x < 0 || x >= W || y < 0 || y >= H) return AIR;
    return this.tiles[y * W + x];
  }

  set(x, y, v) {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    this.tiles[y * W + x] = v;
  }

  isSolid(x, y) {
    return SOLID.has(this.get(x, y));
  }

  isBreakable(x, y) {
    const t = this.get(x, y);
    return t === TURF || t === SOIL || t === ROCK || t === GLOW || t === SHARD;
  }

  generate() {
    const s = this.seed;
    this.carveUnderIsle(s);
    this.carveCaves(s);
    this.carveHangingIsle(s);
    this.carveHangingChambers(s);
    this.buildSkyGate();
    this.floatingRocks(s);
    this.emberPools(s);
    this.decorate(s);
  }

  carveUnderIsle(s) {
    for (let x = 4; x < W - 4; x += 1) {
      const wobble = fbm1(x * 0.11, s) * 4.5 + fbm1(x * 0.34, s + 91) * 1.4;
      let top = Math.round(53 + wobble);
      if (x >= 13 && x <= 35) top = 53; // the landing meadow
      if (x >= 74 && x <= 96) top = Math.min(top, 52);
      const t = (x - 4) / (W - 8);
      const lens = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
      const bottom = Math.round(58 + lens * 19 + fbm1(x * 0.27, s + 33) * 2);
      this.surface[x] = top;
      for (let y = top; y <= bottom && y < H; y += 1) {
        let type = ROCK;
        if (y === top) type = TURF;
        else if (y <= top + 3) type = SOIL;
        if (y >= bottom - 1) type = ANCHOR;
        this.set(x, y, type);
      }
    }
  }

  carveEllipse(cx, cy, rx, ry, keepBelow = 0, only = null) {
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy > 1) continue;
        if (keepBelow && this.surface[x] >= 0 && y <= this.surface[x] + keepBelow) continue;
        const cur = this.get(x, y);
        if (cur === ANCHOR || cur === TURF || cur === GATE) continue;
        if (only && !only.includes(cur)) continue;
        this.set(x, y, AIR);
      }
    }
  }

  carveCaves(s) {
    const rnd = mulberry32(s * 7919 + 13);
    for (let i = 0; i < 34; i += 1) {
      const cx = 8 + rnd() * (W - 16);
      const top = this.surface[Math.floor(cx)];
      if (top < 0) continue;
      const cy = top + 5 + rnd() * 15;
      this.carveEllipse(cx, cy, 1.2 + rnd() * 3.2, 0.9 + rnd() * 1.9, 2);
    }
    // Three sealed shard pockets, each with a crystal lining so its glow leaks through rock.
    const pockets = [
      [27, 8],
      [55, 10],
      [83, 8],
    ];
    for (let i = 0; i < pockets.length; i += 1) {
      const [bx, depth] = pockets[i];
      const cx = bx + (i % 2 === 0 ? 1 : -1);
      const cy = this.surface[bx] + depth;
      this.carveEllipse(cx, cy, 2.6, 1.9, 3);
      this.set(cx, cy, SHARD);
      this.shardCells.push([cx, cy]);
      const rim = [
        [cx - 2, cy],
        [cx + 2, cy],
        [cx, cy - 2],
        [cx - 1, cy + 2],
        [cx + 1, cy - 2],
      ];
      for (const [gx, gy] of rim) if (this.get(gx, gy) === AIR) this.set(gx, gy, GLOW);
    }
  }

  carveHangingIsle(s) {
    for (let x = 7; x < W - 7; x += 1) {
      const under = Math.round(30 - (fbm1(x * 0.13, s + 201) * 3 + fbm1(x * 0.41, s + 77) * 1.2));
      const top = Math.round(12 + fbm1(x * 0.18, s + 55) * 4);
      this.ceiling[x] = under;
      for (let y = top; y <= under; y += 1) {
        let type = ROCK;
        if (y === top) type = ANCHOR;
        if (y === under && (x % 13 === 0 || x % 13 === 1)) type = GLOW;
        this.set(x, y, type);
      }
      if (x % 9 === 4) {
        const len = 1 + Math.floor(hash2(x, 7, s) * 3);
        for (let i = 1; i <= len; i += 1) this.set(x, under + i, ROCK);
        if (hash2(x, 11, s) > 0.5) this.set(x, under + len + 1, GLOW);
      }
    }
  }

  carveHangingChambers(s) {
    const xs = [19, 33, 49, 64, 78];
    for (const cx of xs) {
      const under = this.ceiling[cx];
      if (under < 0) continue;
      const cy = under - 4 - Math.floor(hash2(cx, 3, s) * 3);
      const x0 = cx - 3;
      const x1 = cx + 3;
      const y0 = cy - 2;
      const y1 = cy + 2;
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          const dx = (x + 0.5 - cx) / 2.5;
          const dy = (y + 0.5 - cy) / 1.8;
          if (dx * dx + dy * dy > 1) continue;
          const cur = this.get(x, y);
          if (cur === ANCHOR) continue;
          this.set(x, y, AIR);
        }
      }
      this.set(cx, cy, SHARD);
      this.shardCells.push([cx, cy]);
      const rim = [
        [cx - 2, cy],
        [cx + 2, cy],
        [cx, cy - 2],
        [cx, cy + 2],
      ];
      for (const [gx, gy] of rim) if (this.get(gx, gy) === AIR && this.ceiling[gx] > gy) this.set(gx, gy, GLOW);
    }
  }

  buildSkyGate() {
    const gx = 92;
    const under = this.ceiling[gx];
    if (under < 0) return;
    for (let x = gx - 4; x <= gx + 4; x += 1) {
      for (let y = under - 5; y <= under; y += 1) {
        if (this.get(x, y) === ANCHOR) continue;
        this.set(x, y, AIR);
      }
    }
    for (let y = under - 4; y <= under - 1; y += 1) {
      this.set(gx - 4, y, GLOW);
      this.set(gx + 4, y, GLOW);
    }
    for (let x = gx - 3; x <= gx + 3; x += 1) this.set(x, under - 5, GLOW);
    for (let x = gx - 1; x <= gx; x += 1) {
      for (let y = under - 2; y <= under - 1; y += 1) {
        this.set(x, y, GATE);
        this.gateCells.push([x, y]);
      }
    }
    this.gate = { x: gx + 0.5, y: under - 1.5 };
  }

  floatingRocks(s) {
    const spots = [
      [38, 42, 4, 2],
      [56, 39, 5, 2],
      [73, 44, 4, 3],
      [85, 36, 3, 2],
      [48, 48, 3, 1],
    ];
    for (const [cx, cy, rx, ry] of spots) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy > 1) continue;
          if (this.get(x, y) === AIR) this.set(x, y, ROCK);
        }
      }
      this.set(cx - 1, cy + ry - 1, GLOW);
    }
  }

  emberPools(s) {
    const pools = [44, 68, 98];
    for (const px of pools) {
      const base = this.surface[px];
      if (base < 0) continue;
      const w = 3 + Math.floor(hash2(px, 5, s) * 2);
      for (let x = px - 1; x <= px + w; x += 1) {
        if (this.surface[x] < 0) continue;
        for (let y = base - 2; y < base; y += 1) {
          if (this.get(x, y) !== ANCHOR) this.set(x, y, AIR);
        }
        const inner = x > px && x < px + w;
        this.set(x, base, inner ? EMBER : ROCK);
        this.set(x, base + 1, inner ? EMBER : ROCK);
        this.surface[x] = base;
      }
    }
  }

  decorate(s) {
    for (const x of [17, 31, 37, 60, 79, 90]) {
      const y = this.surface[x];
      if (y > 0 && this.get(x, y - 1) === AIR) this.set(x, y - 1, GLOW);
    }
    // A broken watch-arch on the meadow, a landmark to steer by.
    const ax = 28;
    const ay = this.surface[ax];
    if (ay > 0) {
      for (let i = 1; i <= 4; i += 1) this.set(ax, ay - i, ROCK);
      for (let i = 1; i <= 4; i += 1) this.set(ax + 4, ay - i, ROCK);
      for (let x = ax - 1; x <= ax + 5; x += 1) this.set(x, ay - 5, ANCHOR);
      this.set(ax + 2, ay - 5, GLOW);
      this.set(ax + 1, ay - 5, AIR);
      this.set(ax + 3, ay - 5, AIR);
      this.set(ax + 4, ay - 3, AIR);
    }
    // A few hanging crystal clusters under the cold isle.
    for (const x of [24, 42, 58, 71, 86, 97]) {
      const under = this.ceiling[x];
      if (under > 0 && this.get(x, under + 1) === AIR) this.set(x, under + 1, GLOW);
    }
  }
}
