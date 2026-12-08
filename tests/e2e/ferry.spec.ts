import { expect, test } from '@playwright/test';

test('the Jowar ferry carries a player and returns to the dock', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  await page.keyboard.press('u');
  await page.waitForTimeout(500);
  await page.keyboard.press('Digit3');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.getScene('Game')?.levelDef?.id === '1-3');
  await page.waitForTimeout(500);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x > 365);
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const f = s.groups.platforms.getChildren()[0];
    return f.x === 464 && f.boardingRemaining > 1200 && Math.abs(s.player.body.velocity.x) < 5;
  }, null, { timeout: 20000 });
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').player.x > 450);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Space');
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    const f = s.groups.platforms.getChildren()[0];
    return s.player.body.blocked.down && Math.abs(s.player.body.bottom - f.body.top) < 4;
  });
  const start = await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    return { player: s.player.x, ferry: s.groups.platforms.getChildren()[0].x, grounded: s.player.body.blocked.down };
  });
  expect(start.grounded).toBe(true);
  expect(Math.abs(start.player - start.ferry)).toBeLessThan(45);
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.platforms.getChildren()[0].x === 784);
  const end = await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('Game');
    return { player: s.player.x, ferry: s.groups.platforms.getChildren()[0].x, grounded: s.player.body.blocked.down };
  });
  expect(end.ferry - start.ferry).toBeGreaterThan(200);
  expect(end.player - start.player).toBeGreaterThan(200);
  expect(end.grounded).toBe(true);
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.platforms.getChildren()[0].x < 770);
  const returning = await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Game').groups.platforms.getChildren()[0].x);
  expect(returning).toBeLessThan(784);
  expect(errors).toEqual([]);
});
