/**
 * The asset manifest: every generated file the game loads, in one place.
 *
 * Images are produced by scripts/generate_assets.py (original pixel art,
 * drawn programmatically — see docs/ASSETS.md). Audio comes from
 * scripts/generate_audio.py, and the Bengali voice lines come from
 * scripts/generate_voices.sh (espeak-ng Bengali phonemes, per-character
 * voices; every voice line is also subtitled).
 */

export const ART = {
  titleArt: 'title-art',
  heroSheet: 'hero',
  ferryArt: 'jowar-ferry-art',
  mishti: 'mishti-art',
  home: 'home-art',
  npcDidi: 'npc-didi',
  npcCha: 'npc-cha',
  npcMajhi: 'npc-majhi',
  npcMa: 'npc-ma',
} as const;

export const CARDS: Record<string, string> = {
  '1-1': 'card-1-1',
  '1-2': 'card-1-2',
  '1-3': 'card-1-3',
  '1-4': 'card-1-4',
  tea: 'card-tea',
};

/** Parallax layer textures per location. */
export const LAYERS: Record<string, { far: string; mid: string; near: string }> = {
  '1-1': { far: 'bg-village-far', mid: 'bg-village-mid', near: 'bg-village-near' },
  '1-2': { far: 'bg-bazaar-far', mid: 'bg-bazaar-mid', near: 'bg-bazaar-near' },
  '1-3': { far: 'bg-river-far', mid: 'bg-river-mid', near: 'bg-river-near' },
  '1-4': { far: 'bg-forest-far', mid: 'bg-forest-mid', near: 'bg-forest-near' },
};

export const IMAGES: Array<{ key: string; path: string }> = [
  { key: ART.titleArt, path: 'assets/title-art.png' },
  { key: ART.ferryArt, path: 'assets/ferry.png' },
  { key: ART.mishti, path: 'assets/mishti.png' },
  { key: ART.home, path: 'assets/home.png' },
  { key: ART.npcDidi, path: 'assets/npc-didi.png' },
  { key: ART.npcCha, path: 'assets/npc-cha.png' },
  { key: ART.npcMajhi, path: 'assets/npc-majhi.png' },
  { key: ART.npcMa, path: 'assets/npc-ma.png' },
  ...Object.values(LAYERS).flatMap((set) => [
    { key: set.far, path: `assets/${set.far}.png` },
    { key: set.mid, path: `assets/${set.mid}.png` },
    { key: set.near, path: `assets/${set.near}.png` },
  ]),
  ...Object.entries(CARDS).map(([id, key]) => ({ key, path: `assets/${key}.png` })),
];

/** Sprite sheets with frame geometry (same layout the starter defined). */
export const SHEETS: Array<{ key: string; path: string; frameWidth: number; frameHeight: number }> = [
  { key: ART.heroSheet, path: 'assets/hero.png', frameWidth: 32, frameHeight: 32 },
];

export const MUSIC: Array<{ key: string; path: string }> = [
  { key: 'music-title', path: 'audio/music-title.ogg' },
  { key: 'music-village', path: 'audio/music-village.ogg' },
  { key: 'music-bazaar', path: 'audio/music-bazaar.ogg' },
  { key: 'music-river', path: 'audio/music-river.ogg' },
  { key: 'music-forest', path: 'audio/music-forest.ogg' },
  { key: 'music-home', path: 'audio/music-home.ogg' },
];

export const SFX: Array<{ key: string; path: string }> = [
  'sfx-jump',
  'sfx-land',
  'sfx-coin',
  'sfx-mishti',
  'sfx-hurt',
  'sfx-splash',
  'sfx-spring',
  'sfx-signal',
  'sfx-dock-bell',
  'sfx-ferry-horn',
  'sfx-ferry-lastcall',
  'sfx-ferry-depart',
  'sfx-ferry-arrive',
  'sfx-tea-pour',
  'sfx-tea-clink',
  'sfx-rickshaw-bell',
  'sfx-mg-perfect',
  'sfx-mg-miss',
  'sfx-victory',
  'sfx-gameover',
  'sfx-homecoming',
  'sfx-ui-click',
].map((key) => ({ key, path: `audio/${key}.ogg` }));

/** Synthetic Bengali voice lines. Always subtitled when played. */
export const VOICES: Array<{ key: string; path: string }> = [
  { key: 'voice-ferry-leaving', path: 'audio/voice-ferry-leaving.ogg' },
  { key: 'voice-oops', path: 'audio/voice-oops.ogg' },
  { key: 'voice-cha-greet', path: 'audio/voice-cha-greet.ogg' },
  { key: 'voice-mishti', path: 'audio/voice-mishti.ogg' },
  { key: 'voice-complete', path: 'audio/voice-complete.ogg' },
  { key: 'voice-home', path: 'audio/voice-home.ogg' },
  { key: 'voice-ferry-missed', path: 'audio/voice-ferry-missed.ogg' },
];

export const ALL_AUDIO = [...MUSIC, ...SFX, ...VOICES];
