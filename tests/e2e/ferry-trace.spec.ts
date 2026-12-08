import { test } from '@playwright/test';

test('trace ferry boarding', async ({ page }) => {
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(500);
  await page.keyboard.press('Digit3');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.getScene('Game')?.levelDef?.id === '1-3');
  await page.waitForTimeout(500);
  // background tracer
  await page.evaluate(() => {
    (window as any).__TRACE = [];
    const g = (window as any).__DECODIFY__;
    const s = g.scene.getScene('Game') as any;
    let n = 0;
    const timer = setInterval(() => {
      const f = s.groups.platforms.getChildren()[0];
      if (!f) return;
      (window as any).__TRACE.push({
        t: n++ * 200,
        px: Math.round(s.player.x), py: Math.round(s.player.y),
        g: s.player.body.blocked.down, rem: Math.round(f.boardingRemaining),
        fx: Math.round(f.x), phase: s.phase,
      });
      if ((window as any).__TRACE.length > 400) clearInterval(timer);
    }, 200);
  });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x > 365);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const f = s.groups.platforms.getChildren()[0];
    return f.x === 464 && f.boardingRemaining > 1200 && Math.abs(s.player.body.velocity.x) < 5;
  }, null, { timeout: 20000 });
  console.log('DOCKED');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const f = s.groups.platforms.getChildren()[0];
    const p = s.player;
    return (
      f.x === 464 && f.boardingRemaining > 600 && p.body.blocked.down &&
      Math.abs(p.body.bottom - f.body.top) < 4 && p.x > f.x - 40 && p.x < f.x + 16
    );
  }, null, { timeout: 15000 });
  console.log('RIDE RESOLVED');
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    return s.player.body.blocked.down && Math.abs(s.player.body.velocity.x) < 5;
  }, null, { timeout: 5000 });
  console.log('SETTLED');
  const start = await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    return { player: Math.round(s.player.x), ferry: Math.round(s.groups.platforms.getChildren()[0].x) };
  });
  console.log('START:', JSON.stringify(start));
  const trace = await page.evaluate(() => (window as any).__TRACE.slice(-60));
  for (const row of trace) console.log(JSON.stringify(row));
});
