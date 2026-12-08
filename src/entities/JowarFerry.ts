import { DEPTH, GAME } from '@/config/game';
import { cue } from '@/core/sound';
import { TEX } from '@/core/textures';
import { input } from '@/systems/InputManager';
import { ferryPosition, WARNING_MS } from '@/systems/FerrySchedule';
import type { GameScene } from '@/scenes/GameScene';
import { MovingPlatform } from '@/entities/MovingPlatform';

/** One paused-with-scene clock controls position, the countdown and departure cues. */
export class JowarFerry extends MovingPlatform {
  boardingRemaining = 0;

  constructor(scene: GameScene, x: number, y: number, dx: number) {
    super(scene, x, y);
    this.setTexture(TEX.ferry);
    const distance = dx * GAME.TILE_SIZE;
    const travel = Math.max(1, Math.abs(distance) / 75 * 1000);
    const label = scene.add.text(x, y - 58, '', {
      fontFamily: GAME.MONO, fontSize: '12px', color: '#f8e9cc',
      backgroundColor: '#102a38', padding: { x: 5, y: 2 },
    }).setOrigin(0.5).setDepth(DEPTH.platforms + 1);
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
          cue(phase === 'BOARD' ? 'dock' : 'ferry');
        }
        this.setTint(phase === 'LAST CALL' ? 0xef8770 : state.docked ? 0xe8b982 : 0x9cc9c9);
        previous = phase;
      }
      this.x = x + state.position * distance;
      label.setPosition(this.x, y - 58);
      label.setText(state.docked ? `${phase} · ${Math.ceil(state.remaining / 1000)}s` : phase);
    };
    update(0, 0);
    scene.events.on('preupdate', update);
    this.once('destroy', () => {
      scene.events.off('preupdate', update);
      label.destroy();
    });
  }
}
