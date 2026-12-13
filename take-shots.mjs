// Maker's screenshot run: renders the game's own deterministic shot scenes
// in headless Chromium and saves them as the entry's screenshots.
import { chromium } from '../scratch-shot/node_modules/playwright-core/index.mjs';
import { fileURLToPath } from 'node:url';

const shots = [
  ['1-cover.jpg', 'cover'],
  ['2-nova.jpg', 'nova'],
  ['3-boss.jpg', 'boss'],
  ['4-blessing.jpg', 'blessing'],
];
const here = fileURLToPath(new URL('.', import.meta.url));
const browser = await chromium.launch({
  executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/hatch/bin/hatch-chromium-sandbox',
  args: ['--no-sandbox', '--allow-file-access-from-files'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
page.on('pageerror', (err) => console.error('PAGE ERROR', err.message));
page.on('console', (msg) => { if (msg.type() === 'error') console.error('CONSOLE', msg.text()); });
for (const [file, shot] of shots) {
  await page.goto(`file://${here}game/index.html?shot=${shot}&seed=7&freeze=1`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `screenshots/${file}`, type: 'jpeg', quality: 88 });
  console.log('shot', file);
}
// Also verify normal play: first screen, a move, an attack forecast.
await page.goto(`file://${here}game/index.html?seed=7`);
await page.waitForTimeout(400);
const checks = await page.evaluate(() => ({
  tiles: document.querySelectorAll('.tile').length,
  moveTiles: document.querySelectorAll('.can-move').length,
  rangeTiles: document.querySelectorAll('.in-range').length,
  chips: document.querySelectorAll('#turn-order .chip').length,
  objective: document.getElementById('objective').textContent,
}));
console.log('play check', JSON.stringify(checks));
await browser.close();
