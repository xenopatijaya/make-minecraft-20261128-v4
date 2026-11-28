// Debris, sparks and confetti. Coordinates are in tiles; the renderer projects them.

import { GRAVITY } from './config.js';

export class Particles {
  constructor() {
    this.list = [];
  }

  clear() {
    this.list.length = 0;
  }

  burst(x, y, count, colors, speed = 4, gdir = 1, opts = {}) {
    const life = opts.life ?? 0.6;
    const size = opts.size ?? 0.1;
    const gravity = opts.gravity ?? true;
    const spread = opts.spread ?? 1;
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.9);
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * v * spread,
        vy: Math.sin(a) * v * 0.8 - (opts.lift ?? 1.6) * gdir * Math.random(),
        life: life * (0.55 + Math.random() * 0.8),
        max: life,
        size: size * (0.5 + Math.random()),
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity,
        spin: Math.random() * 6,
      });
    }
    if (this.list.length > 500) this.list.splice(0, this.list.length - 500);
  }

  spark(x, y, color) {
    this.list.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2 - 0.8,
      life: 0.7,
      max: 0.9,
      size: 0.06,
      color,
      gravity: false,
      spin: 0,
      glow: true,
    });
  }

  update(dt, gdir = 1) {
    const list = this.list;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.vy += GRAVITY * 0.7 * gdir * dt * (p.gravity ? 1 : 0);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.2 * dt;
      p.spin += dt * 4;
    }
  }
}
