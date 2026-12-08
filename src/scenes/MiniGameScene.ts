import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { sfx, voice, playMusic } from '@/core/audio';
import { ART } from '@/core/assets';
import { input } from '@/systems/InputManager';
import { t } from '@/systems/Locale';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { GameScene } from '@/scenes/GameScene';

interface MiniGameData {
  /** Where we came from: resume a paused level or return to level select. */
  from?: string;
}

interface TeaGlass {
  filled: boolean;
  teaGfx?: Phaser.GameObjects.Graphics;
  teaX?: number;
  teaY?: number;
}

/** Marker sweep period per glass (ms). Deterministic — no randomness. */
const SWEEP_MS = [2200, 1800, 1500];
/** Target zone half-width per glass (fraction of the meter). */
const ZONE_HALF = [0.14, 0.1, 0.07];

/**
 * চা মাস্টার — Cha Master: an optional tea-pouring timing challenge.
 *
 * Three glasses, one marker each. Press the action (↓/S, Space, or the touch
 * button) while the marker is inside the gold zone. Two good pours earn the
 * Cha Master souvenir — once ever, so the score can never be farmed. Fully
 * optional: nothing in the campaign requires it, and ESC leaves immediately.
 */
export class MiniGameScene extends Phaser.Scene {
  private from: string = SCENES.LEVEL_SELECT;
  private round = 0;
  private perfects = 0;
  private markerT = 0;
  private awaitingPress = true;
  private glasses: TeaGlass[] = [];
  private meterZone!: Phaser.GameObjects.Rectangle;
  private meterBar!: Phaser.GameObjects.Rectangle;
  private marker!: Phaser.GameObjects.Rectangle;
  private roundLabel!: Phaser.GameObjects.Text;
  private resultBox?: Phaser.GameObjects.Container;
  private quoteLabel!: Phaser.GameObjects.Text;
  private touchButton?: Phaser.GameObjects.Container;
  private actionHeld = false;

  constructor() {
    super(SCENES.MINIGAME);
  }

  create(data: MiniGameData): void {
    this.from = data.from === SCENES.GAME ? SCENES.GAME : SCENES.LEVEL_SELECT;
    this.round = 0;
    this.perfects = 0;
    this.markerT = 0;
    this.awaitingPress = true;
    this.glasses = [{ filled: false }, { filled: false }, { filled: false }];

    input.clearTransient();
    playMusic('music-bazaar');

    // A quiet bazaar corner for the stall.
    if (this.textures.exists('bg-bazaar-near')) {
      this.add.image(0, 0, 'bg-bazaar-near').setOrigin(0).setDisplaySize(GAME.WIDTH, GAME.HEIGHT);
    }
    this.add.rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x0d1a26, 0.55).setOrigin(0);

    const cx = GAME.WIDTH / 2;

    this.add
      .text(cx, 40, t('mg.title'), {
        fontFamily: GAME.FONT,
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#f8e9cc',
        stroke: '#102a38',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 74, t('mg.subtitle'), {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#e6f0ff',
      })
      .setOrigin(0.5);

    // Cha Mama himself, larger than life.
    if (this.textures.exists(ART.npcCha)) {
      const cha = this.add.image(150, 300, ART.npcCha).setScale(4);
      this.tweens.add({
        targets: cha,
        y: 292,
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.add.text(150, 372, 'চা মামা', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#ffe9a8',
      }).setOrigin(0.5);
    }

    // Three tea glasses fill up as rounds are won.
    this.glasses.forEach((_, index) => {
      this.drawTeaGlass(cx - 90 + index * 90, 132, index);
    });

    // The pouring meter.
    const meterX = cx - 240;
    const meterY = 230;
    const meterW = 480;
    this.add.rectangle(cx, meterY + 44, meterW + 24, 66, 0x0b1220, 0.8).setStrokeStyle(2, 0xe8b982, 0.4);
    this.meterZone = this.add
      .rectangle(meterX + meterW / 2, meterY, meterW * ZONE_HALF[0] * 2, 30, 0xe8b982, 0.35)
      .setStrokeStyle(2, 0xffd166, 0.9);
    this.meterBar = this.add.rectangle(meterX, meterY, meterW, 30, 0x16202e, 0.9);
    this.marker = this.add.rectangle(meterX, meterY, 6, 42, 0xd36b5a);

    this.add
      .text(cx, meterY - 40, t('mg.instruction'), {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#f8e9cc',
        align: 'center',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5);

    this.roundLabel = this.add
      .text(cx, meterY + 92, '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5);

    this.quoteLabel = this.add
      .text(cx, GAME.HEIGHT - 120, '', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: '#e6f0ff',
        align: 'center',
        wordWrap: { width: 560 },
      })
      .setOrigin(0.5);

    new Button(this, GAME.WIDTH - 100, GAME.HEIGHT - 36, t('mg.exit'), {
      width: 170,
      height: 36,
      onClick: () => this.exit(),
    });

    // Keyboard: any of the action keys pours.
    for (const key of ['keydown-SPACE', 'keydown-ENTER', 'keydown-DOWN', 'keydown-S']) {
      this.input.keyboard?.on(key, () => this.attemptPour());
    }
    this.input.keyboard?.on('keydown-ESC', () => this.exit());

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.buildTouchButton();
    }

    this.showQuote(1);
    this.refreshRound();
  }

  private drawTeaGlass(x: number, y: number, index: number): void {
    const glass = this.add.graphics();
    const w = 26;
    const h = 44;
    glass.fillStyle(0xd7e4ea, 0.55);
    glass.fillTriangle(x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2 - 5, y + h / 2);
    glass.fillTriangle(x - w / 2, y - h / 2, x + w / 2 - 5, y + h / 2, x - w / 2 + 5, y + h / 2);
    glass.lineStyle(2, 0xf4f8ff, 0.8);
    glass.strokeTriangle(x - w / 2, y - h / 2, x + w / 2, y - h / 2, x + w / 2 - 5, y + h / 2);
    // Tea appears when the glass is earned.
    const tea = this.add.graphics();
    this.glasses[index].teaGfx = tea;
    this.glasses[index].teaX = x;
    this.glasses[index].teaY = y;
    this.paintTea(index);
  }

  private paintTea(index: number): void {
    const glass = this.glasses[index];
    const gfx = glass.teaGfx;
    if (!gfx) return;
    gfx.clear();
    if (!glass.filled) return;
    const { teaX: x, teaY: y } = glass;
    if (x === undefined || y === undefined) return;
    gfx.fillStyle(0x965c2c, 1);
    gfx.fillTriangle(x - 9, y - 14, x + 9, y - 14, x + 7, y + 18);
    gfx.fillTriangle(x - 9, y - 14, x + 7, y + 18, x - 7, y + 18);
    gfx.fillStyle(0xc47f3e, 1);
    gfx.fillRect(x - 9, y - 14, 18, 4);
  }

  private buildTouchButton(): void {
    const cx = GAME.WIDTH / 2;
    const circle = this.add
      .circle(cx, 428, 42, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setInteractive({ useHandCursor: false });
    const label = this.add
      .text(cx, 428, 'চা!', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const press = (down: boolean) => {
      input.setTouch('action', down);
      circle.setFillStyle(0xffffff, down ? 0.34 : 0.16);
      if (down && !this.actionHeld) {
        this.actionHeld = true;
        this.attemptPour();
      }
      if (!down) this.actionHeld = false;
    };
    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));
    this.touchButton = this.add.container(0, 0, [circle, label]);
  }

  private showQuote(round: number): void {
    const n = Math.min(3, round);
    const key = `mg.quote-${n}`;
    this.quoteLabel.setText(t(key));
    voice(`voice-quote-${n}`, 0.75);
  }

  private refreshRound(): void {
    this.markerT = 0;
    this.awaitingPress = this.round < SWEEP_MS.length;
    if (this.round >= SWEEP_MS.length) {
      this.finish();
      return;
    }
    const half = ZONE_HALF[this.round];
    this.meterZone.width = 480 * half * 2;
    this.roundLabel.setText(`${t('mg.round')} ${this.round + 1}/3`);
    this.showQuote(this.round + 1);
  }

  override update(_time: number, delta: number): void {
    if (!this.awaitingPress || this.round >= SWEEP_MS.length) return;
    this.markerT += delta;
    const period = SWEEP_MS[this.round];
    // Triangle wave: 0 -> 1 -> 0, constant speed, fully deterministic.
    const phase = (this.markerT % period) / period;
    const pos = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    this.marker.x = GAME.WIDTH / 2 - 240 + 480 * pos;
  }

  private attemptPour(): void {
    if (!this.awaitingPress || this.round >= SWEEP_MS.length) return;
    this.awaitingPress = false;

    const period = SWEEP_MS[this.round];
    const phase = (this.markerT % period) / period;
    const pos = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
    const distance = Math.abs(pos - 0.5);

    const half = ZONE_HALF[this.round];
    const won = distance <= half;
    if (won) {
      this.perfects += 1;
      this.glasses[this.round].filled = true;
      this.paintTea(this.round);
      sfx('sfx-tea-clink');
      sfx('sfx-mg-perfect');
      this.flashFeedback('#7ef2d0');
    } else {
      sfx('sfx-tea-pour');
      sfx('sfx-mg-miss');
      this.flashFeedback('#d36b5a');
    }

    this.round += 1;
    this.time.delayedCall(650, () => this.refreshRound());
  }

  private flashFeedback(color: string): void {
    const flash = this.add
      .text(GAME.WIDTH / 2, 300, '', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(1);
    const won = color === '#7ef2d0';
    flash.setText(won ? '✓' : '✗');
    this.tweens.add({
      targets: flash,
      alpha: 0,
      y: 280,
      duration: 550,
      onComplete: () => flash.destroy(),
    });
  }

  private finish(): void {
    this.roundLabel.setText('');
    const won = this.perfects >= 2;
    const firstTime = won && save.addSouvenir('cha-master');

    if (won) {
      sfx('sfx-victory');
      voice('voice-mg-win');
      if (firstTime) this.time.delayedCall(400, () => sfx('sfx-homecoming'));
    } else {
      sfx('sfx-gameover');
      voice('voice-mg-lose', 0.85);
    }

    const cx = GAME.WIDTH / 2;
    const resultText = this.add
      .text(cx, 330, won ? t('mg.win') : t('mg.lose'), {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        fontStyle: 'bold',
        color: won ? '#7ef2d0' : '#ffb4b4',
        align: 'center',
        wordWrap: { width: 560 },
      })
      .setOrigin(0.5);

    const rewardText = firstTime
      ? this.add
          .text(cx, 372, '★ ' + t('mg.reward'), {
            fontFamily: GAME.MONO,
            fontSize: '14px',
            color: '#ffd166',
          })
          .setOrigin(0.5)
      : undefined;

    const again = new Button(this, cx - 90, 430, t('mg.again'), {
      width: 160,
      height: 40,
      onClick: () => this.scene.restart({ from: this.from }),
    });
    const back = new Button(this, cx + 90, 430, t('mg.exit'), {
      width: 160,
      height: 40,
      primary: true,
      onClick: () => this.exit(),
    });
    this.resultBox = this.add.container(0, 0, [resultText, again, back, ...(rewardText ? [rewardText] : [])]);
  }

  private exit(): void {
    input.clearTransient();
    if (this.from === SCENES.GAME) {
      const game = this.scene.get(SCENES.GAME) as GameScene | null;
      this.scene.stop();
      if (game && this.scene.isActive(SCENES.GAME)) {
        this.scene.resume(SCENES.GAME);
      } else if (game) {
        this.scene.start(SCENES.GAME, { levelId: game.levelDef?.id });
      }
      return;
    }
    this.scene.start(SCENES.LEVEL_SELECT);
  }
}
