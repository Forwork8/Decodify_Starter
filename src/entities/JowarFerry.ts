import { DEPTH, GAME } from '@/config/game';
import { ART } from '@/core/assets';
import { bus } from '@/core/EventBus';
import { sfx, voice } from '@/core/audio';
import { input } from '@/systems/InputManager';
import { ferryPosition, WARNING_MS } from '@/systems/FerrySchedule';
import { t } from '@/systems/Locale';
import type { GameScene } from '@/scenes/GameScene';
import { MovingPlatform } from '@/entities/MovingPlatform';

/** One paused-with-scene clock controls position, the countdown and departure cues. */
export class JowarFerry extends MovingPlatform {
  boardingRemaining = 0;
  /** Current public phase: BOARD | LAST CALL | CROSSING | RETURNING. */
  currentPhase = 'BOARD';

  private hasRider = false;
  private firstCrossingDone = false;
  private dockLamps: Phaser.GameObjects.Graphics;

  constructor(scene: GameScene, x: number, y: number, dx: number) {
    super(scene, x, y);
    this.setTexture(ART.ferryArt);
    const distance = dx * GAME.TILE_SIZE;
    const travel = Math.max(1, Math.abs(distance) / 75 * 1000);
    const label = scene.add.text(x, y - 58, '', {
      fontFamily: GAME.MONO, fontSize: '12px', color: '#f8e9cc',
      backgroundColor: '#102a38', padding: { x: 5, y: 2 },
    }).setOrigin(0.5).setDepth(DEPTH.platforms + 1);

    // Dock lamps: gold = boarding, coral = last call, dim = away. Both banks.
    this.dockLamps = scene.add.graphics().setDepth(DEPTH.hills + 6);
    this.paintLamps(x, y, 'away', distance);

    let elapsed = 0;
    let previous = '';
    const update = (_time: number, delta: number) => {
      elapsed += delta;
      let state = ferryPosition(elapsed, travel);
      if (state.docked && state.remaining > WARNING_MS && scene.player?.body?.blocked.down && input.down) {
        const waitingBank = state.returning ? x : x + distance;
        if (Math.abs(scene.player.x - waitingBank) < 100 && Math.abs(scene.player.y - y) < 60) {
          elapsed += state.remaining - WARNING_MS;
          state = ferryPosition(elapsed, travel);
        }
      }
      this.boardingRemaining = state.remaining;
      const phase = state.docked ? (state.remaining <= WARNING_MS ? 'LAST CALL' : 'BOARD') : (state.returning ? 'RETURNING' : 'CROSSING');
      if (phase !== previous) {
        if (previous && (phase === 'LAST CALL' || phase === 'BOARD') && Math.abs(scene.player.x - this.x) < 280) {
          if (phase === 'BOARD') sfx('sfx-dock-bell');
          else {
            sfx('sfx-ferry-lastcall');
            // The last-call warning is the one moment a voice really helps.
            voice('voice-ferry-leaving', 0.75);
          }
        }
        if (previous === 'BOARD' && phase === 'CROSSING') {
          sfx('sfx-ferry-depart');
          this.checkMissed(scene, x, y, distance);
        }
        if (previous === 'RETURNING' && phase === 'BOARD') {
          sfx('sfx-ferry-arrive');
        }
        if (previous === 'CROSSING' && phase === 'RETURNING' && this.hasRider && !this.firstCrossingDone) {
          this.firstCrossingDone = true;
          bus.emit('ferry:crossed', { levelId: scene.levelDef.id, first: true });
        }
        this.setTint(phase === 'LAST CALL' ? 0xef8770 : state.docked ? 0xe8b982 : 0x9cc9c9);
        this.paintLamps(x, y, phase, distance);
        this.currentPhase = phase;
        previous = phase;
      }
      this.x = x + state.position * distance;
      label.setPosition(this.x, y - 58);
      label.setText(
        state.docked
          ? `${t(`ferry.${phase === 'LAST CALL' ? 'lastcall' : 'board'}`)} · ${Math.ceil(state.remaining / 1000)}s`
          : t(`ferry.${phase === 'CROSSING' ? 'crossing' : 'returning'}`),
      );
      this.trackRider(scene);
    };
    update(0, 0);
    scene.events.on('preupdate', update);
    this.once('destroy', () => {
      scene.events.off('preupdate', update);
      label.destroy();
      this.dockLamps.destroy();
    });
  }

  /**
   * The ferry left while the player stood on the dock — the signature
   * "chase the ferry" moment. Only fires when the player is close enough
   * to have been trying.
   */
  private checkMissed(scene: GameScene, x: number, y: number, distance: number): void {
    if (this.hasRider) return;
    const player = scene.player;
    if (!player) return;
    const nearStart = Math.abs(player.x - x) < 320;
    const nearFar = Math.abs(player.x - (x + distance)) < 320;
    if ((nearStart || nearFar) && Math.abs(player.y - y) < 140) {
      bus.emit('ferry:missed', { levelId: scene.levelDef.id });
    }
  }

  private trackRider(scene: GameScene): void {
    const player = scene.player;
    const body = player?.body;
    if (!player || !body) return;
    const riding =
      body.blocked.down &&
      Math.abs(body.bottom - this.body.top) < 6 &&
      body.right > this.body.left &&
      body.left < this.body.right;
    if (riding && !this.hasRider) {
      bus.emit('ferry:boarded', { perfect: this.boardingRemaining > 0 && this.boardingRemaining <= WARNING_MS + 400 });
    }
    this.hasRider = riding;
  }

  /** Gold when boarding, coral on last call, dim while away — not color-only,
   * the countdown text and sounds carry the same information. */
  private paintLamps(x: number, y: number, phase: string, distance: number): void {
    const g = this.dockLamps;
    g.clear();
    const nearX = x - 34;
    const farX = x + distance + 34;
    for (const lx of [nearX, farX]) {
      // post
      g.fillStyle(0x463834, 1);
      g.fillRect(lx - 2, y - 46, 4, 46);
      const dockedHere = (phase === 'BOARD' || phase === 'LAST CALL');
      const color = phase === 'LAST CALL' ? 0xef8770 : phase === 'BOARD' ? 0xffd166 : 0x537e82;
      g.fillStyle(color, dockedHere ? 0.95 : 0.35);
      g.fillCircle(lx, y - 50, 5);
      if (dockedHere) {
        g.fillStyle(color, 0.25);
        g.fillCircle(lx, y - 50, 11);
      }
    }
  }
}
