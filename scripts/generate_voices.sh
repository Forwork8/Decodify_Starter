#!/usr/bin/env bash
# Regenerates the seven Bengali voice lines with espeak-ng.
#
# Why espeak-ng: the game's voices must speak actual Bangla. espeak-ng ships a
# Bengali phoneme table whose pronunciations were verified against the
# intended text via `espeak-ng -v bn -q --ipa` (aspirates ভ/ছ/খ/ধ, the
# retroflex ড়, and the nasalization in বাঁচান all come out correct). The
# neural voices available to this project either spell out the Bengali
# letters or mangle them into foreign phonemes; espeak-ng is the only
# generator here that speaks genuine Bengali.
#
# Each line gets a character voice (male/female variants, per-line pitch and
# speed) plus light game-flavoured processing: a high-pass to remove rumble,
# a presence lift, a hint of room echo, fades, and loudness normalization.
#
# Requires: espeak-ng, ffmpeg. Output: public/audio/voice-*.ogg

set -euo pipefail
cd "$(dirname "$0")/.."
OUT=public/audio
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

gen() {
  local name="$1" voice="$2" pitch="$3" speed="$4" text="$5"
  espeak-ng -v "$voice" -p "$pitch" -s "$speed" -w "$TMP/${name}_raw.wav" "$text"
  local dur
  dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$TMP/${name}_raw.wav")
  local st
  st=$(python3 -c "print(max(0, $dur - 0.07))")
  ffmpeg -y -v error -i "$TMP/${name}_raw.wav" \
    -af "highpass=f=110,equalizer=f=2800:t=q:w=1.2:g=2,aecho=0.65:0.28:22|33:0.18|0.11,afade=t=in:d=0.006,afade=t=out:st=${st}:d=0.07,loudnorm=I=-16:TP=-1.5:LRA=9" \
    -ar 24000 -ac 1 "$TMP/${name}.wav"
  ffmpeg -y -v error -i "$TMP/${name}.wav" -c:a libvorbis -qscale:a 3 "$OUT/voice-${name}.ogg"
  echo "voice-${name}.ogg  ($(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$OUT/voice-${name}.ogg")s)"
}

# Ferry Dada — deep, unhurried announcement voice.
gen ferry-leaving "bn+m3" 30 138 "ভাই, ফেরি ছাড়বে!"
# The player — a young, quick yelp.
gen oops "bn" 60 158 "আরে ভাই, কী করেন!"
# Cha Mama — warm middle-aged tea vendor.
gen cha-greet "bn+m2" 42 144 "চা খাবেন, না ফেরি ধরবেন?"
# Mishti Didi — bright female voice.
gen mishti "bn+f3" 70 150 "মিষ্টি বাঁচান!"
# The player — satisfied exclamation.
gen complete "bn" 54 150 "এই তো, হয়ে গেছে!"
# The player — calling home, slower and softer.
gen home "bn" 52 134 "মা, আমি বাড়ি চলে এসেছি!"
# A dockside uncle — the famous teasing line.
gen ferry-missed "bn+m5" 34 142 "ভাই, ফেরি ধরবেন নাকি ঘাটে বসে থিসিস লিখবেন?"

# ---- every reaction line speaks (contextual humor variants)
gen missed-ferry-2 "bn+m5" 34 142 "এইটা ভার্সিটির বাস না যে ডাক দিলেই থামবে!"
gen missed-ferry-3 "bn+m5" 34 142 "ভাই, ফেরি আপনার জন্য বিয়ের গাড়ির মতো অপেক্ষা করবে না!"
gen splash-1 "bn+m5" 36 146 "রূপসায় গোসল ফ্রি, কিন্তু Life ফ্রি না!"
gen splash-2 "bn+f3" 66 152 "মিষ্টি বাঁচান! ওটা তো পানিতে ভেজে যাবে!"
gen death-1 "bn+m5" 34 144 "Space চাপেন ভাই, শুধু দোয়া দিয়ে লাফ হবে না!"
gen death-2 "bn+m5" 34 144 "আবার চেষ্টা করেন। এবার গর্তের আগে লাফ দেন!"
gen death-3 "bn+m5" 34 140 "একটু ধৈর্য ধরেন, প্রো প্লেয়ার হওয়া সময়ের ব্যাপার!"
gen coins "bn+m5" 36 144 "এত কয়েন জমাচ্ছেন, ঈদের সালামি নাকি?"
gen big-jump "bn+m5" 34 146 "ভাই, এমন লাফ দিলে রিকশাওয়ালা ভাড়া চাইবে!"
gen first-crossing "bn" 54 148 "ফেরিও ধরছেন, ডেডলাইনও ধরছেন!"
gen pro-player "bn+m5" 36 146 "আরে ভাই, আপনি তো দেখি Pro Player!"
gen mishti-milestone "bn+f3" 68 148 "মিষ্টির ব্যাগ ভরে গেছে! মা খুশি হবে।"
gen spring-tea "bn+m2" 42 144 "এই লাফের জন্য এক কাপ চা আপনার পাওনা!"

# ---- NPC dialogue pools (curated lines from src/systems/Locale.ts)
gen didi-1 "bn+f3" 68 148 "মা বলেছে মিষ্টি নিয়ে বাড়ি ফিরতে। তুমি তো দেখি মিষ্টির দোকানেই বাসা বানাবে!"
gen didi-2 "bn+f3" 66 150 "নতুন বানিয়েছি, একটা নিয়ে যাও। ঝুরি ভরে গেছে যে!"
gen cha-1 "bn+m2" 42 144 "চা খাবেন, না ফেরি ধরবেন? দুটোই একসাথে করলে সবচেয়ে মজা!"
gen cha-2 "bn+m2" 40 142 "ভাই, সামনে গর্ত। ওটা শর্টকাট না!"
gen majhi-1 "bn+m3" 30 138 "সোনালি বাতি মানে ওঠো, কমলা মানে ছাড়ছে!"
gen majhi-2 "bn+m3" 32 140 "মিস করলেন? আরে ভাই, ঘুরে আসবে যে!"
gen majhi-3 "bn+m3" 32 140 "এই ফেরি আমার চায়ের চেয়েও নিয়মিত!"
gen ma-1 "bn+f2" 58 134 "এত দেরি করলি যে! মিষ্টি ঠান্ডা হয়ে গেছে নাকি?"
gen ma-2 "bn+f2" 56 134 "এই তো, হয়ে গেছে! এবার হাত ধুয়ে খেতে আয়।"

# ---- Cha Challenge minigame
gen quote-1 "bn+m2" 42 144 "চা পাঁচ টাকা, কিন্তু ফেরি মিস করলে টেনশন ফ্রি!"
gen quote-2 "bn+m2" 44 142 "আস্তে ঢালেন, হাত পুড়বে!"
gen quote-3 "bn+m2" 42 142 "এই গ্লাসটা নিয়মিত খদ্দেরদের জন্য!"
gen mg-win "bn" 56 152 "ওস্তাদ! এই তো চা মাস্টার!"
gen mg-lose "bn+m2" 40 138 "চা ঠান্ডা হয়ে গেল... আরেকবার?"

# ---- narration
# The player — the opening mission briefing, told at a storytelling pace.
gen hook "bn" 50 130 "মা বলেছে, মিষ্টি নিয়ে তাড়াতাড়ি বাড়ি ফিরিস। সমস্যা হলো, শেষ ফেরিটা আর বেশিক্ষণ থাকবে না!"
# Mishti Didi — souvenir pickup narration.
gen mishti-found "bn+f3" 68 148 "মিষ্টি পাওয়া গেছে! একটা স্মৃতি যোগ হলো।"

echo "All Bengali voices regenerated."
