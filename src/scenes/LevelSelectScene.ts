import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { createBackground } from '@/core/background';
import { ART, CARDS } from '@/core/assets';
import { sfx } from '@/core/audio';
import { WORLDS, type World } from '@/levels/worlds';
import { t } from '@/systems/Locale';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import type { LevelDef } from '@/types';

interface Card {
  level?: LevelDef;
  mini?: boolean;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

/**
 * Level select as a journey map: illustrated location cards joined by a
 * dotted route, each showing its objective, unlock state, best run and
 * collected mishti. The optional Cha Challenge lives on its own card so
 * campaign progression never depends on it.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    createBackground(this, { sky: 0x102a38, hillFar: 0, hillNear: 0, cloud: 0, accent: 0 }, GAME.WIDTH);

    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x0d1a26, 0.42).setOrigin(0);

    const cx = GAME.WIDTH / 2;
    this.add
      .text(cx, 40, t('select.title'), {
        fontFamily: GAME.FONT,
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#f8e9cc',
        stroke: '#102a38',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 74, t('select.subtitle'), {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#e6f0ff',
      })
      .setOrigin(0.5);

    const world = WORLDS[0];
    if (world) this.buildJourney(world);

    this.add
      .text(cx, GAME.HEIGHT - 24, t('select.hint'), {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#dbe7ff',
      })
      .setOrigin(0.5);

    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-U', () => {
      save.unlockAll(WORLDS.flatMap((w) => w.levels.map((l) => l.id)));
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  /** The campaign row + the optional tea card, joined by a dotted route. */
  private buildJourney(world: World): void {
    const route = this.add.graphics();
    route.fillStyle(0xe8b982, 0.45);
    const routeY = 118;
    for (let x = 60; x < GAME.WIDTH - 40; x += 18) {
      route.fillCircle(x, routeY, 3);
    }

    world.levels.forEach((level, localIndex) => {
      this.createCampaignCard(world, level, localIndex);
    });

    // Optional Cha Challenge card — separate row, never blocks the campaign.
    this.add
      .text(GAME.WIDTH / 2, 356, t('select.optional'), {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#ffe9a8',
      })
      .setOrigin(0.5);

    const x = this.cardX(world.levels.length, 1.5);
    const width = 210;
    const height = 150;
    const frame = this.add
      .rectangle(0, 0, width, height, 0x16202e, 0.92)
      .setStrokeStyle(2, 0xffffff, 0.2);

    const art = this.add.image(0, -34, CARDS.tea).setDisplaySize(190, 96);
    const name = this.add
      .text(0, 36, t('mg.title'), {
        fontFamily: GAME.FONT,
        fontSize: '19px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    const stamp = save.hasSouvenir('cha-master');
    const reward = this.add
      .text(0, 62, stamp ? '★ ' + t('mg.reward') : t('mg.subtitle'), {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: stamp ? '#ffd166' : '#b9c9dd',
        align: 'center',
        wordWrap: { width: width - 24 },
      })
      .setOrigin(0.5);

    const container = this.add.container(x, 432, [frame, art, name, reward]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });
    const index = this.cards.length;
    container.on('pointerover', () => this.select(index));
    container.on('pointerdown', () => {
      this.select(index);
      this.startSelected();
    });
    this.cards.push({ mini: true, container, frame, locked: false });
  }

  private cardX(count: number, index: number): number {
    const width = 216;
    const gap = 14;
    const total = count * width + (count - 1) * gap;
    return GAME.WIDTH / 2 - total / 2 + width / 2 + index * (width + gap);
  }

  private createCampaignCard(world: World, level: LevelDef, localIndex: number): void {
    const unlocked = save.isUnlocked(level.id);
    const width = 216;
    const height = 212;
    const x = this.cardX(world.levels.length, localIndex);
    const y = 214;
    const children: Phaser.GameObjects.GameObject[] = [];

    const frame = this.add
      .rectangle(0, 0, width, height, 0x16202e, 0.92)
      .setStrokeStyle(2, 0xffffff, 0.2);
    children.push(frame);

    const art = this.add.image(0, -height / 2 + 54, CARDS[level.id] ?? CARDS['1-1']).setDisplaySize(width - 16, 100);
    children.push(art);

    if (!unlocked) {
      children.push(this.add.rectangle(0, -height / 2 + 54, width - 16, 100, 0x0b1220, 0.66));
      const lock = this.add.graphics();
      lock.fillStyle(0xe8b982, 1);
      lock.fillRoundedRect(-9, -6, 18, 14, 3);
      lock.lineStyle(3, 0xe8b982, 1);
      lock.strokeCircle(0, -10, 5);
      lock.setPosition(0, -height / 2 + 50);
      children.push(lock);
      children.push(
        this.add
          .text(0, -height / 2 + 82, t('select.locked'), {
            fontFamily: GAME.MONO,
            fontSize: '11px',
            color: '#c98a8a',
          })
          .setOrigin(0.5),
      );
    }

    children.push(
      this.add
        .text(-width / 2 + 10, -height / 2 + 6, level.id, {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#9fb4cc',
        })
        .setOrigin(0, 0),
    );

    children.push(
      this.add
        .text(0, -16, t(`level.${level.id}.name`), {
          fontFamily: GAME.FONT,
          fontSize: '19px',
          fontStyle: 'bold',
          color: unlocked ? '#ffffff' : '#7d8ea6',
        })
        .setOrigin(0.5),
    );

    children.push(
      this.add
        .text(0, 8, t(`level.${level.id}.objective`), {
          fontFamily: GAME.FONT,
          fontSize: '12px',
          color: '#c9d6e8',
        })
        .setOrigin(0.5),
    );

    const best = save.bestFor(level.id);
    children.push(
      this.add
        .text(
          0,
          34,
          best ? `${t('select.best')} · ${best.coins} ◉ · ${best.score} pts` : t('select.unplayed'),
          {
            fontFamily: GAME.MONO,
            fontSize: '12px',
            color: '#b9c9dd',
          },
        )
        .setOrigin(0.5),
    );

    // Mishti souvenir slots for this stage.
    for (let slot = 0; slot < 2; slot += 1) {
      const earned = save.hasSouvenir(`${level.id}-${String.fromCharCode(97 + slot)}`);
      children.push(
        this.add.image(-16 + slot * 32, 60, ART.mishti).setDisplaySize(22, 22).setAlpha(earned ? 1 : 0.18),
      );
    }
    children.push(
      this.add
        .text(52, 60, `× ${save.souvenirs.filter((id) => id.startsWith(level.id)).length}/2`, {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#ffd166',
        })
        .setOrigin(0, 0.5),
    );

    if (unlocked) {
      children.push(
        this.add
          .text(0, height / 2 - 18, t('select.play'), {
            fontFamily: GAME.FONT,
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#7ef2d0',
            backgroundColor: '#16202ecc',
            padding: { x: 16, y: 4 },
          })
          .setOrigin(0.5),
      );
    }

    const container = this.add.container(x, y, children);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x1f2d40 : 0x16202e, 0.94);
    });
  }

  private move(delta: number): void {
    sfx('sfx-ui-click');
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.mini) {
      sfx('sfx-ui-click');
      this.scene.start(SCENES.MINIGAME, { from: SCENES.LEVEL_SELECT });
      return;
    }

    if (!card.level) return;
    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    sfx('sfx-ui-click');
    gameState.startRun(card.level.id);
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
