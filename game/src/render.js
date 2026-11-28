// FLIPSTEAD's renderer: procedural tiles, bloom, parallax, the flipwright, HUD and screens.
// Everything is drawn to one 1280x720 canvas; no images are loaded.

import * as C from './config.js';
import { worldToScreen } from './view.js';
import { mulberry32, hash2 } from './rng.js';

const FONT = 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const texCache = new Map();

/* ------------------------------------------------------------------ textures */

function tex(type) {
  let canvas = texCache.get(type);
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const g = canvas.getContext('2d');
  const rnd = mulberry32(type * 977 + 31);

  if (type === C.TURF) {
    g.fillStyle = '#3fbf8f';
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#2b8d6b';
    g.fillRect(0, 25, 32, 7);
    for (let i = 0; i < 46; i += 1) {
      g.fillStyle = rnd() > 0.45 ? 'rgba(21,92,72,0.35)' : 'rgba(160,255,210,0.30)';
      g.fillRect(Math.floor(rnd() * 31), Math.floor(rnd() * 30), 2 + Math.floor(rnd() * 3), 2);
    }
    g.fillStyle = 'rgba(210,255,235,0.45)';
    g.fillRect(0, 0, 32, 2);
    g.fillStyle = 'rgba(90,60,40,0.5)';
    g.fillRect(0, 30, 32, 2);
  } else if (type === C.SOIL) {
    g.fillStyle = '#8a5b3c';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 40; i += 1) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(70,42,26,0.45)' : 'rgba(190,135,95,0.30)';
      g.fillRect(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 2 + Math.floor(rnd() * 3), 2);
    }
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle = 'rgba(210,180,150,0.28)';
      g.beginPath();
      g.ellipse(4 + rnd() * 24, 4 + rnd() * 24, 1.6, 1.1, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  } else if (type === C.ROCK) {
    g.fillStyle = '#4b4762';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 26; i += 1) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(30,27,45,0.4)' : 'rgba(120,114,158,0.32)';
      g.fillRect(Math.floor(rnd() * 29), Math.floor(rnd() * 29), 3 + Math.floor(rnd() * 4), 2 + Math.floor(rnd() * 3));
    }
    g.strokeStyle = 'rgba(18,16,30,0.45)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 2; i += 1) {
      g.beginPath();
      g.moveTo(rnd() * 10, rnd() * 32);
      g.lineTo(10 + rnd() * 12, 8 + rnd() * 20);
      g.lineTo(20 + rnd() * 12, rnd() * 32);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(0, 0, 32, 1.5);
  } else if (type === C.ANCHOR) {
    g.fillStyle = '#211d33';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 22; i += 1) {
      g.fillStyle = 'rgba(90,80,135,0.18)';
      g.fillRect(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 2, 2);
    }
    g.strokeStyle = 'rgba(150,135,220,0.14)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(16, 16, 9, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(16, 16, 4, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, 0, 32, 2);
  } else if (type === C.GLOW) {
    g.fillStyle = '#1c2a3c';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 18; i += 1) {
      g.fillStyle = 'rgba(70,120,150,0.18)';
      g.fillRect(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 2, 2);
    }
    for (let i = 0; i < 3; i += 1) {
      const cx = 7 + i * 9 + rnd() * 3;
      const cy = 9 + rnd() * 13;
      const grd = g.createLinearGradient(cx - 5, cy - 8, cx + 5, cy + 8);
      grd.addColorStop(0, '#d8fdff');
      grd.addColorStop(0.5, '#70f2ff');
      grd.addColorStop(1, '#1e8fa8');
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 5, cy);
      g.lineTo(cx, cy + 8);
      g.lineTo(cx - 5, cy);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(cx - 1, cy - 3, 2, 5);
    }
  } else if (type === C.SHARD) {
    g.fillStyle = '#241a33';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 20; i += 1) {
      g.fillStyle = 'rgba(110,80,150,0.22)';
      g.fillRect(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 2, 2);
    }
    const grd = g.createLinearGradient(10, 4, 22, 28);
    grd.addColorStop(0, '#fff6d0');
    grd.addColorStop(0.4, '#ffca6b');
    grd.addColorStop(1, '#d98a2b');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(16, 3);
    g.lineTo(25, 16);
    g.lineTo(16, 29);
    g.lineTo(7, 16);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.beginPath();
    g.moveTo(16, 6);
    g.lineTo(20, 16);
    g.lineTo(16, 14);
    g.lineTo(12, 16);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(80,45,15,0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(16, 3);
    g.lineTo(16, 29);
    g.stroke();
  } else {
    g.fillStyle = '#4b4762';
    g.fillRect(0, 0, 32, 32);
  }

  texCache.set(type, canvas);
  return canvas;
}

/* ------------------------------------------------------------------ helpers */

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 14, fill = C.COLOR.panel, line = C.COLOR.panelLine) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = line;
  ctx.stroke();
  ctx.restore();
}

function label(ctx, str, x, y, size, color = C.COLOR.text, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 700} ${size}px ${FONT}`;
  ctx.textAlign = opts.align ?? 'left';
  ctx.textBaseline = opts.baseline ?? 'alphabetic';
  if (opts.spacing !== undefined) ctx.letterSpacing = `${opts.spacing}px`;
  ctx.fillStyle = color;
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = opts.blur ?? 14;
  }
  ctx.fillText(str, x, y);
  ctx.restore();
}

function heart(ctx, cx, cy, s, filled) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.62);
  ctx.bezierCurveTo(cx - s * 1.25, cy - s * 0.18, cx - s * 0.62, cy - s * 1.05, cx, cy - s * 0.32);
  ctx.bezierCurveTo(cx + s * 0.62, cy - s * 1.05, cx + s * 1.25, cy - s * 0.18, cx, cy + s * 0.62);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5f86' : 'rgba(255,95,134,0.10)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = filled ? 'rgba(255,205,215,0.95)' : 'rgba(255,95,134,0.40)';
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.36, cy - s * 0.28, s * 0.2, s * 0.13, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function diamond(ctx, cx, cy, r, filled, color = C.COLOR.gold) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.35, cy - r * 0.1);
    ctx.lineTo(cx, cy + r * 0.35);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,202,107,0.06)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255,202,107,0.35)';
    ctx.stroke();
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, size, color, opts = {}) {
  ctx.save();
  ctx.font = `${opts.weight ?? 500} ${size}px ${FONT}`;
  const words = text.split(' ');
  let line = '';
  let ty = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      label(ctx, line, x, ty, size, color, opts);
      line = word;
      ty += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) label(ctx, line, x, ty, size, color, opts);
  ctx.restore();
  return ty;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/* ------------------------------------------------------------------ background */

const STARS = (() => {
  const rnd = mulberry32(4242);
  const list = [];
  for (let i = 0; i < 190; i += 1) {
    list.push({
      x: rnd(),
      y: rnd(),
      r: 0.5 + rnd() * 1.8,
      depth: 0.04 + rnd() * 0.3,
      phase: rnd() * Math.PI * 2,
      hue: rnd() > 0.8 ? '#b9e9ff' : rnd() > 0.7 ? '#ffe3b0' : '#e8f0ff',
    });
  }
  return list;
})();

const DISTANT = [
  { x: 0.1, y: 0.28, w: 210, h: 46, rot: -0.08, depth: 0.16, alpha: 0.30 },
  { x: 0.62, y: 0.16, w: 150, h: 30, rot: 0.1, depth: 0.2, alpha: 0.22 },
  { x: 0.82, y: 0.62, w: 260, h: 54, rot: -0.05, depth: 0.12, alpha: 0.26 },
  { x: 0.35, y: 0.78, w: 190, h: 38, rot: 0.06, depth: 0.18, alpha: 0.2 },
  { x: 0.48, y: 0.46, w: 90, h: 20, rot: -0.14, depth: 0.09, alpha: 0.16 },
];

function drawSky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, C.VIEW_H);
  grad.addColorStop(0, '#060512');
  grad.addColorStop(0.38, '#121030');
  grad.addColorStop(0.7, '#271a43');
  grad.addColorStop(1, '#3a2148');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);

  const cam = game.cam;
  const nebulae = [
    [0.22, 0.28, 540, 'rgba(96,64,186,0.20)'],
    [0.74, 0.2, 470, 'rgba(36,142,168,0.16)'],
    [0.52, 0.82, 600, 'rgba(190,96,92,0.10)'],
    [0.92, 0.56, 430, 'rgba(132,66,178,0.14)'],
  ];
  for (const [nx, ny, nr, color] of nebulae) {
    const g = ctx.createRadialGradient(
      ((nx * C.VIEW_W - cam.x * 0.35) % C.VIEW_W + C.VIEW_W) % C.VIEW_W,
      ny * C.VIEW_H,
      0,
      ((nx * C.VIEW_W - cam.x * 0.35) % C.VIEW_W + C.VIEW_W) % C.VIEW_W,
      ny * C.VIEW_H,
      nr,
    );
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  }

  for (const star of STARS) {
    const sx = ((star.x * C.VIEW_W - cam.x * star.depth * 1.2) % C.VIEW_W + C.VIEW_W) % C.VIEW_W;
    const sy = ((star.y * C.VIEW_H - cam.y * star.depth * 0.7) % C.VIEW_H + C.VIEW_H) % C.VIEW_H;
    const tw = 0.55 + 0.45 * Math.sin(game.animT * (0.8 + star.depth * 3) + star.phase);
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = star.hue;
    ctx.fillRect(sx, sy, star.r, star.r);
    if (star.r > 1.6) {
      ctx.globalAlpha = tw * 0.16;
      ctx.fillRect(sx - 2, sy + star.r / 2 - 0.3, 6, 0.7);
    }
  }
  ctx.globalAlpha = 1;

  // Far silhouettes: other islands in the deep.
  for (const d of DISTANT) {
    const sx = ((d.x * C.VIEW_W - cam.x * d.depth * 1.6) % (C.VIEW_W + 400) + C.VIEW_W + 400) % (C.VIEW_W + 400) - 200;
    const sy = d.y * C.VIEW_H;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(d.rot + Math.sin(game.animT * 0.2 + d.x * 10) * 0.02);
    const g = ctx.createLinearGradient(0, -d.h / 2, 0, d.h / 2);
    g.addColorStop(0, `rgba(58,44,88,${d.alpha})`);
    g.addColorStop(1, `rgba(12,10,28,${d.alpha * 0.7})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-d.w / 2, 0);
    ctx.quadraticCurveTo(-d.w * 0.3, -d.h / 2, d.w * 0.32, -d.h / 3);
    ctx.quadraticCurveTo(d.w / 2, -d.h / 5, d.w / 2, 0);
    ctx.quadraticCurveTo(d.w * 0.24, d.h / 2, -d.w * 0.36, d.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ terrain */

function drawTile(ctx, game, b, tx, ty, sx, sy, s) {
  const world = game.world;
  if (b === C.EMBER) {
    const g = ctx.createLinearGradient(0, sy, 0, sy + s);
    g.addColorStop(0, '#ffd47a');
    g.addColorStop(0.32, '#ff8a3d');
    g.addColorStop(0.78, '#c0341f');
    g.addColorStop(1, '#6e1a14');
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, s + 1, s + 1);
    for (let i = 0; i < 3; i += 1) {
      const ph = (game.animT * (0.5 + i * 0.12) + hash2(tx, ty + i * 7, 3)) % 1;
      const bx = sx + s * (0.18 + hash2(tx + i, ty, 9) * 0.64);
      const by = sy + s * (1 - ph);
      const rr = s * 0.06 * (1 - ph * 0.4);
      ctx.fillStyle = `rgba(255,232,170,${0.55 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(bx, by, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(sx, sy, s, Math.max(1, s * 0.06));
    return;
  }
  if (b === C.GATE) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx, sy, s + 1, s + 1);
    ctx.clip();
    const cx = sx + s / 2;
    const cy = sy + s / 2;
    const g = ctx.createRadialGradient(cx, cy, s * 0.05, cx, cy, s * 0.75);
    g.addColorStop(0, '#f6ecff');
    g.addColorStop(0.28, '#b47bff');
    g.addColorStop(0.66, '#4a3387');
    g.addColorStop(1, '#170f2e');
    ctx.fillStyle = g;
    ctx.fillRect(sx, sy, s + 1, s + 1);
    for (let k = 0; k < 3; k += 1) {
      const a0 = game.animT * (0.9 + k * 0.5) + k * 2.1;
      ctx.strokeStyle = k === 1 ? 'rgba(126,249,255,0.7)' : 'rgba(243,230,255,0.5)';
      ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath();
      ctx.arc(cx, cy, s * (0.22 + k * 0.12), a0, a0 + 1.9);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.drawImage(tex(b), sx, sy, s + 1, s + 1);

  const above = world.get(tx, ty - 1);
  const below = world.get(tx, ty + 1);
  if (!world.isSolid(tx, ty - 1)) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(sx, sy, s, Math.max(1, s * 0.07));
    if (b === C.TURF) {
      ctx.strokeStyle = 'rgba(150,255,214,0.55)';
      ctx.lineWidth = Math.max(1, s * 0.05);
      for (let i = 0; i < 4; i += 1) {
        const bx = sx + s * (0.12 + i * 0.24 + hash2(tx, i, 5) * 0.1);
        const bh = s * (0.1 + hash2(tx, i, 11) * 0.14);
        const sway = Math.sin(game.animT * 1.6 + tx + i) * s * 0.03;
        ctx.beginPath();
        ctx.moveTo(bx, sy);
        ctx.lineTo(bx + sway, sy - bh);
        ctx.stroke();
      }
    }
  }
  if (!world.isSolid(tx, ty + 1)) {
    ctx.fillStyle = 'rgba(6,5,16,0.35)';
    ctx.fillRect(sx, sy + s - Math.max(1, s * 0.08), s, Math.max(1, s * 0.08));
  }
  if (above === C.AIR || !world.isSolid(tx, ty - 1)) {
    // keep the side shadows subtle so stacked tiles still read as a mass
  }
  if (!world.isSolid(tx - 1, ty)) {
    ctx.fillStyle = 'rgba(6,5,16,0.16)';
    ctx.fillRect(sx, sy, Math.max(1, s * 0.05), s);
  }
  if (!world.isSolid(tx + 1, ty)) {
    ctx.fillStyle = 'rgba(6,5,16,0.16)';
    ctx.fillRect(sx + s - Math.max(1, s * 0.05), sy, Math.max(1, s * 0.05), s);
  }
  if (b === C.SHARD) {
    const pulse = 0.55 + 0.45 * Math.sin(game.animT * 3 + tx * 0.7 + ty);
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.fillStyle = '#fff0b8';
    ctx.fillRect(sx + s * 0.14, sy + s * 0.14, s * 0.72, s * 0.72);
    ctx.globalAlpha = 1;
  }
}

function drawTerrain(ctx, game) {
  const cam = game.cam;
  const z = cam.zoom;
  const ox = C.VIEW_W / 2 - cam.x * z + cam.shakeX;
  const oy = C.VIEW_H / 2 - cam.y * z + cam.shakeY;
  const s = C.TILE * z;
  const x0 = Math.max(0, Math.floor(-ox / s) - 1);
  const x1 = Math.min(C.WORLD_W - 1, Math.floor((C.VIEW_W - ox) / s) + 1);
  const y0 = Math.max(0, Math.floor(-oy / s) - 1);
  const y1 = Math.min(C.WORLD_H - 1, Math.floor((C.VIEW_H - oy) / s) + 1);

  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      const b = game.world.get(tx, ty);
      if (!b) continue;
      drawTile(ctx, game, b, tx, ty, tx * C.TILE * z + ox, ty * C.TILE * z + oy, s);
    }
  }

  // Bloom: light leaks through rock from every glow, ember and shard.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      const b = game.world.get(tx, ty);
      if (b !== C.GLOW && b !== C.SHARD && b !== C.EMBER && b !== C.GATE) continue;
      const [px, py] = worldToScreen(cam, tx * C.TILE + C.TILE / 2, ty * C.TILE + C.TILE / 2);
      let radius = z * C.TILE * 3.1;
      let color = 'rgba(112,242,255,';
      let alpha = 0.22 + 0.06 * Math.sin(game.animT * 2 + tx * 0.5);
      if (b === C.SHARD) {
        radius = z * C.TILE * 4.4;
        color = 'rgba(255,196,88,';
        alpha = 0.26 + 0.12 * Math.sin(game.animT * 3 + tx);
      } else if (b === C.EMBER) {
        radius = z * C.TILE * 4.2;
        color = 'rgba(255,110,50,';
        alpha = 0.24;
      } else if (b === C.GATE) {
        radius = z * C.TILE * 6;
        color = 'rgba(180,123,255,';
        alpha = 0.3;
      }
      if (radius < 2) continue;
      const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
      g.addColorStop(0, `${color}${alpha})`);
      g.addColorStop(1, `${color}0)`);
      ctx.fillStyle = g;
      ctx.fillRect(px - radius, py - radius, radius * 2, radius * 2);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ actors */

function drawParticles(ctx, game) {
  const cam = game.cam;
  const z = cam.zoom;
  for (const p of game.particles.list) {
    const [sx, sy] = worldToScreen(cam, p.x * C.TILE, p.y * C.TILE);
    if (sx < -30 || sy < -30 || sx > C.VIEW_W + 30 || sy > C.VIEW_H + 30) continue;
    const a = clamp01(p.life / p.max);
    const size = Math.max(1, p.size * C.TILE * z * (0.6 + a * 0.6));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(sx, sy);
    ctx.rotate(p.spin);
    if (p.glow) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
    }
    ctx.fillStyle = p.color;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const cam = game.cam;
  const z = cam.zoom;
  const u = C.TILE * z;
  const [sx, sy] = worldToScreen(cam, p.x * C.TILE, p.y * C.TILE);
  const alpha = game.invuln > 0 && Math.sin(game.animT * 34) > 0 ? 0.42 : 1;

  if (game.flipFx > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = u * (0.9 + (1 - game.flipFx) * 2.2);
    const g = ctx.createRadialGradient(sx, sy, u * 0.1, sx, sy, r);
    g.addColorStop(0, `rgba(126,249,255,${0.30 * game.flipFx})`);
    g.addColorStop(0.6, `rgba(180,123,255,${0.16 * game.flipFx})`);
    g.addColorStop(1, 'rgba(126,249,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sx, sy);
  if (p.grounded) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = '#03030a';
    ctx.beginPath();
    ctx.ellipse(0, p.gdir * (u * 0.66), u * 0.34, u * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (p.gdir < 0) ctx.rotate(Math.PI);
  ctx.scale(p.facing, 1);

  const walk = Math.sin(p.walkPhase) * (p.grounded ? 1 : 0.35);
  const bob = p.grounded ? Math.abs(Math.sin(p.walkPhase)) * u * 0.03 : 0;

  // scarf, trailing behind the facing direction
  ctx.fillStyle = '#ff8f6b';
  ctx.beginPath();
  ctx.moveTo(-u * 0.24, -u * 0.12 + bob);
  ctx.quadraticCurveTo(-u * 0.56, -u * 0.02 + Math.sin(game.animT * 7) * u * 0.06, -u * 0.72, u * 0.12);
  ctx.lineTo(-u * 0.58, u * 0.2);
  ctx.quadraticCurveTo(-u * 0.4, u * 0.06, -u * 0.22, u * 0.06);
  ctx.closePath();
  ctx.fill();

  // legs
  ctx.fillStyle = '#204f5c';
  ctx.fillRect(-u * 0.22, u * 0.33 + walk * u * 0.06, u * 0.16, u * 0.3);
  ctx.fillRect(u * 0.05, u * 0.33 - walk * u * 0.06, u * 0.16, u * 0.3);
  ctx.fillStyle = '#123039';
  ctx.fillRect(-u * 0.24, u * 0.6 + walk * u * 0.06, u * 0.2, u * 0.08);
  ctx.fillRect(u * 0.03, u * 0.6 - walk * u * 0.06, u * 0.2, u * 0.08);

  // torso poncho
  ctx.fillStyle = '#f4e2bd';
  ctx.strokeStyle = '#2a2338';
  ctx.lineWidth = Math.max(1.2, u * 0.035);
  roundRect(ctx, -u * 0.28, -u * 0.2 + bob, u * 0.56, u * 0.62, u * 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a7f8c';
  ctx.fillRect(-u * 0.28, u * 0.18 + bob, u * 0.56, u * 0.14);
  ctx.fillStyle = '#ffca6b';
  ctx.fillRect(-u * 0.06, -u * 0.2 + bob, u * 0.12, u * 0.38);

  // head + hood
  ctx.fillStyle = '#f4e2bd';
  roundRect(ctx, -u * 0.24, -u * 0.66 + bob, u * 0.48, u * 0.46, u * 0.15);
  ctx.fill();
  ctx.strokeStyle = '#2a2338';
  ctx.stroke();
  ctx.fillStyle = '#2a7f8c';
  ctx.beginPath();
  ctx.arc(0, -u * 0.44 + bob, u * 0.28, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1a3841';
  ctx.fillRect(-u * 0.26, -u * 0.48 + bob, u * 0.52, u * 0.09);
  // visor
  ctx.fillStyle = '#7ef9ff';
  ctx.shadowColor = '#7ef9ff';
  ctx.shadowBlur = u * 0.28;
  roundRect(ctx, -u * 0.19, -u * 0.41 + bob, u * 0.38, u * 0.11, u * 0.05);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-u * 0.14, -u * 0.395 + bob, u * 0.1, u * 0.03);

  // a held cube of the selected block
  const hold = C.SLOT_ORDER[game.slot];
  if (hold && game.mode === C.MODE_PLAY) {
    ctx.drawImage(tex(hold), u * 0.2, u * 0.08, u * 0.2, u * 0.2);
  }
  ctx.restore();
}

function drawCursor(ctx, game) {
  if (game.mode !== C.MODE_PLAY) return;
  const t = game.mouseTile;
  if (!t.valid) return;
  const cam = game.cam;
  const z = cam.zoom;
  const [sx, sy] = worldToScreen(cam, t.x * C.TILE, t.y * C.TILE);
  const s = C.TILE * z;
  const type = game.world.get(t.x, t.y);
  const ok = game.world.isBreakable(t.x, t.y) || type === C.AIR;
  const color = ok ? '#ffe9a8' : '#ff6b8a';
  const pulse = 0.55 + 0.45 * Math.sin(game.animT * 8);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.5 + pulse * 0.4;
  ctx.lineWidth = Math.max(1, z * 1.6);
  ctx.strokeRect(sx + 1, sy + 1, s - 2, s - 2);
  ctx.globalAlpha = 0.9;
  const c = Math.min(s * 0.3, 7);
  ctx.beginPath();
  ctx.moveTo(sx, sy + c);
  ctx.lineTo(sx, sy);
  ctx.lineTo(sx + c, sy);
  ctx.moveTo(sx + s - c, sy);
  ctx.lineTo(sx + s, sy);
  ctx.lineTo(sx + s, sy + c);
  ctx.moveTo(sx, sy + s - c);
  ctx.lineTo(sx, sy + s);
  ctx.lineTo(sx + c, sy + s);
  ctx.moveTo(sx + s - c, sy + s);
  ctx.lineTo(sx + s, sy + s);
  ctx.lineTo(sx + s, sy + s - c);
  ctx.stroke();
  ctx.restore();
}

/* ------------------------------------------------------------------ HUD */

function drawHud(ctx, game) {
  const { COLOR } = C;
  const lives = game.lives;
  panel(ctx, 24, 18, 356, 96);
  for (let i = 0; i < C.START_LIVES; i += 1) heart(ctx, 52 + i * 34, 48, 11, i < lives);
  label(ctx, `${lives} ${lives === 1 ? 'LIFE' : 'LIVES'}`, 162, 52, 13, COLOR.dim, { spacing: 2, weight: 700 });

  label(ctx, 'SHARDS', 254, 53, 12, COLOR.dim, { spacing: 2 });
  for (let i = 0; i < C.TOTAL_SHARDS; i += 1) {
    diamond(ctx, 48 + i * 26, 78, 7, i < game.shards);
  }
  label(ctx, `${game.shards}/8`, 336, 83, 15, game.shards >= 8 ? COLOR.gold : COLOR.text, {
    align: 'right',
    weight: 800,
  });

  panel(ctx, C.VIEW_W - 324, 18, 300, 96);
  label(ctx, 'SCORE', C.VIEW_W - 300, 48, 12, COLOR.dim, { spacing: 2 });
  label(ctx, String(game.score).padStart(6, '0'), C.VIEW_W - 48, 52, 28, COLOR.text, {
    align: 'right',
    weight: 800,
    glow: 'rgba(126,249,255,0.35)',
  });
  label(ctx, 'TIME', C.VIEW_W - 300, 86, 12, COLOR.dim, { spacing: 2 });
  const mins = Math.floor(game.runTime / 60);
  const secs = Math.floor(game.runTime % 60);
  label(ctx, `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, C.VIEW_W - 48, 90, 18, COLOR.text, {
    align: 'right',
    weight: 700,
  });
  if (game.sound) {
    const mx = C.VIEW_W - 46;
    const my = 102;
    ctx.fillStyle = game.sound.muted ? COLOR.danger : COLOR.dim;
    ctx.beginPath();
    ctx.moveTo(mx - 8, my - 1);
    ctx.lineTo(mx - 4, my - 1);
    ctx.lineTo(mx + 1, my - 5);
    ctx.lineTo(mx + 1, my + 5);
    ctx.lineTo(mx - 4, my + 1);
    ctx.lineTo(mx - 8, my + 1);
    ctx.closePath();
    ctx.fill();
    if (game.sound.muted) {
      ctx.strokeStyle = COLOR.danger;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx + 4, my - 4);
      ctx.lineTo(mx + 9, my + 4);
      ctx.stroke();
    }
  }

  const gateMsg = game.gateOpen
    ? 'SKY GATE OPEN · FLIP UP AND FLY THROUGH'
    : `SKY GATE SEALED · ${C.TOTAL_SHARDS - game.shards} SHARD${C.TOTAL_SHARDS - game.shards === 1 ? '' : 'S'} LEFT`;
  panel(ctx, C.VIEW_W / 2 - 232, 18, 464, 42, 12, game.gateOpen ? 'rgba(60,34,96,0.72)' : C.COLOR.panel, game.gateOpen ? 'rgba(255,202,107,0.55)' : C.COLOR.panelLine);
  label(ctx, gateMsg, C.VIEW_W / 2, 45, 13, game.gateOpen ? COLOR.gold : COLOR.dim, {
    align: 'center',
    spacing: 1.5,
    weight: 800,
    glow: game.gateOpen ? 'rgba(255,202,107,0.6)' : undefined,
  });

  // block slots
  for (let i = 0; i < C.SLOT_ORDER.length; i += 1) {
    const type = C.SLOT_ORDER[i];
    const x = 24 + i * 74;
    const y = C.VIEW_H - 96;
    const selected = game.slot === i;
    panel(ctx, x, y, 64, 64, 12, selected ? 'rgba(20,48,58,0.92)' : C.COLOR.panel, selected ? COLOR.cyan : C.COLOR.panelLine);
    ctx.drawImage(tex(type), x + 16, y + 8, 32, 32);
    label(ctx, String(i + 1), x + 8, y + 20, 11, COLOR.dim);
    label(ctx, String(game.inv[type] ?? 0), x + 56, y + 58, 14, (game.inv[type] ?? 0) > 0 ? COLOR.text : COLOR.danger, {
      align: 'right',
      weight: 800,
    });
    if (selected) {
      ctx.save();
      ctx.strokeStyle = COLOR.cyan;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      roundRect(ctx, x + 4, y + 4, 56, 56, 9);
      ctx.stroke();
      ctx.restore();
    }
  }

  // gravity pill
  const gx = C.VIEW_W - 292;
  const gy = C.VIEW_H - 96;
  panel(ctx, gx, gy, 268, 64, 12, 'rgba(9,8,24,0.82)', game.player.gdir < 0 ? 'rgba(126,249,255,0.55)' : 'rgba(255,202,107,0.4)');
  const up = game.player.gdir < 0;
  ctx.save();
  ctx.translate(gx + 34, gy + 32);
  ctx.fillStyle = up ? COLOR.cyan : COLOR.gold;
  ctx.shadowColor = up ? COLOR.cyan : COLOR.gold;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  if (up) {
    ctx.moveTo(0, -15);
    ctx.lineTo(12, 6);
    ctx.lineTo(4, 6);
    ctx.lineTo(4, 15);
    ctx.lineTo(-4, 15);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-12, 6);
  } else {
    ctx.moveTo(0, 15);
    ctx.lineTo(12, -6);
    ctx.lineTo(4, -6);
    ctx.lineTo(4, -15);
    ctx.lineTo(-4, -15);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-12, -6);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  label(ctx, up ? 'GRAVITY UP' : 'GRAVITY DOWN', gx + 60, gy + 28, 16, up ? COLOR.cyan : COLOR.gold, {
    weight: 800,
    spacing: 1,
  });
  label(ctx, up ? 'ceiling is floor · F flips' : 'ground is floor · F flips', gx + 60, gy + 46, 11, COLOR.dim);

  label(
    ctx,
    'A/D move · SPACE jump · F flip · LMB mine · RMB place · 1-3 block · P pause · M mute',
    C.VIEW_W / 2,
    C.VIEW_H - 16,
    11,
    'rgba(160,178,210,0.75)',
    { align: 'center', spacing: 0.6 },
  );

  if (game.message && game.messageTimer > 0) {
    const a = clamp01(game.messageTimer / 0.6);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a);
    panel(ctx, C.VIEW_W / 2 - 220, C.VIEW_H - 168, 440, 42, 12, 'rgba(12,10,30,0.86)', 'rgba(255,202,107,0.35)');
    label(ctx, game.message, C.VIEW_W / 2, C.VIEW_H - 141, 14, COLOR.gold, { align: 'center', weight: 700 });
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ screens */

function drawLogo(ctx, x, y, size) {
  const text = 'FLIPSTEAD';
  ctx.save();
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  let cx = x;
  const grad = ctx.createLinearGradient(x, y - size, x + size * 5.4, y);
  grad.addColorStop(0, '#d6fff6');
  grad.addColorStop(0.35, '#7ef9ff');
  grad.addColorStop(0.7, '#b47bff');
  grad.addColorStop(1, '#ffca6b');
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    ctx.fillStyle = 'rgba(4,3,12,0.9)';
    ctx.fillText(ch, cx + 3, y + 4);
    ctx.fillStyle = grad;
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + size * 0.055;
  }
  ctx.restore();
  return cx;
}

function drawTitle(ctx, game) {
  const { COLOR } = C;
  const g = ctx.createLinearGradient(0, 0, 780, 0);
  g.addColorStop(0, 'rgba(5,4,16,0.96)');
  g.addColorStop(0.62, 'rgba(5,4,16,0.86)');
  g.addColorStop(1, 'rgba(5,4,16,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 800, C.VIEW_H);

  label(ctx, 'A GRAVITY-BENDING VOXEL SANDBOX', 66, 72, 12, 'rgba(126,249,255,0.8)', { spacing: 4, weight: 700 });
  drawLogo(ctx, 62, 158, 66);
  label(ctx, 'The ceiling is the floor.', 66, 202, 22, COLOR.text, { weight: 600 });
  wrapText(
    ctx,
    'Eight shards are sealed inside a hanging isle. Flip gravity to walk its underside, mine the sky, and open the gate above the void.',
    66,
    240,
    560,
    24,
    15,
    'rgba(190,204,232,0.92)',
  );

  // twist card
  panel(ctx, 64, 306, 372, 118, 14, 'rgba(22,14,44,0.72)', 'rgba(180,123,255,0.5)');
  ctx.save();
  ctx.translate(94, 336);
  ctx.strokeStyle = COLOR.cyan;
  ctx.fillStyle = COLOR.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(11, 2);
  ctx.lineTo(4, 2);
  ctx.lineTo(4, 14);
  ctx.lineTo(-4, 14);
  ctx.lineTo(-4, 2);
  ctx.lineTo(-11, 2);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  label(ctx, 'THE TWIST', 126, 330, 12, COLOR.violet, { spacing: 3, weight: 800 });
  wrapText(ctx, 'Press F and the world turns over: ceilings become floors, drops become climbs, and every shard above is finally in reach.', 126, 354, 286, 19, 13, 'rgba(210,216,238,0.92)');

  const rows = [
    ['A / D  or  ← →', 'walk'],
    ['SPACE', 'jump'],
    ['F', 'flip gravity'],
    ['LMB / RMB', 'mine / place'],
    ['1  2  3', 'choose block'],
    ['P  ·  M  ·  R', 'pause · mute · retry'],
  ];
  rows.forEach(([key, what], i) => {
    const col = i < 3 ? 0 : 1;
    const row = i % 3;
    const x = 66 + col * 292;
    const y = 468 + row * 30;
    label(ctx, key, x, y, 13, COLOR.cyan, { weight: 800 });
    label(ctx, what, x + 118, y, 13, 'rgba(178,192,220,0.9)', { weight: 500 });
  });

  const pulse = 0.6 + 0.4 * Math.sin(game.titleT * 2.6);
  ctx.save();
  ctx.globalAlpha = 0.75 + pulse * 0.25;
  panel(ctx, 64, 596, 360, 50, 25, 'rgba(28,84,92,0.9)', 'rgba(126,249,255,0.8)');
  label(ctx, 'PRESS ENTER OR CLICK TO DROP IN', 244, 628, 14, '#eaffff', {
    align: 'center',
    weight: 900,
    spacing: 1.5,
    glow: 'rgba(126,249,255,0.7)',
  });
  ctx.restore();

  if (game.best > 0) {
    label(ctx, `BEST SCORE  ${String(game.best).padStart(6, '0')}`, 66, 686, 13, 'rgba(255,202,107,0.9)', {
      weight: 800,
      spacing: 2,
    });
  } else {
    label(ctx, 'NO RUN RECORDED YET', 66, 686, 12, 'rgba(140,156,190,0.7)', { spacing: 2 });
  }

  label(ctx, `${C.TOTAL_SHARDS} SHARDS · ${C.START_LIVES} LIVES · ONE SKY GATE`, C.VIEW_W - 36, C.VIEW_H - 30, 12, 'rgba(170,184,214,0.7)', {
    align: 'right',
    spacing: 2,
  });
}

function statRow(ctx, x, y, w, key, value, color = C.COLOR.text) {
  label(ctx, key, x, y, 13, C.COLOR.dim, { spacing: 1.5 });
  label(ctx, value, x + w, y, 15, color, { align: 'right', weight: 800 });
}

function drawEndScreen(ctx, game, won) {
  const { COLOR } = C;
  ctx.save();
  ctx.fillStyle = 'rgba(4,3,14,0.55)';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);

  const w = 620;
  const x = (C.VIEW_W - w) / 2;
  panel(ctx, x, 40, w, 232, 20, won ? 'rgba(30,20,60,0.92)' : 'rgba(42,14,30,0.92)', won ? 'rgba(255,202,107,0.7)' : 'rgba(255,107,138,0.7)');
  label(
    ctx,
    won ? 'SKY GATE CROSSED' : 'THE VOID KEEPS YOU',
    C.VIEW_W / 2,
    100,
    38,
    won ? COLOR.gold : COLOR.danger,
    { align: 'center', weight: 900, spacing: 3, glow: won ? 'rgba(255,202,107,0.7)' : 'rgba(255,107,138,0.6)' },
  );
  label(
    ctx,
    won ? 'You turned the world over and walked out through the top.' : game.deathReason === 'melt' ? 'The ember pools took your last life.' : 'You fell out of the world with shards still sealed.',
    C.VIEW_W / 2,
    130,
    14,
    'rgba(205,214,238,0.9)',
    { align: 'center', weight: 500 },
  );

  const cw = 236;
  statRow(ctx, x + 40, 176, cw, 'SHARDS', `${game.shards}/8`, COLOR.cyan);
  statRow(ctx, x + 40, 204, cw, 'BLOCKS MINED', String(game.blocksMined));
  statRow(ctx, x + 40, 232, cw, 'BLOCKS PLACED', String(game.blocksPlaced));
  const rx = x + w - 40 - cw;
  statRow(ctx, rx, 176, cw, 'TIME', `${String(Math.floor(game.runTime / 60)).padStart(2, '0')}:${String(Math.floor(game.runTime % 60)).padStart(2, '0')}`);
  statRow(ctx, rx, 204, cw, 'TIME BONUS', won ? `+${game.bonus}` : '—');
  statRow(ctx, rx, 232, cw, 'FINAL SCORE', String(game.finalScore || game.score), COLOR.gold);

  const pulse = 0.65 + 0.35 * Math.sin(game.animT * 3);
  ctx.globalAlpha = pulse;
  label(ctx, 'PRESS R OR CLICK TO RUN AGAIN', C.VIEW_W / 2, 318, 15, '#eef7ff', {
    align: 'center',
    weight: 900,
    spacing: 2,
  });
  ctx.restore();
}

function drawPause(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(4,3,14,0.62)';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  const w = 520;
  const h = 330;
  const x = (C.VIEW_W - w) / 2;
  const y = (C.VIEW_H - h) / 2;
  panel(ctx, x, y, w, h, 20, 'rgba(12,10,32,0.94)', 'rgba(126,249,255,0.5)');
  label(ctx, 'PAUSED', C.VIEW_W / 2, y + 62, 36, C.COLOR.cyan, { align: 'center', weight: 900, spacing: 5 });
  label(ctx, `Shards ${game.shards}/8 · Score ${game.score} · Lives ${game.lives}`, C.VIEW_W / 2, y + 96, 13, C.COLOR.dim, {
    align: 'center',
  });
  const lines = [
    'A / D or arrows   walk',
    'SPACE   jump',
    'F   flip gravity',
    'LMB mine · RMB place blocks',
    '1 2 3   soil · stone · glowmoss',
  ];
  lines.forEach((line, i) => label(ctx, line, x + 92, y + 148 + i * 26, 14, 'rgba(208,218,242,0.92)', { weight: 500 }));
  label(ctx, 'PRESS P OR ESC TO RESUME', C.VIEW_W / 2, y + h - 34, 14, C.COLOR.gold, {
    align: 'center',
    weight: 900,
    spacing: 2,
  });
  ctx.restore();
}

/* ------------------------------------------------------------------ frame */

export function draw(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#060512';
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  drawSky(ctx, game);
  drawTerrain(ctx, game);
  drawParticles(ctx, game);
  if (game.shotMode || game.mode !== C.MODE_TITLE) drawPlayer(ctx, game);
  drawCursor(ctx, game);

  // vignette + flip flash
  const vg = ctx.createRadialGradient(C.VIEW_W / 2, C.VIEW_H / 2, C.VIEW_H * 0.35, C.VIEW_W / 2, C.VIEW_H / 2, C.VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);

  if (game.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(126,249,255,${0.10 * game.flash})`;
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
    ctx.restore();
  }
  if (game.hurtFlash > 0) {
    const hg = ctx.createRadialGradient(C.VIEW_W / 2, C.VIEW_H / 2, C.VIEW_H * 0.25, C.VIEW_W / 2, C.VIEW_H / 2, C.VIEW_H * 0.8);
    hg.addColorStop(0, 'rgba(255,40,80,0)');
    hg.addColorStop(1, `rgba(255,40,80,${0.5 * game.hurtFlash})`);
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, C.VIEW_W, C.VIEW_H);
  }

  if (game.mode === C.MODE_TITLE) drawTitle(ctx, game);
  else if (game.mode === C.MODE_PAUSE) {
    drawHud(ctx, game);
    drawPause(ctx, game);
  } else if (game.mode === C.MODE_WIN) {
    drawEndScreen(ctx, game, true);
  } else if (game.mode === C.MODE_LOSE) {
    drawEndScreen(ctx, game, false);
  } else {
    drawHud(ctx, game);
  }
  ctx.restore();
}
