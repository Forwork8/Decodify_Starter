import { t } from '@/systems/Locale';

/**
 * Contextual humor engine: event-driven, cooldown-protected, no repeats.
 *
 * Pure and framework-free (timestamps come from the caller) so the behaviour
 * is unit tested: cooldowns, no immediate repeats, bilingual output.
 * The game wires real events (missed ferry, splash, milestone…) into this
 * class and shows whatever it returns as a toast.
 */

export type ReactionEvent =
  | 'missed-ferry'
  | 'splash'
  | 'repeated-death'
  | 'coin-milestone'
  | 'big-jump'
  | 'first-crossing'
  | 'pro-player'
  | 'mishti-milestone'
  | 'spring-tea';

interface ReactionDef {
  /** Minimum ms between two toasts from this event. */
  cooldown: number;
  /** Message keys, chosen at random. */
  keys: string[];
  /** Voice asset per message key — every joke speaks in Bangla. */
  voices?: Record<string, string>;
}

const EVENTS: Record<ReactionEvent, ReactionDef> = {
  'missed-ferry': {
    cooldown: 15_000,
    keys: ['react.missed-ferry.1', 'react.missed-ferry.2', 'react.missed-ferry.3'],
    voices: {
      'react.missed-ferry.1': 'voice-ferry-missed',
      'react.missed-ferry.2': 'voice-missed-ferry-2',
      'react.missed-ferry.3': 'voice-missed-ferry-3',
    },
  },
  splash: {
    cooldown: 12_000,
    keys: ['react.splash.1', 'react.splash.2'],
    voices: { 'react.splash.1': 'voice-splash-1', 'react.splash.2': 'voice-splash-2' },
  },
  'repeated-death': {
    cooldown: 14_000,
    keys: ['react.repeated-death.1', 'react.repeated-death.2', 'react.repeated-death.3'],
    voices: {
      'react.repeated-death.1': 'voice-death-1',
      'react.repeated-death.2': 'voice-death-2',
      'react.repeated-death.3': 'voice-death-3',
    },
  },
  'coin-milestone': {
    cooldown: 30_000,
    keys: ['react.coins.1'],
    voices: { 'react.coins.1': 'voice-coins' },
  },
  'big-jump': {
    cooldown: 25_000,
    keys: ['react.big-jump.1'],
    voices: { 'react.big-jump.1': 'voice-big-jump' },
  },
  'first-crossing': {
    cooldown: 90_000,
    keys: ['react.first-crossing'],
    voices: { 'react.first-crossing': 'voice-first-crossing' },
  },
  'pro-player': {
    cooldown: 45_000,
    keys: ['react.pro-player'],
    voices: { 'react.pro-player': 'voice-pro-player' },
  },
  'mishti-milestone': {
    cooldown: 45_000,
    keys: ['react.mishti-milestone'],
    voices: { 'react.mishti-milestone': 'voice-mishti-milestone' },
  },
  'spring-tea': {
    cooldown: 40_000,
    keys: ['react.spring-tea'],
    voices: { 'react.spring-tea': 'voice-spring-tea' },
  },
};

/** How long a same-event burst is remembered (prevents death spam). */
const REPEAT_WINDOW_MS: Partial<Record<ReactionEvent, number>> = {
  'repeated-death': 45_000,
  splash: 20_000,
};

export interface ReactionOutputs {
  toast: (text: string) => void;
  speak: (voiceKey: string) => void;
}

export class ReactionEngine {
  private lastShownAt = new Map<ReactionEvent, number>();
  private repeatCount = new Map<ReactionEvent, number>();
  private lastKey = '';

  constructor(private outputs: ReactionOutputs) {}

  /** Feed a gameplay event; may or may not produce a toast. */
  handle(event: ReactionEvent, now: number): void {
    const def = EVENTS[event];
    if (!def) return;
    const last = this.lastShownAt.get(event) ?? -Infinity;
    if (now - last < def.cooldown) return;

    // Burst detection: escalating events choose escalating lines.
    const window = REPEAT_WINDOW_MS[event];
    let repeat = 0;
    if (window !== undefined && now - last < window) {
      repeat = (this.repeatCount.get(event) ?? 0) + 1;
    } else {
      repeat = 0;
    }
    this.repeatCount.set(event, repeat);

    let key = def.keys[Math.min(repeat, def.keys.length - 1)];
    if (key === this.lastKey && def.keys.length > 1) {
      // Never the same joke twice in a row.
      key = def.keys.find((k) => k !== this.lastKey) ?? key;
    }
    this.lastKey = key;
    this.lastShownAt.set(event, now);

    this.outputs.toast(t(key));
    const voice = def.voices?.[key];
    if (voice) this.outputs.speak(voice);
  }

  /** Test hook: forget cooldown history. */
  reset(): void {
    this.lastShownAt.clear();
    this.repeatCount.clear();
    this.lastKey = '';
  }
}
