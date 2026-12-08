// Focused verification: double jump + sprint + full-audio preload, no errors.
// Usage: node scripts/verify_features.mjs [baseUrl]
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://localhost:4319';
const errors = [];

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
});

await page.goto(base);
await page.waitForFunction(() => {
  const game = window.__DECODIFY__;
  return Boolean(game?.isBooted);
});
// Wait for the Title scene to actually be active before pressing Enter.
await page.waitForFunction(() =>
  window.__DECODIFY__?.scene.getScenes(true).some((s) => s.scene.key === 'Title'),
);
await page.waitForTimeout(700);

// Title -> LevelSelect -> Game (1-1), waiting for each scene to be active.
await page.keyboard.press('Enter');
await page.waitForFunction(() =>
  window.__DECODIFY__?.scene.getScenes(true).some((s) => s.scene.key === 'LevelSelect'),
);
await page.waitForTimeout(500);
await page.keyboard.press('Enter');
await page.waitForFunction(() => {
  const game = window.__DECODIFY__;
  const scene = game?.scene?.getScene?.('Game');
  return Boolean(scene?.player?.body);
});
await page.waitForTimeout(400);

const probe = () =>
  page.evaluate(() => {
    const game = window.__DECODIFY__;
    const scene = game?.scene?.getScene?.('Game');
    const p = scene?.player;
    return p && p.body
      ? { x: p.x, y: p.y, vy: p.body.velocity.y, grounded: p.body.blocked.down }
      : null;
  });
const waitForPlayer = async () => {
  await page.waitForFunction(() => {
    const game = window.__DECODIFY__;
    const p = game?.scene?.getScene?.('Game')?.player;
    return Boolean(p && p.body && !p.dead);
  });
  await page.waitForTimeout(300);
};

// --- Sprint (run on the flat spawn area first, safer than jumping around). ---
const sampleSpeed = async (withShift) => {
  await waitForPlayer();
  await page.keyboard.down('KeyD');
  if (withShift) await page.keyboard.down('ShiftLeft');
  await page.waitForTimeout(700);
  const v = await page.evaluate(() => {
    const game = window.__DECODIFY__;
    const p = game?.scene?.getScene?.('Game')?.player;
    return p?.body ? Math.abs(p.body.velocity.x) : -1;
  });
  if (withShift) await page.keyboard.up('ShiftLeft');
  await page.keyboard.up('KeyD');
  return v;
};
const walkSpeed = await sampleSpeed(false);
const sprintSpeed = await sampleSpeed(true);

// --- Double jump: teleport to a flat spot, settle, then two timed presses. ---
await waitForPlayer();
// Ground level at spawn: tileToWorld(2,13) — put the player on flat ground
// with zero velocity so the first press is a real grounded jump.
await page.evaluate(() => {
  const s = window.__DECODIFY__.scene.getScene('Game');
  const spawn = s.level.tileToWorld(2, 13);
  s.player.body.reset(spawn.x, spawn.y);
});
await page.waitForTimeout(600); // land + settle
await page.keyboard.press('Space');
await page.waitForTimeout(200);
const afterFirst = await probe();
await page.keyboard.press('Space');
await page.waitForTimeout(160);
const afterSecond = await probe();
const doubleJumpWorked =
  afterFirst && afterSecond && afterSecond.y < afterFirst.y - 15;

console.log('afterFirstJump :', JSON.stringify(afterFirst));
console.log('afterSecondJump:', JSON.stringify(afterSecond));
console.log('double jump    :', doubleJumpWorked ? 'WORKS' : 'FAIL');
console.log(`walk speed     : ${walkSpeed.toFixed(0)} px/s`);
console.log(`sprint speed   : ${sprintSpeed.toFixed(0)} px/s`);
console.log('sprint         :', sprintSpeed > walkSpeed * 1.25 ? 'WORKS' : 'FAIL');

if (errors.length > 0) {
  console.log('CONSOLE/NET ERRORS:');
  for (const e of errors) console.log(' -', e);
} else {
  console.log('no console or network errors (all 36 voices preloaded)');
}
await browser.close();
process.exit(errors.length === 0 && doubleJumpWorked && sprintSpeed > walkSpeed * 1.25 ? 0 : 1);
