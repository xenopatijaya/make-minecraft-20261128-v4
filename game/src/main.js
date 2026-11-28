// FLIPSTEAD boot: one canvas, one game, one input, one loop.

import * as C from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

const sound = new Sound();
const game = new Game({ canvas, seed, sound });
const input = new Input(canvas);

if (shot) {
  game.shotMode = true;
  stageShot(shot, game);
  game.frozen = true;
  sound.setMuted(true);
} else {
  input.onGesture = () => sound.unlock();
}

let last = performance.now();
let frames = 0;

function loop(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;

  if (!game.frozen) {
    game.setMouse(input.mouse.x, input.mouse.y);
    game.update(dt, input);
  } else {
    game.animT += dt;
    if (game.mode === C.MODE_TITLE) game.titleT += dt;
  }

  draw(game.ctx, game);
  input.endFrame();
  frames += 1;
  if (shot && frames >= 3) window.__shotReady = true;
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// A tiny handle for play-testing from the console; not used by the game itself.
window.flipstead = game;
