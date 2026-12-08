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

echo "All Bengali voices regenerated."
