import { describe, expect, it } from 'vitest';
import { GameState } from '@/systems/GameState';
import { DOCK_MS, ferryPosition } from '@/systems/FerrySchedule';
import { SaveManager } from '@/systems/SaveManager';

describe('release state', () => {
  it('discards repeated attempts without erasing earlier stage rewards or refunding lives', () => {
    const run = new GameState();
    run.startRun('1-1');
    run.addCoin();
    run.addScore(40);
    run.startLevel('1-2');
    for (let i = 0; i < 5; i++) {
      run.addCoin();
      run.addScore(40);
      expect([run.coins, run.score, run.levelCoins, run.levelScore]).toEqual([2, 100, 1, 50]);
      if (i === 0) run.loseLife();
      run.startLevel('1-2');
      expect([run.coins, run.score, run.lives]).toEqual([1, 50, 2]);
    }
  });

  it('returns to the same dock after every complete ferry cycle', () => {
    const travel = 4000;
    expect(ferryPosition(DOCK_MS - 1, travel)).toMatchObject({ docked: true, remaining: 1 });
    expect(ferryPosition(DOCK_MS, travel)).toMatchObject({ docked: false, position: 0 });
    expect(ferryPosition(DOCK_MS + travel, travel)).toMatchObject({ docked: true, position: 1 });
    expect(ferryPosition(2 * DOCK_MS + 1.5 * travel, travel)).toMatchObject({ returning: true, position: 0.5 });
    expect(ferryPosition(6 * (DOCK_MS + travel), travel)).toMatchObject({ returning: false, position: 0 });
  });

  it('retains valid legacy records and filters malformed records and unlock IDs', () => {
    const save = new SaveManager({
      getItem: () => JSON.stringify({
        version: 1, unlocked: ['1-2', {}, '1-99'],
        best: { '1-1': { coins: 2, score: 20 }, '1-2': null, '1-3': { coins: -1, score: '30' } },
      }),
      setItem: () => {},
      removeItem: () => {},
    });
    // A v1 save migrates to the v2 schema: records preserved, souvenirs start empty.
    expect(save.snapshot).toEqual({
      version: 2, unlocked: ['1-1', '1-2'], best: { '1-1': { coins: 2, score: 20 } }, souvenirs: [],
    });
  });
});
