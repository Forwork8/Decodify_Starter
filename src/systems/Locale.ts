/**
 * Bilingual text for the whole game (বাংলা / English).
 *
 * Framework-free on purpose: unit tests cover dictionary completeness without
 * booting Phaser. Bengali conjuncts and vowel signs are shaped by the browser's
 * text stack — we bundle Noto Sans Bengali (OFL) in public/fonts so the same
 * glyphs render on every device.
 */

export type Lang = 'bn' | 'en';

const STORAGE_KEY = 'decodify.locale.v1';

export const LANGS: Lang[] = ['bn', 'en'];

type Entry = { bn: string; en: string };

export const STRINGS: Record<string, Entry> = {
  // ---- title screen
  'title.tagline': {
    bn: 'একটা ফেরি। এক ব্যাগ মিষ্টি। বাড়ি ফেরার হাজার গল্প।',
    en: 'One ferry. A bag of sweets. A thousand stories on the way home.',
  },
  'title.hook': {
    bn: 'মা বলেছে, মিষ্টি নিয়ে তাড়াতাড়ি বাড়ি ফিরিস। সমস্যা হলো, শেষ ফেরিটা আর বেশিক্ষণ থাকবে না!',
    en: 'Ma said: come home early with the mishti. Problem — the last ferry leaves soon!',
  },
  'title.play': { bn: 'খেলা শুরু', en: 'PLAY' },
  'title.levels': { bn: 'লেভেল', en: 'LEVELS' },
  'title.sound': { bn: 'শব্দ', en: 'SOUND' },
  'title.music': { bn: 'মিউজিক', en: 'MUSIC' },
  'title.lang': { bn: 'বাংলা / EN', en: 'EN / বাংলা' },
  'title.controls': {
    bn: 'A/D বা ← → চলা · SHIFT দৌড় · SPACE লাফ (ডাবল জাম্প!) · ↓/S ফেরি ডাকা · N মিউজিক · ESC পজ',
    en: 'A/D or ← → move · SHIFT sprint · SPACE jump (double!) · ↓/S call ferry · N music · ESC pause',
  },
  'title.reset': { bn: 'R দুবার: সেভ মুছবে', en: 'R twice: erase progress' },
  'title.advanced': { bn: 'উন্নত (~ টিউনিং)', en: 'Advanced (~ tuning)' },
  'title.khulna': { bn: 'খুলনা · শেষ ফেরি সার্ভিস', en: 'KHULNA · LAST FERRY SERVICE' },
  'title.rupsha': { bn: 'রূপসা ঘাট', en: 'RUPSHA GHAT' },

  // ---- level select
  'select.title': { bn: 'বাড়ি ফেরার পথ', en: 'The Road Home' },
  'select.subtitle': {
    bn: 'লেভেল শেষ করলে পরেরটা খুলবে',
    en: 'Beat a level to unlock the next one',
  },
  'select.play': { bn: 'খেলুন', en: 'PLAY' },
  'select.locked': { bn: 'লক', en: 'LOCKED' },
  'select.best': { bn: 'সেরা', en: 'best' },
  'select.unplayed': { bn: 'এখনো খেলা হয়নি', en: 'not played yet' },
  'select.optional': { bn: 'অতিরিক্ত মজা (ঐচ্ছিক)', en: 'Extra fun (optional)' },
  'select.hint': {
    bn: '← → বাছাই · ENTER খেলা · 1-9 দ্রুত · U সব খুলবে · ESC ফিরে',
    en: '← → select · ENTER play · 1-9 quick · U unlock all · ESC back',
  },

  // ---- level names + objectives
  'level.1-1.name': { bn: 'গ্রামের পথ', en: 'Village Run' },
  'level.1-2.name': { bn: 'খুলনার বাজার', en: 'Bazaar Rush' },
  'level.1-3.name': { bn: 'রূপসার ঘাট', en: 'Rupsha Crossing' },
  'level.1-4.name': { bn: 'শেষ ফেরি', en: 'Final Escape' },
  'level.1-1.objective': { bn: 'বাজারের দিকে এগোও', en: 'Head for the bazaar' },
  'level.1-2.objective': { bn: 'ঘাটে পৌঁছাও', en: 'Reach the ghat' },
  'level.1-3.objective': { bn: 'ফেরি ধরো', en: 'Catch the ferry' },
  'level.1-4.objective': { bn: 'বাড়ি ফেরো', en: 'Get home' },

  // ---- HUD
  'hud.lives': { bn: 'প্রাণ', en: 'LIVES' },
  'hud.mishti': { bn: 'মিষ্টি', en: 'MISHTI' },
  'hud.sound-on': { bn: 'M শব্দ চালু', en: 'M sound on' },
  'hud.sound-off': { bn: 'M শব্দ বন্ধ', en: 'M muted' },
  'hud.music-on': { bn: 'N মিউজিক চালু', en: 'N music on' },
  'hud.music-off': { bn: 'N মিউজিক বন্ধ', en: 'N music muted' },
  'hud.ferry.board': { bn: 'ফেরি: ওঠো', en: 'FERRY: BOARD' },
  'hud.ferry.last': { bn: 'ফেরি: শেষ ডাক!', en: 'FERRY: LAST CALL' },
  'hud.ferry.cross': { bn: 'ফেরি: যাচ্ছে', en: 'FERRY: CROSSING' },
  'hud.ferry.return': { bn: 'ফেরি: ফিরছে', en: 'FERRY: RETURNING' },

  // ---- pause
  'pause.title': { bn: 'থামা', en: 'PAUSED' },
  'pause.resume': { bn: 'চালিয়ে যাও', en: 'Resume' },
  'pause.restart': { bn: 'লেভেল আবার', en: 'Restart level' },
  'pause.quit': { bn: 'লেভেল তালিকা', en: 'Quit to level select' },
  'pause.sound': { bn: 'শব্দ চালু/বন্ধ (M)', en: 'Sound on/off (M)' },
  'pause.music': { bn: 'মিউজিক চালু/বন্ধ (N)', en: 'Music on/off (N)' },

  // ---- results
  'result.complete': { bn: 'লেভেল শেষ!', en: 'LEVEL COMPLETE' },
  'result.journey': { bn: 'শেষ ফেরি ধরা হয়ে গেছে!', en: 'LAST FERRY CAUGHT!' },
  'result.gameover': { bn: 'খেলা শেষ', en: 'GAME OVER' },
  'result.home-sub': {
    bn: 'মা, আমি বাড়ি চলে এসেছি। মিষ্টিও অক্ষত!',
    en: 'Ma, I made it home. And the mishti survived too!',
  },
  'result.coins': { bn: 'যাত্রার কয়েন', en: 'Journey coins' },
  'result.score': { bn: 'যাত্রার স্কোর', en: 'Journey score' },
  'result.lives': { bn: 'বাকি প্রাণ', en: 'Lives remaining' },
  'result.best': { bn: 'এই লেভেলে সেরা', en: 'best on this level' },
  'result.next': { bn: 'পরের লেভেল', en: 'Next level' },
  'result.retry': { bn: 'আবার চেষ্টা', en: 'Retry this level' },
  'result.replay': { bn: 'আবার পুরো যাত্রা', en: 'Replay journey' },
  'result.select': { bn: 'লেভেল তালিকা', en: 'Level select' },
  'result.souvenirs': { bn: 'স্মৃতির মিষ্টি', en: 'Mishti souvenirs' },
  'result.souvenirs-none': {
    bn: 'পথের মিষ্টিগুলো খুঁজে নিতে ভুলে গেছিলে কি?',
    en: 'You missed the hidden mishti — try the side routes!',
  },

  // ---- ferry
  'ferry.board': { bn: 'ফেরিতে ওঠো', en: 'BOARD' },
  'ferry.lastcall': { bn: 'শেষ ডাক', en: 'LAST CALL' },
  'ferry.crossing': { bn: 'পার হচ্ছে', en: 'CROSSING' },
  'ferry.returning': { bn: 'ফিরছে', en: 'RETURNING' },
  'ferry.signal-hint': {
    bn: '↓/S চেপে ফেরি ডাকো',
    en: 'Hold ↓/S to ring for the ferry',
  },
  'ferry.perfect': {
    bn: 'পারফেক্ট বোর্ডিং! +২৫',
    en: 'Perfect boarding! +25',
  },

  // ---- minigame
  'mg.title': { bn: 'চা মাস্টার', en: 'Cha Master' },
  'mg.subtitle': {
    bn: 'চা মামার দোকানে ভাঙা বিশ্রাম',
    en: 'A tea break at Cha Mama’s stall',
  },
  'mg.instruction': {
    bn: 'মার্কার সোনালি ঘরে থাকলে ↓/S বা বোতাম চাপো',
    en: 'Press ↓/S or the button when the marker is in the gold zone',
  },
  'mg.round': { bn: 'গ্লাস', en: 'Glass' },
  'mg.exit': { bn: 'ফিরে যাও (ESC)', en: 'Back (ESC)' },
  'mg.again': { bn: 'আরেকবার', en: 'Play again' },
  'mg.win': {
    bn: 'ওস্তাদ! এই তো চা মাস্টার!',
    en: 'Ostad! Now that is a Cha Master!',
  },
  'mg.lose': {
    bn: 'চা ঠান্ডা হয়ে গেল... আরেকবার?',
    en: 'The tea went cold... one more?',
  },
  'mg.reward': { bn: 'স্মৃতি: চা মাস্টার স্ট্যাম্প', en: 'Souvenir: Cha Master stamp' },
  'mg.quote-1': { bn: 'চা পাঁচ টাকা, কিন্তু ফেরি মিস করলে টেনশন ফ্রি!', en: 'Tea is five taka — miss the ferry and it is tension-free!' },
  'mg.quote-2': { bn: 'আস্তে ঢালেন, হাত পুড়বে!', en: 'Pour slowly, you will scald your hand!' },
  'mg.quote-3': { bn: 'এই গ্লাসটা নিয়মিত খদ্দেরদের জন্য!', en: 'This glass is for the regulars!' },

  // ---- reactions (contextual humor)
  'react.missed-ferry.1': {
    bn: 'ভাই, ফেরি ধরবেন নাকি ঘাটে বসে থিসিস লিখবেন?',
    en: 'Catching the ferry, or writing a thesis on the dock?',
  },
  'react.missed-ferry.2': {
    bn: 'এইটা ভার্সিটির বাস না যে ডাক দিলেই থামবে!',
    en: 'It is not a university bus — it will not stop because you shouted!',
  },
  'react.missed-ferry.3': {
    bn: 'ভাই, ফেরি আপনার জন্য বিয়ের গাড়ির মতো অপেক্ষা করবে না!',
    en: 'The ferry will not wait like a wedding car!',
  },
  'react.splash.1': {
    bn: 'রূপসায় গোসল ফ্রি, কিন্তু Life ফ্রি না!',
    en: 'Bathing in the Rupsha is free — lives are not!',
  },
  'react.splash.2': {
    bn: 'মিষ্টি বাঁচান! ওটা তো পানিতে ভেজে যাবে!',
    en: 'Save the mishti! It is definitely not waterproof!',
  },
  'react.repeated-death.1': {
    bn: 'Space চাপেন ভাই, শুধু দোয়া দিয়ে লাফ হবে না!',
    en: 'Press Space — prayers alone will not make the jump!',
  },
  'react.repeated-death.2': {
    bn: 'আবার চেষ্টা করেন। এবার গর্তের আগে লাফ দেন!',
    en: 'Try again. This time jump before the hole!',
  },
  'react.repeated-death.3': {
    bn: 'একটু ধৈর্য ধরেন, প্রো প্লেয়ার হওয়া সময়ের ব্যাপার!',
    en: 'Patience — becoming a pro takes time!',
  },
  'react.coins.1': {
    bn: 'এত কয়েন জমাচ্ছেন, ঈদের সালামি নাকি?',
    en: 'Saving all those coins for Eid salami?',
  },
  'react.big-jump.1': {
    bn: 'ভাই, এমন লাফ দিলে রিকশাওয়ালা ভাড়া চাইবে!',
    en: 'Jump like that and the rickshaw-wala will charge you extra!',
  },
  'react.first-crossing': {
    bn: 'ফেরিও ধরছেন, ডেডলাইনও ধরছেন!',
    en: 'Caught the ferry and the deadline!',
  },
  'react.pro-player': {
    bn: 'আরে ভাই, আপনি তো দেখি Pro Player!',
    en: 'Arre bhai, you are a Pro Player!',
  },
  'react.mishti-milestone': {
    bn: 'মিষ্টির ব্যাগ ভরে গেছে! মা খুশি হবে।',
    en: 'The mishti bag is filling up! Ma will be pleased.',
  },
  'react.spring-tea': {
    bn: 'এই লাফের জন্য এক কাপ চা আপনার পাওনা!',
    en: 'That jump earned you a cup of tea!',
  },

  // ---- misc
  'misc.mishti-found': { bn: 'মিষ্টি পাওয়া গেছে! একটা স্মৃতি যোগ হলো।', en: 'Mishti found! A new journey souvenir.' },
  'misc.language-set': { bn: 'ভাষা: বাংলা', en: 'Language: English' },
  'misc.progress-erased': { bn: 'সেভ মুছে ফেলা হয়েছে।', en: 'Progress erased.' },
  'misc.confirm-erase': { bn: 'আবার R চাপলে সব মুছবে', en: 'Press R again to erase everything' },
};

function detectLang(): Lang {
  try {
    if (typeof window === 'undefined') return 'bn';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    /* private mode: default below */
  }
  return 'bn';
}

let current: Lang = detectLang();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* progress persistence is optional */
  }
}

export function toggleLang(): Lang {
  setLang(current === 'bn' ? 'en' : 'bn');
  return current;
}

/** Translate a key. Unknown keys fall back to the key itself (visible in tests). */
export function t(key: string): string {
  const entry = STRINGS[key];
  if (!entry) return key;
  return entry[current];
}

/** Both languages of one key — used by the completeness test. */
export function entryFor(key: string): Entry | undefined {
  return STRINGS[key];
}

export function keys(): string[] {
  return Object.keys(STRINGS);
}

/** Localized NPC dialogue: keyed pools per NPC, English fallback from level JSON. */
const NPC_LINES: Record<string, string[]> = {
  'Mishti Didi': [
    'react.npc.didi.1',
    'react.npc.didi.2',
  ],
  'Cha Mama': ['react.npc.cha.1', 'react.npc.cha.2'],
  'Majhi Mama': ['react.npc.majhi.1', 'react.npc.majhi.2', 'react.npc.majhi.3'],
  'Ferry Dada': ['react.npc.majhi.1', 'react.npc.majhi.2'],
  Ma: ['react.npc.ma.1', 'react.npc.ma.2'],
};

Object.assign(STRINGS, {
  'react.npc.didi.1': {
    bn: 'মা বলেছে মিষ্টি নিয়ে বাড়ি ফিরতে। তুমি তো দেখি মিষ্টির দোকানেই বাসা বানাবে!',
    en: 'Ma sent you for mishti — you look ready to move into the sweet shop!',
  },
  'react.npc.didi.2': {
    bn: 'নতুন বানিয়েছি, একটা নিয়ে যাও। ঝুরি ভরে গেছে যে!',
    en: 'Fresh batch — take one. The basket is overflowing!',
  },
  'react.npc.cha.1': {
    bn: 'চা খাবেন, না ফেরি ধরবেন? দুটোই একসাথে করলে সবচেয়ে মজা!',
    en: 'Tea, or the ferry? Doing both together is the real fun!',
  },
  'react.npc.cha.2': {
    bn: 'ভাই, সামনে গর্ত। ওটা শর্টকাট না!',
    en: 'Careful, a hole ahead. It is not a shortcut!',
  },
  'react.npc.majhi.1': {
    bn: 'সোনালি বাতি মানে ওঠো, কমলা মানে ছাড়ছে!',
    en: 'Gold light means board, coral means departing!',
  },
  'react.npc.majhi.2': {
    bn: 'মিস করলেন? আরে ভাই, ঘুরে আসবে যে!',
    en: 'Missed it? Arrey, it comes back around!',
  },
  'react.npc.majhi.3': {
    bn: 'এই ফেরি আমার চায়ের চেয়েও নিয়মিত!',
    en: 'This ferry keeps better time than my tea!',
  },
  'react.npc.ma.1': {
    bn: 'এত দেরি করলি যে! মিষ্টি ঠান্ডা হয়ে গেছে নাকি?',
    en: 'So late! Is the mishti still warm?',
  },
  'react.npc.ma.2': {
    bn: 'এই তো, হয়ে গেছে! এবার হাত ধুয়ে খেতে আয়।',
    en: 'There you are! Wash up and come eat.',
  },
});

/**
 * Localized lines for an NPC: prefers the curated bilingual pool, falls back to
 * the level JSON's English lines so every NPC still talks.
 */
export function npcLines(name: string, fallback: string[]): string[] {
  const pool = NPC_LINES[name];
  if (!pool) return fallback;
  const localized = pool.map((key) => t(key));
  return localized.length > 0 ? [...localized, ...fallback.slice(0, 1)] : fallback;
}

/** Voice assets aligned with the curated pool above (fallback lines stay silent). */
const NPC_VOICES: Record<string, string[]> = {
  'Mishti Didi': ['voice-didi-1', 'voice-didi-2'],
  'Cha Mama': ['voice-cha-1', 'voice-cha-2'],
  'Majhi Mama': ['voice-majhi-1', 'voice-majhi-2', 'voice-majhi-3'],
  'Ferry Dada': ['voice-majhi-1', 'voice-majhi-2'],
  Ma: ['voice-ma-1', 'voice-ma-2'],
};

/** Voice asset for curated NPC line `poolIndex`, or undefined for fallbacks. */
export function npcVoiceFor(name: string, poolIndex: number): string | undefined {
  return NPC_VOICES[name]?.[poolIndex];
}

/** NPC label in the current language — English names from level JSON localize to Bangla. */
const NPC_NAMES: Record<string, Entry> = {
  'Mishti Didi': { bn: 'মিষ্টি দিদি', en: 'Mishti Didi' },
  'Cha Mama': { bn: 'চা মামা', en: 'Cha Mama' },
  'Majhi Mama': { bn: 'মাঝি মামা', en: 'Majhi Mama' },
  'Ferry Dada': { bn: 'ফেরি দাদা', en: 'Ferry Dada' },
  Ma: { bn: 'মা', en: 'Ma' },
};

/** Localized display name for an NPC (falls back to the raw level JSON name). */
export function npcName(name: string): string {
  return NPC_NAMES[name] ? NPC_NAMES[name][current] : name;
}
