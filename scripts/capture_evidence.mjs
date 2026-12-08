// Evidence capture: drives the real game in Chromium and saves screenshots.
// Usage: node scripts/capture_evidence.mjs [baseUrl]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:4318';
const outDir = path.resolve('docs/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const errors = [];

async function boot(page, viewport) {
  await page.setViewportSize(viewport);
  await page.goto(base);
  await page.waitForFunction(() => {
    const game = window.__DECODIFY__;
    return Boolean(game?.isBooted && game.scene.isActive('Title'));
  }, null, { timeout: 20000 });
  await page.waitForTimeout(900); // font + music settle
}

async function state(page) {
  return page.evaluate(() => {
    const game = window.__DECODIFY__;
    return {
      scenes: game.scene.getScenes(true).map((s) => s.scene.key),
    };
  });
}

async function startLevel(page, id) {
  await page.evaluate((levelId) => {
    const game = window.__DECODIFY__;
    const select = game.scene.getScene('LevelSelect');
    if (game.scene.isActive('Game')) game.scene.stop('Game');
    game.scene.getScene('Hud') && game.scene.stop('Hud');
    localStorage.setItem('decodify.save.v1', JSON.stringify({ version: 2, unlocked: ['1-1','1-2','1-3','1-4'], best: {}, souvenirs: [] }));
    game.scene.getScene('Title').scene.start('Game', { levelId });
  }, id);
  await page.waitForFunction((levelId) => {
    const game = window.__DECODIFY__;
    return game.scene.isActive('Game') && game.scene.getScene('Game')?.levelDef?.id === levelId;
  }, id, { timeout: 10000 });
  await page.waitForTimeout(700);
}

const run = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));

  // 1. Title
  await boot(page, { width: 1280, height: 720 });
  await page.screenshot({ path: path.join(outDir, 'title.png') });

  // 2. Level select
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__DECODIFY__?.scene.isActive('LevelSelect'));
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(outDir, 'level-select.png') });

  // 3. Stage 1 — village (move right a bit for motion)
  await startLevel(page, '1-1');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(900);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: path.join(outDir, 'stage-1.png') });

  // 4. Stage 2 — bazaar near Cha Mama
  await startLevel(page, '1-2');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1400);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: path.join(outDir, 'stage-2.png') });

  // 5. Stage 3 — river, walk to the dock and wait for the ferry
  await startLevel(page, '1-3');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2200);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, 'stage-3.png') });
  // Signal for the ferry (hold Down) — dock lamp + countdown visible
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'jowar-crossing.png') });
  await page.keyboard.up('ArrowDown');

  // 6. Stage 4 — forest night
  await startLevel(page, '1-4');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1800);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: path.join(outDir, 'stage-4.png') });

  // 7. Cha Challenge
  await page.evaluate(() => {
    const game = window.__DECODIFY__;
    game.scene.getScene('Game').scene.pause();
    game.scene.getScene('Game').scene.launch('MiniGame', { from: 'Game' });
  });
  await page.waitForFunction(() => window.__DECODIFY__?.scene.isActive('MiniGame'));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, 'cha-challenge.png') });
  // Play one round: wait for the marker to pass near center then press
  await page.waitForTimeout(700);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, 'cha-challenge-2.png') });
  await page.keyboard.press('Escape');

  // 8. Homecoming finale — finish 1-4 directly
  await page.evaluate(() => {
    const game = window.__DECODIFY__;
    game.scene.getScene('Game').scene.start('Game', { levelId: '1-4' });
  });
  await page.waitForFunction(() => window.__DECODIFY__?.scene.isActive('Game'));
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const game = window.__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });
  await page.waitForFunction(() => window.__DECODIFY__?.scene.isActive('Result'), null, { timeout: 15000 });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: path.join(outDir, 'final-result.png') });

  // 9. Mobile — portrait + landscape parity
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  mobile.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
  mobile.on('console', (m) => m.type() === 'error' && errors.push(`mobile console: ${m.text()}`));
  await boot(mobile, { width: 390, height: 844 });
  await mobile.screenshot({ path: path.join(outDir, 'mobile-portrait.png') });
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.waitForTimeout(400);
  await mobile.keyboard.press('Enter');
  await mobile.waitForFunction(() => window.__DECODIFY__?.scene.isActive('LevelSelect'));
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: path.join(outDir, 'mobile-select.png') });
  await mobile.evaluate(() => {
    const game = window.__DECODIFY__;
    game.scene.start('Game', { levelId: '1-3' });
  });
  await mobile.waitForFunction(() => window.__DECODIFY__?.scene.isActive('Game'));
  await mobile.waitForTimeout(900);
  await mobile.screenshot({ path: path.join(outDir, 'mobile-game.png') });

  await browser.close();

  console.log('screenshots written to docs/screenshots');
  if (errors.length > 0) {
    console.log('CONSOLE/PAGE ERRORS:');
    for (const e of errors) console.log(' -', e);
    process.exit(1);
  }
  console.log('NO console or page errors.');
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
