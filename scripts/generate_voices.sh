#!/usr/bin/env bash
# Bengali voice lines — natural neural voices, not robotic synthesis.
#
# Four native Bengali neural speakers, one per character family:
#   player  = bn-BD-PradeepNeural          male, Bangladesh — the hero
#   uncle   = bn-IN-BashkarNeural   -8%    male, dockside teaser
#   majhi   = bn-IN-BashkarNeural   +3%    male, brisk ferryman
#   cha     = bn-BD-PradeepNeural   -14%   male, slow tea-stall drawl
#   didi    = bn-BD-NabanitaNeural          female, sweet shop
#   ma      = bn-IN-TanishaaNeural  -12%   female, motherly warmth
#
# Every clip is loudness-normalized to the game's -16 LUFS standard,
# click-trimmed with fades, and encoded as mono 24 kHz OGG.
# Requires: edge-tts (pip install edge-tts), ffmpeg.

set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/audio"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

PLAYER="bn-BD-PradeepNeural"
UNCLE="bn-IN-BashkarNeural"
MAJHI="bn-IN-BashkarNeural"
CHA="bn-BD-PradeepNeural"
DIDI="bn-BD-NabanitaNeural"
MA="bn-IN-TanishaaNeural"

gen() { # gen <file-name> <voice> <rate> <text>
  local name="$1" voice="$2" rate="$3" text="$4"
  for attempt in 1 2 3; do
    if edge-tts --voice "$voice" --rate="$rate" --text "$text" \
        --write-media "$TMP/$name.mp3" 2>/dev/null; then
      break
    fi
    [ "$attempt" = 3 ] && { echo "FAILED: $name" >&2; exit 1; }
    sleep 2
  done
  local dur st
  dur=$(ffprobe -v error -show_entries format=duration \
        -of default=noprint_wrappers=1:nokey=1 "$TMP/$name.mp3")
  st=$(python3 -c "print(max(0, $dur - 0.06))")
  ffmpeg -y -v error -i "$TMP/$name.mp3" \
    -af "loudnorm=I=-16:TP=-1.5:LRA=9,afade=t=in:d=0.01,afade=t=out:st=${st}:d=0.06" \
    -ar 24000 -ac 1 -c:a libvorbis -qscale:a 5 "$OUT/voice-${name}.ogg"
  echo "voice-${name}.ogg  (${dur}s)"
}

# ---- the player (Pradeep) -----------------------------------------------
gen oops "$PLAYER" "+0%" "আরে ভাই, কী করেন!"
gen complete "$PLAYER" "+0%" "এই তো, হয়ে গেছে!"
gen home "$PLAYER" "-4%" "মা, আমি বাড়ি চলে এসেছি!"
gen first-crossing "$PLAYER" "+0%" "ফেরিও ধরছেন, ডেডলাইনও ধরছেন!"
gen mg-win "$PLAYER" "+0%" "ওস্তাদ! এই তো চা মাস্টার!"
gen hook "$PLAYER" "-8%" "মা বলেছে, মিষ্টি নিয়ে তাড়াতাড়ি বাড়ি ফিরিস। সমস্যা হলো, শেষ ফেরিটা আর বেশিক্ষণ থাকবে না!"

# ---- the dockside uncle (Bashkar, unhurried teasing) --------------------
gen ferry-missed "$UNCLE" "-8%" "ভাই, ফেরি ধরবেন নাকি ঘাটে বসে থিসিস লিখবেন?"
gen missed-ferry-2 "$UNCLE" "-8%" "এইটা ভার্সিটির বাস না যে ডাক দিলেই থামবে!"
gen missed-ferry-3 "$UNCLE" "-8%" "ভাই, ফেরি আপনার জন্য বিয়ের গাড়ির মতো অপেক্ষা করবে না!"
gen splash-1 "$UNCLE" "-8%" "রূপসায় গোসল ফ্রি, কিন্তু Life ফ্রি না!"
gen death-1 "$UNCLE" "-8%" "Space চাপেন ভাই, শুধু দোয়া দিয়ে লাফ হবে না!"
gen death-2 "$UNCLE" "-8%" "আবার চেষ্টা করেন। এবার গর্তের আগে লাফ দেন!"
gen death-3 "$UNCLE" "-8%" "একটু ধৈর্য ধরেন, প্রো প্লেয়ার হওয়া সময়ের ব্যাপার!"
gen coins "$UNCLE" "-8%" "এত কয়েন জমাচ্ছেন, ঈদের সালামি নাকি?"
gen big-jump "$UNCLE" "-8%" "ভাই, এমন লাফ দিলে রিকশাওয়ালা ভাড়া চাইবে!"
gen pro-player "$UNCLE" "-8%" "আরে ভাই, আপনি তো দেখি Pro Player!"

# ---- Majhi Mama / Ferry Dada (Bashkar, brisk) -----------------------------
gen ferry-leaving "$MAJHI" "+3%" "ভাই, ফেরি ছাড়বে!"
gen majhi-1 "$MAJHI" "+3%" "সোনালি বাতি মানে ওঠো, কমলা মানে ছাড়ছে!"
gen majhi-2 "$MAJHI" "+3%" "মিস করলেন? আরে ভাই, ঘুরে আসবে যে!"
gen majhi-3 "$MAJHI" "+3%" "এই ফেরি আমার চায়ের চেয়েও নিয়মিত!"

# ---- Cha Mama (Pradeep, slow tea-stall drawl) ---------------------------
gen cha-greet "$CHA" "-14%" "চা খাবেন, না ফেরি ধরবেন?"
gen spring-tea "$CHA" "-14%" "এই লাফের জন্য এক কাপ চা আপনার পাওনা!"
gen cha-1 "$CHA" "-14%" "চা খাবেন, না ফেরি ধরবেন? দুটোই একসাথে করলে সবচেয়ে মজা!"
gen cha-2 "$CHA" "-14%" "ভাই, সামনে গর্ত। ওটা শর্টকাট না!"
gen quote-1 "$CHA" "-14%" "চা পাঁচ টাকা, কিন্তু ফেরি মিস করলে টেনশন ফ্রি!"
gen quote-2 "$CHA" "-14%" "আস্তে ঢালেন, হাত পুড়বে!"
gen quote-3 "$CHA" "-14%" "এই গ্লাসটা নিয়মিত খদ্দেরদের জন্য!"
gen mg-lose "$CHA" "-14%" "চা ঠান্ডা হয়ে গেল... আরেকবার?"

# ---- Mishti Didi (Nabanita, bright) --------------------------------------
gen mishti "$DIDI" "+0%" "মিষ্টি বাঁচান!"
gen splash-2 "$DIDI" "+0%" "মিষ্টি বাঁচান! ওটা তো পানিতে ভেজে যাবে!"
gen didi-1 "$DIDI" "+0%" "মা বলেছে মিষ্টি নিয়ে বাড়ি ফিরতে। তুমি তো দেখি মিষ্টির দোকানেই বাসা বানাবে!"
gen didi-2 "$DIDI" "+0%" "নতুন বানিয়েছি, একটা নিয়ে যাও। ঝুরি ভরে গেছে যে!"
gen mishti-milestone "$DIDI" "+0%" "মিষ্টির ব্যাগ ভরে গেছে! মা খুশি হবে।"
gen mishti-found "$DIDI" "+0%" "মিষ্টি পাওয়া গেছে! একটা স্মৃতি যোগ হলো।"

# ---- Ma (Tanishaa, unhurried warmth) --------------------------------------
gen ma-1 "$MA" "-12%" "এত দেরি করলি যে! মিষ্টি ঠান্ডা হয়ে গেছে নাকি?"
gen ma-2 "$MA" "-12%" "এই তো, হয়ে গেছে! এবার হাত ধুয়ে খেতে আয়।"

echo "All Bengali neural voices regenerated."
