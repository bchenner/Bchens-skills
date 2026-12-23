#!/bin/bash
# Claude Code Stop hook for macOS and Linux: a notification and a sound each time Claude ends its
# turn. Title: the project folder. Text: the Claude tab's name. It runs in the background and never
# fails the hook. Settings come from config.json beside it.
DIR="$(cd "$(dirname "$0")" && pwd)"
LOG="$DIR/notify.log"
input=$(cat)
field() { printf '%s' "$1" | sed -n "s/.*\"$2\":\"\\([^\"]*\\)\".*/\\1/p" | head -n 1; }

cwd=$(field "$input" cwd)
transcript=$(field "$input" transcript_path)
title=$(basename "${cwd:-Claude Code}")
body=""
if [ -f "$transcript" ]; then
  # A renamed tab writes customTitle, otherwise Claude Code writes aiTitle. The newest one wins.
  for key in customTitle aiTitle summary; do
    body=$(tail -c 2000000 "$transcript" | grep -o "\"$key\":\"[^\"]*\"" | tail -n 1 | sed "s/^\"$key\":\"//; s/\"\$//")
    [ -n "$body" ] && break
  done
fi
body=${body:-"Claude finished. Your turn."}

config=$(cat "$DIR/config.json" 2>/dev/null)
seconds=$(printf '%s' "$config" | sed -n 's/.*"seconds":[ ]*\([0-9]*\).*/\1/p')
seconds=${seconds:-10}
sound=$(field "$config" sound)

(
  if [ "$(uname)" = "Darwin" ]; then
    # macOS sets how long a banner stays; the seconds setting does not apply.
    esc() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }
    osascript -e "display notification \"$(esc "$body")\" with title \"$(esc "$title")\"" && echo "$(date '+%F %T') notification shown: $title / $body" >> "$LOG"
    afplay "${sound:-/System/Library/Sounds/Glass.aiff}" && echo "$(date '+%F %T') sound played" >> "$LOG"
  else
    notify-send -t $((seconds * 1000)) "$title" "$body" && echo "$(date '+%F %T') notification shown: $title / $body" >> "$LOG"
    s=${sound:-/usr/share/sounds/freedesktop/stereo/complete.oga}
    { paplay "$s" || aplay -q "$s"; } && echo "$(date '+%F %T') sound played" >> "$LOG"
  fi
) >/dev/null 2>&1 &
exit 0
