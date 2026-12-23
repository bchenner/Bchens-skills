# Creator Scanner

A Claude Code skill (and standalone CLI) that scans a TikTok or Instagram creator
account, pulls their most-viral clips from the last N days, and prepares them for
analysis — frames + transcript + a structured card per video.

Point it at an account and it will:

1. List the account's videos (yt-dlp for TikTok, the ScrapeCreators API for Instagram)
2. Filter to the last N days and a minimum view count
3. Download the top N by views
4. Extract **prehook** frames (first 5s at 2fps → 10 frames) and **body** frames (~12 across the clip)
5. Transcribe the audio with Whisper
6. Write a per-video analysis card + a per-creator profile index

The result is a folder you (or an agent) can read to reverse-engineer what makes the
clips work: the scroll-stopper, the opening line, the video type, the B-roll pattern.

## Install

Requirements (system installs, must be on your `PATH`):

- [`yt-dlp`](https://github.com/yt-dlp/yt-dlp)
- [`ffmpeg`](https://ffmpeg.org/) / `ffprobe`
- [`whisper`](https://github.com/openai/whisper) (`pip install -U openai-whisper`)
- `requests` (`pip install requests`) — only for Instagram

```bash
npx skills add bchenner/Bchens-skills --skill creator-scanner --global
```

Then run `/creator-scanner @username` in Claude Code.

## Usage

```bash
python scripts/scan.py @username --platform tiktok --min-views 100000 --max-videos 5 --days 30
```

```bash
# Instagram (needs a ScrapeCreators API key — see Configuration)
python scripts/scan.py @username --platform instagram --min-views 100000 --max-videos 3 --days 30
```

| Flag | Default | Meaning |
|---|---|---|
| `--platform` | `auto` (→ tiktok) | `tiktok` \| `instagram` |
| `--min-views` | `100000` | Ignore clips below this view count |
| `--max-videos` | `5` | Download at most this many (top by views) |
| `--days` | `30` | Only clips from the last N days |
| `--skip-download` | off | List/rank only, no download or frames |
| `--skip-transcribe` | off | Download + frames, no Whisper pass |

## Configuration

Everything is optional — sensible defaults are used. Override with environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `CREATOR_SCANNER_OUT` | system temp `/video-analysis` | Where scans, frames, transcripts go |
| `CREATOR_SCANNER_LIBRARY` | `<out>/creator-library` | Where per-creator profile cards accumulate |
| `CREATOR_SCANNER_SECRETS` | — | Directory holding `api-keys.env` |
| `FFMPEG_DIR` | — | Directory of `ffmpeg`/`ffprobe` if not already on `PATH` |
| `SCRAPECREATORS_API_KEY` | — | Instagram key (overrides the file lookup) |

**Instagram key.** Instagram scanning uses the [ScrapeCreators](https://scrapecreators.com)
API (each call costs credits; the tool prints `credits_remaining`). Provide the key
either as the `SCRAPECREATORS_API_KEY` env var, or in an `api-keys.env` file:

```
SCRAPECREATORS_API_KEY=sk_...
```

searched (first hit wins) in `$CREATOR_SCANNER_SECRETS/`, then `~/.creator-scanner/`,
then `.sensitive/` next to the repo. TikTok scanning needs no key.

## Output

```
<CREATOR_SCANNER_OUT>/scan-{username}/
  {username}_01.mp4
  {username}_01.txt              — Whisper transcript
  {username}_01_card.json        — views, date, caption, url + analysis stub
  frames/{username}_01/
    prehook_01.jpg … prehook_10.jpg
    frame_001.jpg … frame_NNN.jpg
  scan-summary.json

<CREATOR_SCANNER_LIBRARY>/{username}/profile.json
```

The card's `analysis` block ships as `PENDING` stubs — read the prehook frames and the
transcript's first line to fill them in (that's the point: cheap, structured raw
material for a human or an agent to analyze).

## License

MIT
