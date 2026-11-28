// Scripted playtest (development only): drives the real page with keyboard and mouse,
// reads back game state and reports any page error. No screenshot is inspected.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(new URL('..', import.meta.url)), 'game');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

const server = createServer((req, res) => {
  let pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(root, `.${decodeURIComponent(pathname)}`);
  if (!file.startsWith(root + sep)) return res.writeHead(403).end();
  readFile(file)
    .then((buf) => res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' }).end(buf))
    .catch(() => res.writeHead(404).end());
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});

await page.goto(`http://127.0.0.1:${port}/?seed=7`);
await page.waitForTimeout(400);
const state = () => page.evaluate(() => {
  const g = window.flipstead;
  const [sx, sy] = [
    640 + (g.player.x * 32 - g.cam.x) * g.cam.zoom,
    360 + (g.player.y * 32 - g.cam.y) * g.cam.zoom,
  ];
  return {
    mode: g.mode,
    x: g.player.x,
    y: g.player.y,
    gdir: g.player.gdir,
    mined: g.blocksMined,
    placed: g.blocksPlaced,
    inv: g.inv,
    lives: g.lives,
    shards: g.shards,
    playerScreen: [sx, sy],
    mouse: { ...g.mouse },
    mouseTile: { ...g.mouseTile },
    tileAtMouse: g.world.get(g.mouseTile.x, g.mouseTile.y),
    elementAtMouse: document.elementFromPoint(g.mouse.x, g.mouse.y)?.id ?? 'none',
  };
});

const before = await state();
await page.keyboard.press('Enter');
await page.waitForTimeout(350);
const started = await state();

await page.keyboard.down('KeyD');
await page.waitForTimeout(500);
await page.keyboard.up('KeyD');
await page.waitForTimeout(100);
const walked = await state();

await page.keyboard.press('KeyF');
await page.waitForTimeout(250);
const flipped = await state();
await page.waitForTimeout(450);
await page.keyboard.press('KeyF');
await page.waitForTimeout(250);
const flippedBack = await state();

const live = await state();
const mineX = Math.round(live.playerScreen[0] - 64);
const mineY = Math.round(live.playerScreen[1] + 50);
await page.mouse.move(mineX, mineY);
await page.waitForTimeout(100);
console.log('pre-mine', JSON.stringify(await state()));
await page.mouse.down();
await page.waitForTimeout(500);
console.log('while-mining', JSON.stringify(await page.evaluate(() => ({ mining: window.flipstead.mouse, tile: window.flipstead.mouseTile }))));
await page.mouse.up();
const mined = await state();

await page.mouse.click(mineX, mineY - 64, { button: 'right' });
await page.waitForTimeout(150);
const placed = await state();

const checks = [
  ['title -> play on Enter', before.mode === 'title' && started.mode === 'play'],
  ['walking moves player', walked.x > started.x + 0.4],
  ['F flips gravity up', flipped.gdir === -1],
  ['F flips gravity back', flippedBack.gdir === 1],
  ['mining breaks blocks', mined.mined > started.mined],
  ['placing uses inventory', placed.placed > mined.placed],
  ['no page errors', errors.length === 0],
];

let failed = 0;
for (const [name, ok] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) failed += 1;
}
if (errors.length) console.log('errors:', errors.slice(0, 5));
console.log('sample state:', JSON.stringify({ started, flipped, mined: { mined: mined.mined, inv: mined.inv }, placed: { placed: placed.placed, inv: placed.inv } }));
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
