#!/usr/bin/env bash
# Renders the soundtrack with blood-sound, then packs it for the browser.
#   music/make.sh [track ...]     default: every track
# Needs a blood-sound checkout (BLOOD_SOUND) at the commit below and Blood 0.0.30 (BLOOD_BIN).
# The game itself stays on its own Blood version. Nothing is played out loud.
set -euo pipefail
PINNED=08252eeba300ee7f28e071becc84c41cd6fcee59
HERE="$(cd "$(dirname "$0")" && pwd)"
: "${BLOOD_SOUND:?path to a blood-sound checkout}" "${BLOOD_BIN:?path to Blood 0.0.30}"
[ "$(git -C "$BLOOD_SOUND" rev-parse HEAD)" = "$PINNED" ] || echo "warning: blood-sound is not at $PINNED" >&2
OUT="$HERE/out"
mkdir -p "$OUT" "$HERE/../web/music" "$BLOOD_SOUND/examples/scores/pipe"
rsync -a --delete "$HERE/score/" "$BLOOD_SOUND/examples/scores/pipe/"
(cd "$BLOOD_SOUND" && "$BLOOD_BIN" build sounds_examples.pipe_main.main -o "$OUT/pipe_main")
TRACKS=("$@"); [ $# -gt 0 ] || TRACKS=(last_runner)
pids=()
for t in "${TRACKS[@]}"; do "$OUT/pipe_main" "$t" "$OUT" & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
for t in "${TRACKS[@]}"; do
  for layer in low mid high; do
    afconvert -f m4af -d aac -b 128000 "$OUT/$t-$layer.wav" "$HERE/../web/music/$t-$layer.m4a" &
  done
  afconvert -f m4af -d aac -b 192000 "$OUT/$t-demo.wav" "$OUT/$t-demo.m4a" &
done
wait
