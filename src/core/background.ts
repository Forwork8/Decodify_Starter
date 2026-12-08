import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { LAYERS } from '@/core/assets';
import type { Theme } from '@/types';

/**
 * Layered parallax backdrops painted from the generated pixel-art sheets
 * (scripts/generate_assets.py). Three layers per stage — far sky/horizon,
 * mid scenery, near props — at scroll factors 0.12 / 0.30 / 0.55.
 *
 * Bengali signage is drawn at runtime with real typography (the browser
 * shapes conjuncts and vowel signs correctly) instead of baking text into
 * bitmaps where it would be malformed.
 */

function addLayer(
  scene: Phaser.Scene,
  key: string,
  factor: number,
  depth: number,
  widthPx: number,
): void {
  if (!scene.textures.exists(key)) return;
  const width = Math.ceil(GAME.WIDTH + widthPx * factor);
  scene.add
    .tileSprite(width / 2, GAME.HEIGHT / 2, width, GAME.HEIGHT, key)
    .setScrollFactor(factor)
    .setDepth(depth);
}

interface SignSpec {
  x: number;
  y: number;
  text: string;
  hue: number;
}

function addSign(scene: Phaser.Scene, spec: SignSpec, factor: number): void {
  const g = scene.add.graphics().setScrollFactor(factor).setDepth(DEPTH.hills + 3);
  // post
  g.fillStyle(0x533a2d, 1);
  g.fillRect(spec.x - 3, spec.y + 12, 6, 40);
  g.fillStyle(0x463834, 1);
  g.fillRect(spec.x + 1, spec.y + 12, 2, 40);
  // board
  g.fillStyle(spec.hue, 1);
  g.fillRoundedRect(spec.x - 52, spec.y - 14, 104, 28, 4);
  g.lineStyle(2, 0x241a12, 0.8);
  g.strokeRoundedRect(spec.x - 52, spec.y - 14, 104, 28, 4);
  g.fillStyle(0xe8b982, 1);
  g.fillRect(spec.x - 46, spec.y - 9, 6, 4);
  g.fillRect(spec.x + 40, spec.y - 9, 6, 4);

  scene.add
    .text(spec.x, spec.y, spec.text, {
      fontFamily: GAME.FONT,
      fontSize: '15px',
      color: '#102a38',
      fontStyle: 'bold',
    })
    .setOrigin(0.5)
    .setScrollFactor(factor)
    .setDepth(DEPTH.hills + 4);
}

function addFireflies(scene: Phaser.Scene, widthPx: number): void {
  if (!scene.textures.exists('particle')) return;
  for (let x = 260; x < widthPx; x += 420) {
    const emitter = scene.add.particles(x, 380, 'particle', {
      speed: { min: 4, max: 14 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 1600, max: 3000 },
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: 0xf8e9cc,
      frequency: 420,
      maxAliveParticles: 7,
      blendMode: Phaser.BlendModes.ADD,
    });
    emitter.setDepth(DEPTH.hills + 2);
    // Bounded (maxAliveParticles) and cleaned up with the scene on shutdown.
  }
}

export function createBackground(
  scene: Phaser.Scene,
  theme: Theme,
  widthPx: number,
  location?: string,
): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  const set = LAYERS[location ?? ''] ?? LAYERS['1-1'];
  addLayer(scene, set.far, 0.12, DEPTH.background + 10, widthPx);
  addLayer(scene, set.mid, 0.3, DEPTH.hills, widthPx);
  addLayer(scene, set.near, 0.55, DEPTH.hills + 2, widthPx);

  if (location === '1-2') {
    // Khulna bazaar shopfronts: real Bengali signage, decorative only.
    const signs: Array<[number, string, number]> = [
      [420, 'চায়ের দোকান', 0xe8b982],
      [940, 'খুলনা বাজার', 0xd36b5a],
      [1460, 'মিষ্টির দোকান', 0xf8e9cc],
      [1980, 'ভাই ভাই স্টোর', 0xe8b982],
    ];
    for (const [x, text, hue] of signs) {
      addSign(scene, { x, y: 372, text, hue }, 0.55);
    }
  }

  if (location === '1-3' || location === '1-4') {
    // The Rupsha ghat boards sit above the dock.
    const boards: Array<[number, string, number]> =
      location === '1-3'
        ? [
            [250, 'রূপসা ঘাট', 0xe8b982],
            [560, 'শেষ ফেরি', 0xd36b5a],
          ]
        : [
            [300, 'সুন্দরবনের পথ', 0x73964d],
          ];
    for (const [x, text, hue] of boards) {
      addSign(scene, { x, y: 372, text, hue }, 0.55);
    }
  }

  if (location === '1-4') {
    addFireflies(scene, widthPx);
  }
}
