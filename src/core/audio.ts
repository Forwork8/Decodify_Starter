/**
 * The game's audio engine.
 *
 * All cues are locally generated OGG files (see scripts/generate_audio.py):
 * an original folk-inspired loop per stage, a set of effects, and natural
 * neural Bengali voice lines. Failure is never fatal — if audio is missing
 * or the browser blocks it, gameplay continues in silence.
 *
 * Volumes and the mute flag persist in localStorage; the manager is unlocked
 * by Phaser's first user gesture.
 */

import type Phaser from 'phaser';

const PREFS_KEY = 'decodify.audio.v2';
const LEGACY_PREFS_KEY = 'decodify.audio.v1';

export type CueKind = 'coin' | 'jump' | 'hurt' | 'complete' | 'land' | 'ferry' | 'dock';

interface Prefs {
  muted: boolean;
  master: number;
  music: number;
  sfx: number;
  musicOn: boolean;
}

// Music sits well under the voice lines (which are the game's soul), and is
// ducked further whenever a voice clip is speaking — see DUCK_FACTOR.
const DEFAULT_PREFS: Prefs = {
  muted: false,
  master: 0.9,
  music: 0.18,
  sfx: 0.85,
  musicOn: true,
};

function readLegacyMuted(): boolean | undefined {
  try {
    if (typeof window === 'undefined') return undefined;
    const raw = window.localStorage.getItem(LEGACY_PREFS_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return typeof parsed.muted === 'boolean' ? parsed.muted : undefined;
  } catch {
    return undefined;
  }
}

function loadPrefs(): Prefs {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
    const raw = window.localStorage.getItem(PREFS_KEY);
    // v1 players keep their mute flag but get the new, lower music level
    // (their old saved music volume predates voice ducking).
    if (!raw) {
      const muted = readLegacyMuted();
      return muted === undefined ? { ...DEFAULT_PREFS } : { ...DEFAULT_PREFS, muted };
    }
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    const clamp = (v: unknown, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : fallback;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_PREFS.muted,
      master: clamp(parsed.master, DEFAULT_PREFS.master),
      music: clamp(parsed.music, DEFAULT_PREFS.music),
      sfx: clamp(parsed.sfx, DEFAULT_PREFS.sfx),
      musicOn: typeof parsed.musicOn === 'boolean' ? parsed.musicOn : DEFAULT_PREFS.musicOn,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(prefs: Prefs): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* preferences persistence is optional */
  }
}

type SoundManager = Pick<Phaser.Sound.BaseSoundManager, 'add' | 'get' | 'remove' | 'mute'> & {
  // Narrow structural type so the module stays testable without Phaser.
  play: (key: string, config?: Record<string, unknown>) => unknown;
  stopAll: () => void;
};

let manager: SoundManager | undefined;
let prefs: Prefs = loadPrefs();
type MusicSound = { stop: () => void; setVolume?: (v: number) => void };
let currentMusic: { key: string; sound: MusicSound } | undefined;
// The track the current scene wants, so toggling music back on can resume it.
let wantedMusic: string | undefined;

// While a voice line is speaking, the music dips to this fraction of its
// level so the Bengali dialogue is always front and centre.
const DUCK_FACTOR = 0.35;
const DUCK_RESTORE_MS = 4500;
let duckTimer: ReturnType<typeof setTimeout> | undefined;

function musicVolume(): number {
  return prefs.music * prefs.master;
}

function applyMusicVolume(ducked: boolean): void {
  if (!currentMusic) return;
  try {
    currentMusic.sound.setVolume?.(musicVolume() * (ducked ? DUCK_FACTOR : 1));
  } catch {
    /* volume changes are best-effort */
  }
}

function duckMusicForVoice(): void {
  if (!currentMusic) return;
  applyMusicVolume(true);
  if (duckTimer) clearTimeout(duckTimer);
  duckTimer = setTimeout(() => {
    applyMusicVolume(false);
    duckTimer = undefined;
  }, DUCK_RESTORE_MS);
}

const lastPlayed = new Map<string, number>();
const MIN_GAP_MS: Record<string, number> = {
  'sfx-jump': 60,
  'sfx-land': 90,
  'sfx-coin': 40,
  'sfx-hurt': 120,
  'sfx-splash': 200,
  'sfx-mishti': 120,
};

/** Register the game's sound manager. Called once from PreloadScene. */
export function initAudio(sound: SoundManager): void {
  manager = sound;
  try {
    manager.mute = prefs.muted;
  } catch {
    /* some environments do not allow muting yet */
  }
}

function canPlay(key: string, now: number): boolean {
  const gap = MIN_GAP_MS[key] ?? 0;
  const last = lastPlayed.get(key) ?? -Infinity;
  if (now - last < gap) return false;
  lastPlayed.set(key, now);
  return true;
}

/** Play a one-shot effect. Rate-limited so bursts do not clip. */
export function sfx(key: string, volume = 1): void {
  if (!manager || prefs.muted) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!canPlay(key, now)) return;
  try {
    manager.play(key, {
      volume: prefs.sfx * prefs.master * volume,
    });
  } catch {
    /* missing or locked audio must never break gameplay */
  }
}

/** A natural Bengali voice line (subtitles are handled by the caller). */
export function voice(key: string, volume = 1): void {
  if (!manager || prefs.muted) return;
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!canPlay(key, now)) return;
  try {
    manager.play(key, { volume: 0.9 * prefs.sfx * prefs.master * volume });
    duckMusicForVoice();
  } catch {
    /* optional */
  }
}

/**
 * Switch the background music. Never overlaps: the previous loop is stopped
 * first, and requesting the same key again is a no-op (survives scene restarts).
 */
export function playMusic(key: string): void {
  wantedMusic = key;
  if (!manager || !prefs.musicOn) return;
  if (currentMusic?.key === key) return;
  stopMusic();
  try {
    const sound = manager.play(key, {
      loop: true,
      volume: musicVolume(),
    }) as MusicSound | undefined;
    if (sound) currentMusic = { key, sound };
  } catch {
    /* music is optional */
  }
}

export function stopMusic(): void {
  try {
    currentMusic?.sound.stop();
  } catch {
    /* already gone */
  }
  currentMusic = undefined;
}

/** Legacy cue API kept so existing call sites keep working. */
export function cue(kind: CueKind): void {
  const map: Record<CueKind, string> = {
    coin: 'sfx-coin',
    jump: 'sfx-jump',
    hurt: 'sfx-hurt',
    complete: 'sfx-victory',
    land: 'sfx-land',
    ferry: 'sfx-ferry-horn',
    dock: 'sfx-dock-bell',
  };
  sfx(map[kind]);
}

export function setMuted(muted: boolean): void {
  prefs.muted = muted;
  savePrefs(prefs);
  if (manager) {
    try {
      manager.mute = muted;
    } catch {
      /* ignore */
    }
  }
}

export function toggleMute(): boolean {
  setMuted(!prefs.muted);
  return !prefs.muted;
}

export function isMuted(): boolean {
  return prefs.muted;
}

/** Music-only switch: voices and effects keep playing either way. */
export function toggleMusic(): boolean {
  prefs.musicOn = !prefs.musicOn;
  savePrefs(prefs);
  if (!prefs.musicOn) {
    if (duckTimer) clearTimeout(duckTimer);
    duckTimer = undefined;
    stopMusic();
  } else if (wantedMusic) {
    playMusic(wantedMusic);
  }
  return prefs.musicOn;
}

export function isMusicOn(): boolean {
  return prefs.musicOn;
}

export function setVolumes(master = prefs.master, music = prefs.music, sfxVolume = prefs.sfx): void {
  prefs = { ...prefs, master, music, sfx: sfxVolume };
  savePrefs(prefs);
}
