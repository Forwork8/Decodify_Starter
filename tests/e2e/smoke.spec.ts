import { expect, test, type Page } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * They prove the built game boots, reaches a level, survives input, completes
 * a level, unlocks the next one, and starts it — all without a runtime error.
 *
 *   npx playwright install chromium
 *   npm run test:e2e
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function activeScenes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    return (game?.scene.getScenes(true) ?? []).map((scene: any) => scene.scene.key as string);
  });
}

async function bootToTitle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => {
    const game = (window as { __DECODIFY__?: { isBooted?: boolean } }).__DECODIFY__;
    return Boolean(game?.isBooted);
  });
  await page.waitForTimeout(700);
  await expect.poll(() => activeScenes(page)).toContain('Title');
}

async function bootToLevel(page: Page): Promise<void> {
  await bootToTitle(page);

  await page.keyboard.press('Enter');
  await page.waitForTimeout(400);
  expect(await activeScenes(page)).toContain('LevelSelect');

  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);

  const scenes = await activeScenes(page);
  expect(scenes).toContain('Game');
  expect(scenes).toContain('Hud');
}

test('boots, starts 1-1, and survives movement input', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.press('Space');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');

  expect(errors, errors.join('\n')).toEqual([]);
});

test('each goal unlocks the next stage and Enter advances through the full journey', async ({ page }) => {
  const errors = collectErrors(page);
  await bootToLevel(page);

  // Move the player onto the goal instead of playing the whole level. This
  // tests the completion -> save -> next-level path without a long input
  // sequence that would be brittle.
  await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Game');
    scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
  });

  await page.waitForFunction(
    () => (window as { __DECODIFY__?: any }).__DECODIFY__.scene.isActive('Result'),
    null,
    { timeout: 8000 },
  );

  const result = await page.evaluate(() => {
    const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
    const scene = game.scene.getScene('Result');
    const save = JSON.parse(localStorage.getItem('decodify.save.v1') ?? 'null');
    return {
      outcome: scene?.result?.outcome ?? null,
      unlocked: save?.unlocked ?? [],
      best: save?.best ?? {},
    };
  });

  expect(result.outcome).toBe('complete');
  expect(result.unlocked).toContain('1-2');
  expect(result.best['1-1']).toBeTruthy();

  await page.keyboard.press('Enter');
  await page.waitForFunction(
    () => {
      const game = (window as { __DECODIFY__?: any }).__DECODIFY__;
      const scene = game.scene.getScene('Game');
      return game.scene.isActive('Game') && scene?.levelDef?.id === '1-2';
    },
    null,
    { timeout: 8000 },
  );

  expect(await activeScenes(page)).toContain('Hud');
  for (const nextId of ['1-3', '1-4']) {
    await page.evaluate(() => {
      const scene = (window as any).__DECODIFY__.scene.getScene('Game');
      scene.player.body.reset(scene.level.goal.x, scene.level.goal.y - 30);
    });
    await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Result'));
    await page.keyboard.press('Enter');
    await page.waitForFunction(id => {
      const manager = (window as any).__DECODIFY__.scene;
      return manager.isActive('Game') && manager.getScene('Game').levelDef.id === id;
    }, nextId);
    await expect.poll(() => activeScenes(page)).toContain('Hud');
  }
  expect(errors, errors.join('\n')).toEqual([]);
});

test('a fatal enemy hit prevents same-frame completion and unlocks', async ({ page }) => {
  await bootToLevel(page);
  await page.evaluate(() => {
    const scene = (window as any).__DECODIFY__.scene.getScene('Game');
    const enemy = scene.groups.enemies.getChildren()[0];
    // Use the real damage path, with deterministic time and overlap order.
    scene.player.body.setVelocityY(0);
    for (let i = 0; i < 3; i++) {
      scene.player.invulnUntil = 0;
      scene.handleEnemy(enemy);
    }
    scene.completeLevel();
  });
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Result'));
  const result = await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('Result').result);
  expect(result).toMatchObject({ outcome: 'gameover', lives: 0 });
  expect(await page.evaluate(() => localStorage.getItem('decodify.save.v1'))).toBeNull();
});
