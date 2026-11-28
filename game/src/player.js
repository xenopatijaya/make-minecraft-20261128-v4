// The flipwright: a small body that falls whichever way gravity points.
// Collision is tile based and resolved one axis at a time, so landing on a ceiling
// feels exactly like landing on a floor.

import {
  PLAYER_HW,
  PLAYER_H,
  GRAVITY,
  MAX_FALL,
  MOVE_SPEED,
  GROUND_ACCEL,
  AIR_ACCEL,
  FRICTION,
  JUMP_SPEED,
} from './config.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.x = world.spawn.x;
    this.y = world.spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.gdir = 1;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.facing = 1;
    this.walkPhase = 0;
    this.justJumped = false;
    this.justLanded = false;
    this.landingSpeed = 0;
    this.spawnAt(world.spawn.x, world.spawn.y, 1);
  }

  spawnAt(x, y, gdir = 1) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.gdir = gdir;
    this.grounded = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
  }

  get halfH() {
    return PLAYER_H / 2;
  }

  solidTile(tx, ty) {
    return this.world.isSolid(tx, ty);
  }

  collides(cx, cy) {
    const x0 = Math.floor(cx - PLAYER_HW);
    const x1 = Math.floor(cx + PLAYER_HW - 1e-6);
    const y0 = Math.floor(cy - this.halfH);
    const y1 = Math.floor(cy + this.halfH - 1e-6);
    for (let ty = y0; ty <= y1; ty += 1) {
      for (let tx = x0; tx <= x1; tx += 1) {
        if (this.solidTile(tx, ty)) return true;
      }
    }
    return false;
  }

  step(dt, move, wantJump) {
    this.justJumped = false;
    this.justLanded = false;

    const wasGrounded = this.grounded;
    const fallSpeed = Math.abs(this.vy);

    this.jumpBuffer = wantJump ? 0.13 : Math.max(0, this.jumpBuffer - dt);
    if (this.grounded) this.coyote = 0.1;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0)) {
      this.vy = -this.gdir * JUMP_SPEED;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.justJumped = true;
    }

    // Horizontal: snap toward the wanted speed; friction pulls to a stop.
    const target = move * MOVE_SPEED;
    const accel = this.grounded ? GROUND_ACCEL : AIR_ACCEL;
    if (move !== 0) {
      this.facing = move > 0 ? 1 : -1;
      if (this.vx * move < 0) this.vx += move * accel * 1.6 * dt;
      else this.vx += Math.sign(target - this.vx) * Math.min(Math.abs(target - this.vx), accel * dt);
    } else {
      const drop = FRICTION * dt * (this.grounded ? 1 : 0.35);
      if (Math.abs(this.vx) <= drop) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * drop;
    }

    // Gravity, whichever way it points.
    this.vy += GRAVITY * this.gdir * dt;
    if (this.vy * this.gdir > MAX_FALL) this.vy = MAX_FALL * this.gdir;

    this.x += this.vx * dt;
    if (this.collides(this.x, this.y)) {
      const dir = Math.sign(this.vx) || 1;
      if (dir > 0) this.x = Math.floor(this.x + PLAYER_HW) - PLAYER_HW - 1e-4;
      else this.x = Math.floor(this.x - PLAYER_HW) + 1 + PLAYER_HW + 1e-4;
      this.vx = 0;
      let guard = 0;
      while (this.collides(this.x, this.y) && guard < 12) {
        this.x -= dir * 0.03;
        guard += 1;
      }
    }

    this.y += this.vy * dt;
    this.grounded = false;
    if (this.collides(this.x, this.y)) {
      const landing = this.vy * this.gdir > 0;
      if (landing) {
        if (this.gdir > 0) this.y = Math.floor(this.y + this.halfH) - this.halfH - 1e-4;
        else this.y = Math.floor(this.y - this.halfH) + 1 + this.halfH + 1e-4;
        this.grounded = true;
        if (this.vy * this.gdir > 2) {
          this.justLanded = true;
          this.landingSpeed = Math.abs(this.vy);
        }
      } else if (this.gdir > 0) {
        this.y = Math.floor(this.y - this.halfH) + 1 + this.halfH + 1e-4;
      } else {
        this.y = Math.floor(this.y + this.halfH) - this.halfH - 1e-4;
      }
      this.vy = 0;
    }

    // A small probe so standing on a ledge still counts as grounded.
    if (!this.grounded && this.collides(this.x, this.y + this.gdir * 0.06)) this.grounded = true;
    if (!wasGrounded && this.grounded && !this.justLanded) {
      this.justLanded = true;
      this.landingSpeed = Math.max(fallSpeed, 1);
    }

    const speed = Math.abs(this.vx);
    this.walkPhase += (speed / MOVE_SPEED) * dt * 13;
    if (this.grounded && speed < 0.2) this.walkPhase = 0;
  }

  rect() {
    return {
      x0: this.x - PLAYER_HW,
      x1: this.x + PLAYER_HW,
      y0: this.y - this.halfH,
      y1: this.y + this.halfH,
    };
  }
}
