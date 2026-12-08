import { describe, expect, it } from 'vitest';
import { SaveManager } from '@/systems/SaveManager';

const memory = (initial: string | null = null) => {
  let stored = initial;
  return {
    getItem: () => stored,
    setItem: (_k: string, v: string) => {
      stored = v;
    },
    removeItem: () => {
      stored = null;
    },
  };
};

describe('Mishti souvenirs (SaveManager v2)', () => {
  it('awards a souvenir only once — retries cannot duplicate rewards', () => {
    const save = new SaveManager(memory());
    expect(save.addSouvenir('1-3-a')).toBe(true);
    expect(save.addSouvenir('1-3-a')).toBe(false);
    expect(save.souvenirs).toEqual(['1-3-a']);
  });

  it('survives a corrupted save with an unknown version', () => {
    const save = new SaveManager(memory(JSON.stringify({ version: 99, souvenirs: ['1-1-a'] })));
    expect(save.souvenirs).toEqual([]);
  });

  it('migrates a v1 save: progress kept, souvenirs empty', () => {
    const raw = JSON.stringify({
      version: 1,
      unlocked: ['1-1', '1-2'],
      best: { '1-1': { coins: 7, score: 70 } },
    });
    const save = new SaveManager(memory(raw));
    expect(save.snapshot).toEqual({
      version: 2,
      unlocked: ['1-1', '1-2'],
      best: { '1-1': { coins: 7, score: 70 } },
      souvenirs: [],
    });
    save.addSouvenir('1-1-a');
    expect(save.souvenirs).toEqual(['1-1-a']);
  });

  it('keeps souvenirs across reloads and filters junk entries', () => {
    const raw = JSON.stringify({
      version: 2,
      unlocked: ['1-1'],
      best: {},
      souvenirs: ['1-1-a', '1-1-a', 42, '', 'x'.repeat(80), 'cha-master'],
    });
    const save = new SaveManager(memory(raw));
    expect(save.souvenirs).toEqual(['1-1-a', 'cha-master']);
    expect(save.hasSouvenir('cha-master')).toBe(true);
    expect(save.hasSouvenir('1-2-a')).toBe(false);
  });

  it('collecting an earned souvenir again is not a first', () => {
    const store = memory(JSON.stringify({ version: 2, unlocked: ['1-1'], best: {}, souvenirs: ['1-1-a'] }));
    const save = new SaveManager(store);
    expect(save.addSouvenir('1-1-a')).toBe(false);
  });
});
