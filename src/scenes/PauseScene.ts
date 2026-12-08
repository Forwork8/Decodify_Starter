import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { Button } from '@/ui/Button';
import { input } from '@/systems/InputManager';
import { isMuted, toggleMute, isMusicOn, toggleMusic } from '@/core/audio';
import { t } from '@/systems/Locale';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';
  private soundButton?: Button;
  private musicButton?: Button;

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 122, t('pause.title'), {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 216, t('pause.resume'), {
      primary: true,
      onClick: () => this.resume(),
    });
    new Button(this, GAME.WIDTH / 2, 274, t('pause.restart'), { onClick: () => this.restart() });
    new Button(this, GAME.WIDTH / 2, 332, t('pause.quit'), { onClick: () => this.quit() });
    this.soundButton = new Button(this, GAME.WIDTH / 2, 390, this.soundLabel(), {
      onClick: () => {
        toggleMute();
        this.soundButton?.setText(this.soundLabel());
      },
    });
    this.musicButton = new Button(this, GAME.WIDTH / 2, 448, this.musicLabel(), {
      onClick: () => {
        toggleMusic();
        this.musicButton?.setText(this.musicLabel());
      },
    });

    this.add
      .text(GAME.WIDTH / 2, 506, 'ESC / P  resume      R  restart      Q  quit      N  music', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
    this.input.keyboard?.on('keydown-M', () => {
      toggleMute();
      this.soundButton?.setText(this.soundLabel());
    });
    this.input.keyboard?.on('keydown-N', () => {
      toggleMusic();
      this.musicButton?.setText(this.musicLabel());
    });
  }

  private soundLabel(): string {
    return `${t('pause.sound')}  ${isMuted() ? '✕' : '♪'}`;
  }

  private musicLabel(): string {
    return `${t('pause.music')}  ${isMusicOn() ? '♪' : '✕'}`;
  }

  private resume(): void {
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.GAME, { levelId: this.levelId });
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    manager.start(SCENES.LEVEL_SELECT);
  }
}
