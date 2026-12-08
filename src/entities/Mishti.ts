import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { ART } from '@/core/assets';
import { sfx, voice } from '@/core/audio';
import { bus } from '@/core/EventBus';
import { save } from '@/systems/SaveManager';
import type { GameScene } from '@/scenes/GameScene';

/**
 * A box of mishti from Mishti Didi's shop — the Mishti Journey collectible.
 *
 * Collecting one records a stable souvenir id ("1-3-a", "cha-master") in the
 * save file. Ids already in the save never respawn, so retries cannot
 * duplicate rewards. Fully optional: the campaign is completable without them.
 */
export class Mishti extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly souvenirId: string;
  private collected = false;

  constructor(scene: GameScene, x: number, y: number, souvenirId: string) {
    super(scene, x, y, ART.mishti);
    this.souvenirId = souvenirId;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    scene.groups.mishtis.add(this);
    this.setDepth(DEPTH.items);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(18, 18);

    // A gentle float makes the box readable against busy backgrounds.
    scene.tweens.add({
      targets: this,
      y: y - 6,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Hide the box entirely — called at spawn time for already-earned ids. */
  disableForever(): void {
    this.collected = true;
    this.body.enable = false;
    this.setVisible(false);
    this.scene.tweens.killTweensOf(this);
    this.destroy();
  }

  /**
   * Collect the mishti. Returns true exactly once per box per run; the global
   * souvenir id is what makes it reward-safe across retries.
   */
  collect(): boolean {
    if (this.collected) return false;
    this.collected = true;
    this.body.enable = false;
    const firstTime = save.addSouvenir(this.souvenirId);
    sfx('sfx-mishti');
    if (firstTime) {
      voice('voice-mishti', 0.8);
      bus.emit('toast', { text: 'misc.mishti-found' });
      // Didi's short cry first, then the souvenir narration.
      this.scene.time.delayedCall(1700, () => voice('voice-mishti-found', 0.7));
    }
    bus.emit('mishti:collected', { id: this.souvenirId, first: firstTime });
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({
      targets: this,
      y: this.y - 20,
      alpha: 0,
      scale: 1.6,
      duration: 240,
      onComplete: () => this.destroy(),
    });
    return true;
  }
}
