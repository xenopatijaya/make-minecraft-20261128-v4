// Screenshot capture and scripted verification (development only, not shipped in game/).
// Serves game/, opens each staged scene in headless Chromium, saves a real render, then
// checks dimensions, file size and pixel variance without a human looking at the images.
//
//   NODE_PATH=<playwright node_modules> node scripts/capture.mjs

import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(here, 'game');
const outDir = resolve(here, 'screenshots');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(root, `.${pathname}`);
  if (!file.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  readFile(file)
    .then((buf) => {
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
      res.end(buf);
    })
    .catch(() => res.writeHead(404).end());
});

await mkdir(outDir, { recursive: true });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;

const scenes = [
  ['1-cover.jpg', 'cover'],
  ['2-mining.jpg', 'mining'],
  ['3-flipped.jpg', 'flipped'],
  ['4-goal.jpg', 'goal'],
];

const browser = await chromium.launch({
  args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb', '--hide-scrollbars'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });

for (const [file, scene] of scenes) {
  await page.goto(`http://127.0.0.1:${port}/?shot=${scene}&seed=7`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
  await page.waitForTimeout(120);
  const buf = await page.screenshot({ type: 'jpeg', quality: 82 });
  await writeFile(join(outDir, file), buf);
  console.log(`saved screenshots/${file} (${buf.length} bytes)`);
}

await page.goto('about:blank');
const checkPage = await browser.newPage();
let failures = 0;
for (const [file] of scenes) {
  const buf = await readFile(join(outDir, file));
  const info = await checkPage.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 32) {
      const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
      sum += v;
      sum2 += v * v;
      n += 1;
    }
    const mean = sum / n;
    const sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    return { w: img.width, h: img.height, mean, sd };
  }, buf.toString('base64'));
  const sizeOk = buf.length <= 262144;
  const dimOk = info.w === 1280 && info.h === 720;
  const varOk = info.sd > 12;
  if (!sizeOk || !dimOk || !varOk) failures += 1;
  console.log(
    `${file}: ${info.w}x${info.h} ${buf.length}B mean=${info.mean.toFixed(1)} sd=${info.sd.toFixed(1)} ` +
      `${dimOk ? 'dims-ok' : 'DIMS-BAD'} ${sizeOk ? 'size-ok' : 'SIZE-BAD'} ${varOk ? 'variance-ok' : 'VARIANCE-BAD'}`,
  );
}

const files = await stat(join(outDir, scenes[0][0]));
console.log(`cover=${files.size}B`);
await browser.close();
server.close();
if (failures > 0) {
  console.error(`FAILED: ${failures} screenshot check(s)`);
  process.exit(1);
}
console.log('all screenshot checks passed');
