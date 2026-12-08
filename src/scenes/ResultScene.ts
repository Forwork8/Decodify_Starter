import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TEX } from '@/core/textures';
import { ART } from '@/core/assets';
import { bus } from '@/core/EventBus';
import { playMusic, sfx, voice } from '@/core/audio';
import { getLevel, nextLevel } from '@/levels/worlds';
import { t } from '@/systems/Locale';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-level / game-over screen, with the homecoming finale. */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const complete = data.outcome === 'complete';
    const level = getLevel(data.levelId);
    const next = nextLevel(data.levelId);
    const best = save.bestFor(data.levelId);
    const finale = complete && !next;

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? (finale ? 0x0c2418 : 0x10251c) : 0x26141a, 0.94)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    if (finale) {
      playMusic('music-home');
      sfx('sfx-homecoming');
      voice('voice-home');
      this.paintHomecoming();
    } else {
      playMusic(complete ? 'music-village' : 'music-river');
      if (!complete) sfx('sfx-gameover');
    }

    if (finale) {
      this.add.text(GAME.WIDTH / 2, 62, 'SHESH FERI  •  শেষ ফেরি', {
        fontFamily: GAME.MONO, fontSize: '13px', color: '#e8b982',
      }).setOrigin(0.5).setDepth(DEPTH.overlay);
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        112,
        finale
          ? t('result.journey')
          : complete
            ? t('result.complete')
            : t('result.gameover'),
        {
          fontFamily: GAME.FONT,
          fontSize: finale ? '50px' : '54px',
          fontStyle: 'bold',
          color: complete ? '#b7f0c8' : '#ffb4b4',
          stroke: '#0b1220',
          strokeThickness: 8,
        },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(
        GAME.WIDTH / 2,
        164,
        finale
          ? t('result.home-sub')
          : complete
            ? (level ? t(`level.${data.levelId}.name`) : data.levelId)
            : (level ? t(`level.${data.levelId}.name`) : data.levelId),
        {
          fontFamily: GAME.FONT,
          fontSize: '20px',
          color: '#eaf3ff',
          wordWrap: { width: 700 },
          align: 'center',
        },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const lines = complete
      ? [
          `${t('result.coins')}     ${data.coins}`,
          `${t('result.score')}     ${data.score}`,
          `${t('result.lives')}   ${data.lives}`,
        ]
      : [`${t('result.coins')}     ${data.coins}`, `${t('result.score')}     ${data.score}`];

    this.add
      .text(GAME.WIDTH / 2, 216, lines.join('\n'), {
        fontFamily: GAME.MONO,
        fontSize: '17px',
        color: '#dbe7ff',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.overlay);

    if (complete && best) {
      this.add
        .text(
          GAME.WIDTH / 2,
          320,
          `${t('result.best')}   ${best.coins} ◉  ·  ${best.score} pts`,
          {
            fontFamily: GAME.MONO,
            fontSize: '13px',
            color: '#9fb4cc',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    this.paintSouvenirRow();

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 408, `${t('result.next')}: ${t(`level.${next.id}.name`)}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, 462, t('result.retry'), { onClick: () => this.retry() });
    } else {
      new Button(this, GAME.WIDTH / 2, 408, complete ? t('result.replay') : t('result.retry'), {
        primary: true,
        onClick: () => (complete ? this.replay() : this.retry()),
      });
      new Button(this, GAME.WIDTH / 2, 462, t('result.select'), { onClick: () => this.toSelect() });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 24,
        complete && next
          ? 'ENTER  next      R  retry      ESC  level select'
          : 'ENTER  replay / retry      ESC  level select',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (complete && next) this.startNext(next.id);
      else if (complete) this.replay();
      else this.retry();
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toSelect());
    this.input.keyboard?.on('keydown-R', () => this.retry());
  }

  /** The warm final scene: home, Ma waiting with a diya, the ferry lights. */
  private paintHomecoming(): void {
    const art = this.add.graphics().setDepth(DEPTH.background + 1);
    art.fillStyle(0x537e82, 0.55);
    art.fillRect(0, 330, GAME.WIDTH, 210);
    art.lineStyle(2, 0xe8b982, 0.35);
    for (let x = 40; x < GAME.WIDTH; x += 120) art.lineBetween(x, 368, x + 55, 368);

    if (this.textures.exists(ART.home)) {
      this.add.image(660, 348, ART.home).setDepth(DEPTH.overlay - 1).setScale(1.6);
    }
    if (this.textures.exists(ART.npcMa)) {
      const ma = this.add.image(585, 356, ART.npcMa).setDepth(DEPTH.overlay).setScale(1.8);
      this.tweens.add({
        targets: ma,
        y: 350,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.add.image(120, 322, TEX.ferry).setScale(1.4).setDepth(DEPTH.overlay);
    this.add.image(880, 322, TEX.ferry).setScale(1.4).setFlipX(true).setDepth(DEPTH.overlay);
  }

  /** The mishti souvenirs the journey actually produced — no fake data. */
  private paintSouvenirRow(): void {
    const souvenirs = save.souvenirs;
    const y = 352;
    this.add
      .text(GAME.WIDTH / 2, y - 18, t('result.souvenirs'), {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5);

    if (souvenirs.length === 0) {
      this.add
        .text(GAME.WIDTH / 2, y + 10, t('result.souvenirs-none'), {
          fontFamily: GAME.FONT,
          fontSize: '14px',
          color: '#c9d6e8',
        })
        .setOrigin(0.5);
      return;
    }

    const slotOrder = ['1-1-a', '1-1-b', '1-2-a', '1-2-b', '1-3-a', '1-3-b', '1-4-a', '1-4-b', 'cha-master'];
    const collected = new Set(souvenirs);
    slotOrder.forEach((id, index) => {
      const x = GAME.WIDTH / 2 - (slotOrder.length - 1) * 22 + index * 44;
      const earned = collected.has(id);
      if (id === 'cha-master') {
        this.add
          .text(x, y + 8, 'চা', {
            fontFamily: GAME.FONT,
            fontSize: '17px',
            color: earned ? '#7ef2d0' : '#3a465a',
            backgroundColor: earned ? '#16202e' : undefined,
            padding: earned ? { x: 6, y: 2 } : undefined,
          })
          .setOrigin(0.5);
      } else {
        this.add.image(x, y + 8, ART.mishti).setDisplaySize(24, 24).setAlpha(earned ? 1 : 0.15);
      }
    });
  }

  private startNext(levelId: string): void {
    this.scene.start(SCENES.GAME, { levelId });
  }

  private retry(): void {
    if (this.result.outcome === 'gameover') gameState.startRun(this.result.levelId);
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private replay(): void {
    gameState.startRun('1-1');
    this.scene.start(SCENES.GAME, { levelId: '1-1' });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
