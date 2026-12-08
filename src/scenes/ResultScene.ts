import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TEX } from '@/core/textures';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/** End-of-level / game-over screen. */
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

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, complete ? 0x10251c : 0x26141a, 0.92)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    if (complete && !next) {
      const art = this.add.graphics().setDepth(DEPTH.background + 1);
      art.fillStyle(0x537e82, 0.55); art.fillRect(0, 330, GAME.WIDTH, 210);
      art.lineStyle(2, 0xe8b982, 0.35);
      for (let x = 40; x < GAME.WIDTH; x += 120) art.lineBetween(x, 368, x + 55, 368);
      this.add.image(140, 320, TEX.ferry).setScale(1.4).setDepth(DEPTH.overlay);
      this.add.image(820, 320, TEX.ferry).setScale(1.4).setFlipX(true).setDepth(DEPTH.overlay);
      this.add.text(GAME.WIDTH / 2, 72, 'SHESH FERI  •  JOURNEY COMPLETE', {
        fontFamily: GAME.MONO, fontSize: '13px', color: '#e8b982',
      }).setOrigin(0.5).setDepth(DEPTH.overlay);
    }

    this.add
      .text(GAME.WIDTH / 2, 118, complete ? (next ? 'LEVEL COMPLETE' : 'LAST FERRY CAUGHT!') : 'GAME OVER', {
        fontFamily: GAME.FONT,
        fontSize: '54px',
        fontStyle: 'bold',
        color: complete ? '#b7f0c8' : '#ffb4b4',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.add
      .text(GAME.WIDTH / 2, 172, complete && !next ? 'Ma, I’m home. And the mishti made it too.' : (level?.name ?? data.levelId), {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    const lines = complete
      ? [
          `Journey coins     ${data.coins}`,
          `Journey score     ${data.score}`,
          `Lives remaining   ${data.lives}`,
        ]
      : [`Journey coins     ${data.coins}`, `Journey score     ${data.score}`];

    this.add
      .text(GAME.WIDTH / 2, 236, lines.join('\n'), {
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
          341,
          `best on this level   ${best.coins} coins  ·  ${best.score} pts`,
          {
            fontFamily: GAME.MONO,
            fontSize: '13px',
            color: '#9fb4cc',
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);
    }

    if (complete && next) {
      new Button(this, GAME.WIDTH / 2, 392, `Next: ${next.name}`, {
        primary: true,
        onClick: () => this.startNext(next.id),
      });
      new Button(this, GAME.WIDTH / 2, 452, 'Retry this level', { onClick: () => this.retry() });
    } else {
      new Button(this, GAME.WIDTH / 2, 392, complete ? 'Replay journey' : 'Try again', {
        primary: true,
        onClick: () => complete ? this.replay() : this.retry(),
      });
      new Button(this, GAME.WIDTH / 2, 452, 'Level select', { onClick: () => this.toSelect() });
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 26,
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
