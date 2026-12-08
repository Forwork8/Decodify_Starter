import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { ALL_AUDIO, ART, IMAGES, SHEETS } from '@/core/assets';
import { initAudio, playMusic, sfx, toggleMute, isMuted, toggleMusic, isMusicOn } from '@/core/audio';
import { PLAYER_SPEC } from '@/content/player';
import { t, toggleLang } from '@/systems/Locale';
import { save } from '@/systems/SaveManager';
import { bus } from '@/core/EventBus';
import { Button } from '@/ui/Button';

declare const __BUILD_SHA__: string;

/**
 * Boot: restore tuning overrides, then move on. Textures are generated in
 * PreloadScene so that loaded PNG art (hero, ferry, mishti…) can take over
 * the same texture keys before the canvas generators run.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: loads the generated pixel-art sheets, the stage music, effects and
 * voice clips, and waits (bounded) for the bundled Bengali font so canvas
 * text is shaped correctly from the first frame.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    const cx = GAME.WIDTH / 2;
    this.add.rectangle(cx, 264, 360, 6, 0x22303f).setOrigin(0.5);
    const bar = this.add.rectangle(cx - 180, 264, 8, 14, 0xe8b982).setOrigin(0, 0.5);
    const label = this.add
      .text(cx, 240, 'লোড হচ্ছে… · loading', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#f8e9cc',
      })
      .setOrigin(0.5);
    this.load.on('progress', (value: number) => {
      bar.width = 8 + 352 * value;
    });

    for (const sheet of SHEETS) {
      this.load.spritesheet(sheet.key, sheet.path, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }
    for (const image of IMAGES) {
      this.load.image(image.key, image.path);
    }
    for (const audio of ALL_AUDIO) {
      this.load.audio(audio.key, audio.path);
    }

    this.load.once('complete', () => {
      label.destroy();
    });
  }

  async create(): Promise<void> {
    initAudio(this.sound);
    await this.waitForBengaliFont();

    // Generated canvas art fills any key the PNG art did not take over.
    createGameTextures(this);
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }

  /**
   * Canvas text is measured with the loaded font stack, so we wait (max
   * ~2.5s) for Noto Sans Bengali before building any text objects. On
   * failure the system font fallback still renders readable Bengali on
   * most platforms.
   */
  private waitForBengaliFont(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof document === 'undefined' || !document.fonts) {
        resolve();
        return;
      }
      const fallback = setTimeout(resolve, 2500);
      document.fonts
        .load('16px "Noto Sans Bengali"')
        .then(() => document.fonts.ready)
        .then(() => {
          clearTimeout(fallback);
          resolve();
        })
        .catch(() => {
          clearTimeout(fallback);
          resolve();
        });
    });
  }
}

/**
 * The cinematic title: a hand-composed river sunset, DECODIFY branding, the
 * Bengali tagline, and the four core actions — Play, Levels, language, sound.
 * Developer tools stay in the footer, out of the composition.
 */
export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;
  private soundButton?: Button;
  private musicButton?: Button;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    playMusic('music-title');

    // Full-bleed illustrated sunset (generated art; no parallax needed here).
    if (this.textures.exists(ART.titleArt)) {
      this.add.image(0, 0, ART.titleArt).setOrigin(0).setDepth(-100);
    } else {
      createBackground(this, { sky: 0x102a38, hillFar: 0, hillNear: 0, cloud: 0, accent: 0 }, GAME.WIDTH);
    }
    // A soft vignette lifts the text off the artwork.
    this.add.rectangle(0, 0, GAME.WIDTH, 210, 0x0d1a26, 0.45).setOrigin(0, 0).setDepth(-99);
    this.add.rectangle(0, 470, GAME.WIDTH, 70, 0x0d1a26, 0.5).setOrigin(0, 0).setDepth(-99);

    const cx = GAME.WIDTH / 2;
    this.add
      .text(cx, 34, t('title.khulna'), {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#e8b982',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 88, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '74px',
        fontStyle: 'bold',
        color: '#f8e9cc',
        stroke: '#102a38',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000066', 12);

    this.add
      .text(cx, 146, 'শেষ ফেরি  ·  The Last Ferry', {
        fontFamily: GAME.FONT,
        fontSize: '28px',
        color: '#e8b982',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 180, `${t('title.tagline')}`, {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#eaf3ff',
        wordWrap: { width: 620 },
        align: 'center',
      })
      .setOrigin(0.5);

    const play = new Button(this, cx, 250, t('title.play'), {
      primary: true,
      width: 260,
      height: 54,
      onClick: () => {
        sfx('sfx-ui-click');
        this.play();
      },
    });
    play.getLabel().setFontSize('26px');

    new Button(this, cx - 150, 316, t('title.levels'), {
      width: 200,
      height: 42,
      onClick: () => {
        sfx('sfx-ui-click');
        this.toLevels();
      },
    });

    this.soundButton = new Button(this, cx + 150, 316, this.soundLabel(), {
      width: 200,
      height: 42,
      onClick: () => {
        toggleMute();
        sfx('sfx-ui-click');
        this.soundButton?.getLabel().setText(this.soundLabel());
      },
    });

    new Button(this, 872, 60, t('title.lang'), {
      width: 118,
      height: 34,
      onClick: () => this.restartWithLanguage(),
    });

    this.musicButton = new Button(this, 872, 100, this.musicLabel(), {
      width: 118,
      height: 34,
      onClick: () => {
        toggleMusic();
        sfx('sfx-ui-click');
        this.musicButton?.getLabel().setText(this.musicLabel());
      },
    });

    // Narrative hook over the water.
    this.add
      .text(cx, 476, t('title.hook'), {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: '#f8e9cc',
        backgroundColor: '#102a38b0',
        padding: { x: 14, y: 7 },
        align: 'center',
        wordWrap: { width: 700 },
      })
      .setOrigin(0.5);

    this.add
      .text(cx, 512, t('title.controls'), {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5);

    this.footer = this.add
      .text(14, GAME.HEIGHT - 14, `${t('title.reset')}   ·   ${t('title.advanced')}   ·   ${this.buildTag()}`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#9fb4cc',
      })
      .setOrigin(0, 1);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.keyboard?.on('keydown-L', () => this.restartWithLanguage());
    this.input.keyboard?.on('keydown-M', () => {
      toggleMute();
      this.soundButton?.getLabel().setText(this.soundLabel());
    });
    this.input.keyboard?.on('keydown-N', () => {
      toggleMusic();
      this.musicButton?.getLabel().setText(this.musicLabel());
    });
    this.input.keyboard?.on('keydown-ESC', () => this.toLevels());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());

    this.events.once('shutdown', () => bus.emit('toast', { text: '' }));
  }

  private soundLabel(): string {
    return `${t('title.sound')}: ${isMuted() ? '✕' : '♪'}`;
  }

  private musicLabel(): string {
    return `${t('title.music')}: ${isMusicOn() ? '♪' : '✕'}`;
  }

  private buildTag(): string {
    try {
      const sha = String(__BUILD_SHA__).slice(0, 7);
      return sha && sha !== 'undefined' ? `v2 · ${sha}` : 'v2';
    } catch {
      return 'v2';
    }
  }

  /** Switching language rebuilds the whole screen so every label updates. */
  private restartWithLanguage(): void {
    toggleLang();
    sfx('sfx-ui-click');
    this.scene.restart();
  }

  private play(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private toLevels(): void {
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText(t('misc.confirm-erase')).setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText(`${t('title.reset')}   ·   ${t('title.advanced')}   ·   ${this.buildTag()}`).setColor('#9fb4cc');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText(t('misc.progress-erased')).setColor('#b7f0c8');
  }
}
