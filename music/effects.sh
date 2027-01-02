#!/usr/bin/env bash
# Renders the sound effects with blood-sound, then packs them for the browser.
# See make.sh for what it needs, and run that first: the staged fight plays over the music.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
: "${BLOOD_SOUND:?path to a blood-sound checkout}" "${BLOOD_BIN:?path to Blood 0.0.30}"
OUT="$HERE/out"
mkdir -p "$OUT" "$BLOOD_SOUND/examples/scores/pipe"
rsync -a --delete "$HERE/score/" "$BLOOD_SOUND/examples/scores/pipe/"
(cd "$BLOOD_SOUND" && "$BLOOD_BIN" build sounds_examples.pipe_effects_main.main -o "$OUT/pipe_effects_main")
"$OUT/pipe_effects_main" "$OUT"
# FLAC, because a browser decodes it without adding silence in front, so the start times stay true.
afconvert -f flac -d flac@44100 "$OUT/effects.wav" "$HERE/../web/effects.flac"
install -m 644 "$OUT/effects.json" "$HERE/../web/effects.json"
afconvert -f m4af -d aac -b 192000 "$OUT/effects-fight.wav" "$OUT/effects-fight.m4a"
