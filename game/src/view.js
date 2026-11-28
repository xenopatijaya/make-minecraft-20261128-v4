// Camera projection helpers shared by the simulation and the renderer.

import { VIEW_W, VIEW_H } from './config.js';

export function worldToScreen(cam, wx, wy) {
  const z = cam.zoom;
  return [VIEW_W / 2 + (wx - cam.x) * z + cam.shakeX, VIEW_H / 2 + (wy - cam.y) * z + cam.shakeY];
}

export function screenToWorld(cam, sx, sy) {
  const z = cam.zoom;
  return [(sx - VIEW_W / 2 - cam.shakeX) / z + cam.x, (sy - VIEW_H / 2 - cam.shakeY) / z + cam.y];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
