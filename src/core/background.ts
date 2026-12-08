import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Cheap parallax backdrop: three layers of shapes at different scroll factors.
 * No textures, no assets. Swap in tile sprites if you want a richer look.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number, location?: string): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  // Sun / moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(0xffffff, 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 80);
  sun.fillStyle(0xffffff, 0.3);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  // Mangrove silhouettes and roots along the fictional riverbank.
  const trees = scene.add.graphics().setScrollFactor(0.35).setDepth(DEPTH.hills + 2);
  trees.fillStyle(0x173e3b, 0.55);
  for (let x = 100; location !== '1-2' && x < widthPx * 0.35 + GAME.WIDTH; x += 230) {
    trees.fillRect(x, GAME.HEIGHT - 145, 12, 110);
    trees.fillEllipse(x + 6, GAME.HEIGHT - 150, 100, 65);
    trees.fillEllipse(x - 28, GAME.HEIGHT - 135, 60, 44);
    trees.lineStyle(4, 0x173e3b, 0.55);
    trees.lineBetween(x + 5, GAME.HEIGHT - 50, x - 18, GAME.HEIGHT - 22);
    trees.lineBetween(x + 5, GAME.HEIGHT - 50, x + 30, GAME.HEIGHT - 22);
  }

  // A quiet river band and short reflections sit behind the collision layer.
  const river = scene.add.graphics().setScrollFactor(0.2).setDepth(DEPTH.hills + 3);
  river.fillStyle(0x244e55, 0.55);
  river.fillRect(0, GAME.HEIGHT - 68, widthPx * 0.2 + GAME.WIDTH, 68);
  river.lineStyle(2, 0xe8b982, 0.3);
  for (let x = 40; x < widthPx * 0.2 + GAME.WIDTH; x += 110) {
    river.lineBetween(x, GAME.HEIGHT - 43, x + 42, GAME.HEIGHT - 43);
    river.lineBetween(x + 30, GAME.HEIGHT - 24, x + 64, GAME.HEIGHT - 24);
  }

  // A small tea stall behind the bazaar: decorative, never a collision body.
  if (location === '1-2') {
    const stall = scene.add.graphics().setDepth(DEPTH.hills + 4);
    stall.fillStyle(0x533a2d, 1); stall.fillRect(150, 341, 110, 105);
    stall.fillStyle(0xd36b5a, 1); stall.fillTriangle(140, 344, 205, 306, 270, 344);
    stall.fillStyle(0xf8e9cc, 1); stall.fillRect(166, 356, 77, 37);
    stall.fillStyle(0x533a2d, 1); stall.fillRect(175, 365, 60, 19);
    stall.fillStyle(0xe8b982, 1); stall.fillRect(182, 371, 10, 7); stall.fillRect(204, 371, 10, 7);
    scene.add.text(205, 347, 'CHA', { fontFamily: GAME.MONO, fontSize: '10px', color: '#102a38', backgroundColor: '#e8b982', padding: { x: 4, y: 1 } }).setOrigin(0.5).setDepth(DEPTH.hills + 5);
  }

  const structures = scene.add.graphics().setScrollFactor(0.58).setDepth(DEPTH.hills + 4);
  if (location === '1-1' || location === '1-2') {
    const market = location === '1-2';
    for (let x = 236; x < widthPx * 0.58 + GAME.WIDTH; x += market ? 173 : 326) {
      const y = market ? 390 : 409;
      structures.fillStyle(market ? 0x644743 : 0x365650, 0.85);
      structures.fillRect(x, y, 104, 54);
      if (market) {
        for (let stripe = 0; stripe < 6; stripe++) {
          structures.fillStyle(stripe % 2 ? 0xe8b982 : 0x965747);
          structures.fillRect(x - 8 + 20 * stripe, y - 16, 20, 17);
        }
        structures.fillStyle(0x2d3837);
        structures.fillRect(x + 12, y + 13, 80, 23);
      } else {
        structures.fillStyle(0x78958a);
        structures.fillTriangle(x - 10, y + 1, x + 48, y - 37, x + 114, y + 1);
        structures.fillStyle(0xefd2a3);
        structures.fillRect(x + 18, y + 15, 13, 11);
        structures.fillRect(x + 73, y + 15, 13, 11);
      }
    }
  }
  if (location === '1-3' || location === '1-4') {
    const dock = scene.add.graphics().setDepth(DEPTH.hills + 4);
    const banks = location === '1-3' ? [448, 768] : [384, 640, 1120, 1408];
    for (const x of banks) {
      dock.fillStyle(0x463834);
      dock.fillRect(x - 6, 470, 12, 70);
      dock.fillStyle(0xe8b982, 0.35);
      dock.fillCircle(x, 405, 16);
      dock.fillStyle(0xe8b982);
      dock.fillRect(x - 5, 400, 10, 12);
      dock.fillStyle(0x584538);
      dock.fillRect(x - 2, 412, 4, 61);
    }
  }

  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.75);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}
