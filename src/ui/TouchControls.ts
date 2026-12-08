import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { input } from '@/systems/InputManager';
import { t } from '@/systems/Locale';

/**
 * On-screen controls for touch devices.
 *
 * They talk to the same InputManager as the keyboard, so the player code does
 * not know or care which one is in use. The action button is contextual: it
 * appears only near the ghat (ring the ferry) or Cha Mama's stall, mirroring
 * the Down/S key on desktop — full mobile parity for the ferry mechanic.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private actionCircle: Phaser.GameObjects.Arc;
  private actionLabel: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    const extraPointers = 4 - scene.input.manager.pointers.length;
    if (extraPointers > 0) scene.input.addPointer(extraPointers);

    this.makeButton(84, GAME.HEIGHT - 84, 44, '◀', 'left');
    this.makeButton(190, GAME.HEIGHT - 84, 44, '▶', 'right');
    this.makeButton(GAME.WIDTH - 96, GAME.HEIGHT - 100, 52, '⤒', 'jump');

    // Contextual action: ferry bell or tea break, shown on demand.
    this.actionCircle = scene.add
      .circle(GAME.WIDTH - 216, GAME.HEIGHT - 100, 46, 0xe8b982, 0.22)
      .setStrokeStyle(2, 0xe8b982, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false })
      .setVisible(false);

    this.actionLabel = scene.add
      .text(GAME.WIDTH - 216, GAME.HEIGHT - 100, '', {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color: '#f8e9cc',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setVisible(false);

    const pressAction = (down: boolean) => {
      input.setTouch('action', down);
      this.actionCircle.setFillStyle(0xe8b982, down ? 0.42 : 0.22);
    };
    this.actionCircle.on('pointerdown', () => pressAction(true));
    this.actionCircle.on('pointerup', () => pressAction(false));
    this.actionCircle.on('pointerout', () => pressAction(false));
    this.actionCircle.on('pointerupoutside', () => pressAction(false));

    this.objects.push(this.actionCircle, this.actionLabel);
  }

  /** Show or hide the contextual button (driven by the game scene). */
  setContext(kind: 'none' | 'signal' | 'tea'): void {
    if (kind === 'none') {
      this.actionCircle.setVisible(false);
      this.actionLabel.setVisible(false);
      input.setTouch('action', false);
      return;
    }
    this.actionLabel.setText(kind === 'tea' ? t('mg.title').split(' ')[0] || 'চা' : 'ডাক');
    this.actionCircle.setVisible(true);
    this.actionLabel.setVisible(true);
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'jump',
  ): void {
    const circle = this.scene.add
      .circle(x, y, radius, 0xffffff, 0.16)
      .setStrokeStyle(2, 0xffffff, 0.35)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.8)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(0xffffff, down ? 0.34 : 0.16);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('jump', false);
    input.setTouch('action', false);
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
