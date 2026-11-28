// Keyboard and pointer state. Keys are read by code, never by layout, so WASD and the
// arrow keys both work; the pointer is mapped back to the game's 1280x720 canvas.

import { VIEW_W, VIEW_H } from './config.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressed = new Set();
    this.mouse = { x: VIEW_W / 2, y: VIEW_H / 2, left: false, right: false };
    this.clicked = false;
    this.placeQueued = false;
    this.onGesture = null;

    const toCanvas = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / Math.max(1, r.width)) * VIEW_W;
      this.mouse.y = ((e.clientY - r.top) / Math.max(1, r.height)) * VIEW_H;
    };

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.justPressed.add(e.code);
      this.keys.add(e.code);
      if (this.onGesture) this.onGesture();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('pointermove', (e) => {
      toCanvas(e);
    });
    canvas.addEventListener('pointerdown', (e) => {
      toCanvas(e);
      if (e.button === 0) {
        this.mouse.left = true;
        this.clicked = true;
      } else if (e.button === 2) {
        this.mouse.right = true;
        this.placeQueued = true;
      }
      canvas.setPointerCapture?.(e.pointerId);
      if (this.onGesture) this.onGesture();
    });
    window.addEventListener('pointerup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  once(code) {
    if (this.justPressed.has(code)) {
      this.justPressed.delete(code);
      return true;
    }
    return false;
  }

  get axisX() {
    let x = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    return x;
  }

  get jumpHeld() {
    return this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp');
  }

  get mining() {
    return this.mouse.left;
  }

  endFrame() {
    this.justPressed.clear();
    this.clicked = false;
    this.placeQueued = false;
  }
}
