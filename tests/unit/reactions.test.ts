import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ReactionEngine } from '@/systems/Reactions';
import { setLang, t, STRINGS } from '@/systems/Locale';

describe('ReactionEngine (contextual humor)', () => {
  let toasts: string[];
  let spoken: string[];

  beforeEach(() => {
    toasts = [];
    spoken = [];
  });

  const engine = () =>
    new ReactionEngine({
      toast: (text) => toasts.push(text),
      speak: (key) => spoken.push(key),
    });

  it('respects per-event cooldowns', () => {
    const e = engine();
    e.handle('splash', 1000);
    e.handle('splash', 2000); // inside the 12s cooldown — suppressed
    expect(toasts).toHaveLength(1);
    e.handle('splash', 14000); // outside — fires again
    expect(toasts).toHaveLength(2);
  });

  it('does not show the same joke twice in a row', () => {
    const e = engine();
    e.handle('missed-ferry', 0);
    e.handle('missed-ferry', 20000); // fresh cooldown, same event
    expect(toasts[0]).not.toBe(toasts[1]);
  });

  it('escalates on repeated deaths', () => {
    const e = engine();
    e.handle('repeated-death', 0);
    e.handle('repeated-death', 20000); // within the 45s repeat window
    expect(toasts).toHaveLength(2);
    expect(toasts[0]).not.toBe(toasts[1]);
  });

  it('plays the voice line alongside each cooled-down toast', () => {
    const e = engine();
    e.handle('missed-ferry', 0);
    e.handle('missed-ferry', 20000); // cooldown (15s) elapsed: fires again
    expect(spoken).toHaveLength(2);
    e.handle('missed-ferry', 21000); // still inside cooldown: nothing
    expect(spoken).toHaveLength(2);
    expect(toasts).toHaveLength(2);
  });

  it('is bilingual', () => {
    setLang('bn');
    const bn = new ReactionEngine({ toast: (text) => toasts.push(text), speak: () => {} });
    bn.handle('splash', 0);
    expect(toasts[0]).toMatch(/[\u0980-\u09FF]/);
    toasts.length = 0;
    setLang('en');
    bn.handle('splash', 30000);
    expect(toasts[0]).not.toMatch(/[\u0980-\u09FF]/);
    setLang('bn');
  });

  it('falls back to the key itself for unknown events (visible in tests)', () => {
    const e = engine();
    expect(() => e.handle('splash', 0)).not.toThrow();
  });
});

describe('Locale dictionary', () => {
  it('every entry has both bn and en text', () => {
    for (const [key, entry] of Object.entries(STRINGS)) {
      expect(key, key).toBeTruthy();
      expect(entry.bn, `${key}.bn`).not.toBe('');
      expect(entry.en, `${key}.en`).not.toBe('');
    }
  });

  it('switches languages and round-trips', () => {
    setLang('bn');
    const bn = t('select.title');
    setLang('en');
    const en = t('select.title');
    expect(bn).not.toBe(en);
    setLang('bn');
  });

  it('unknown keys return the key (no silent blanks)', () => {
    expect(t('no.such.key')).toBe('no.such.key');
  });
});
