import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { ART } from '@/core/assets';
import { isMuted } from '@/core/audio';
import type { GameScene } from '@/scenes/GameScene';
import { JowarFerry } from '@/entities/JowarFerry';
import { entryFor, t } from '@/systems/Locale';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 * Bilingual labels, the mishti journey count, the ferry status chip and the
 * context-sensitive action hint all live here.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private mishtiText!: Phaser.GameObjects.Text;
  private ferryChip!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private progress!: Phaser.GameObjects.Rectangle;
  private soundLabel!: Phaser.GameObjects.Text;
  private rotateHint?: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.5)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(110, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Mishti journey counter — the souvenirs that reach the final screen.
    this.add.image(196, 27, ART.mishti).setDisplaySize(20, 20).setScrollFactor(0).setDepth(DEPTH.hud);
    this.mishtiText = this.add
      .text(210, 27, '', { fontFamily: GAME.FONT, fontSize: '16px', color: '#ffd166' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 12, level ? `${level.id} · ${t(`level.${level.id}.name`)}` : '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.objectiveText = this.add
      .text(GAME.WIDTH / 2, 34, level ? t(`level.${level.id}.objective`) : '', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Ferry status chip (stages with a ferry only).
    this.ferryChip = this.add
      .text(GAME.WIDTH - 24, 56, '', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#ffd166',
        backgroundColor: '#0b1220cc',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.hud)
      .setVisible(false);

    this.toast = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.add.rectangle(GAME.WIDTH / 2, 49, 174, 3, 0x537e82).setDepth(DEPTH.hud);
    this.progress = this.add.rectangle(GAME.WIDTH / 2 - 87, 49, 0, 3, 0xe8b982).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    this.soundLabel = this.add.text(GAME.WIDTH - 155, 41, '', {
      fontFamily: GAME.MONO, fontSize: '10px', color: '#f8e9cc',
    }).setOrigin(1, 0.5).setDepth(DEPTH.hud);
    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('mishti:collected', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(600, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
      // The game scene decides when the action button is useful.
      this.unsubscribers.push(
        bus.on('action:context', ({ kind }) => this.touch?.setContext(kind)),
      );
    }

    // Portrait phones get a friendly rotate suggestion (never forced).
    this.maybeShowRotateHint();

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.toastTimer?.remove();
      this.toastTimer = undefined;
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  override update(): void {
    const game = this.scene.get(SCENES.GAME) as GameScene;
    if (game?.player && game.level) {
      const end = game.level.goal?.x ?? game.level.widthPx;
      const start = (game.levelDef.playerStart.x + 0.5) * game.level.tileSize;
      this.progress.width = 174 * Phaser.Math.Clamp((game.player.x - start) / Math.max(1, end - start), 0, 1);
      this.updateFerryChip(game);
    }
    this.soundLabel.setText(isMuted() ? t('hud.sound-off') : t('hud.sound-on'));
  }

  private updateFerryChip(game: GameScene): void {
    const ferry = game.groups?.platforms.getChildren().find(
      (child): child is JowarFerry => child instanceof JowarFerry,
    );
    if (!ferry) {
      this.ferryChip.setVisible(false);
      return;
    }
    this.ferryChip.setVisible(true);
    let text: string;
    let color = '#ffd166';
    switch (ferry.currentPhase) {
      case 'LAST CALL':
        text = `${t('hud.ferry.last')} ${Math.ceil(ferry.boardingRemaining / 1000)}s`;
        color = '#ef8770';
        break;
      case 'CROSSING':
        text = t('hud.ferry.cross');
        color = '#91b5b1';
        break;
      case 'RETURNING':
        text = t('hud.ferry.return');
        color = '#91b5b1';
        break;
      default:
        text = `${t('hud.ferry.board')} ${Math.ceil(ferry.boardingRemaining / 1000)}s`;
    }
    this.ferryChip.setText(text).setColor(color);
  }

  private toastTimer?: Phaser.Time.TimerEvent;

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
    this.mishtiText.setText(`${save.souvenirs.length}`);
  }

  private showToast(raw: string): void {
    // Locale keys arrive from gameplay events; plain strings pass through.
    const text = entryFor(raw) ? t(raw) : raw;
    this.toastTimer?.remove();
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);
    if (!text) return;

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(4200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private maybeShowRotateHint(): void {
    if (typeof window === 'undefined') return;
    const portrait = window.innerWidth < window.innerHeight && window.innerWidth < 720;
    if (!portrait) return;
    this.rotateHint = this.add
      .text(GAME.WIDTH / 2, GAME.HEIGHT / 2 - 120, 'ফোন ঘুরিয়ে নিন  ·  Rotate your phone', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#f8e9cc',
        backgroundColor: '#102a38dd',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.rotateHint?.destroy());
    this.time.delayedCall(6000, () => {
      if (this.rotateHint) this.tweens.add({ targets: this.rotateHint, alpha: 0, duration: 800, onComplete: () => this.rotateHint?.destroy() });
    });
  }

  private pauseGame(): void {
    if (this.scene.isActive(SCENES.GAME)) {
      (this.scene.get(SCENES.GAME) as GameScene).pauseGame();
    }
  }
}
