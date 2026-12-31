# The row of neighbours

If the script came with a `plan/niche.md`, its winners already have video ids or titles. Use those and skip the search.

Otherwise search YouTube for what a viewer of this video would type, limited to videos from the last month, most viewed first. One or two searches are enough.

**bash (Mac, Linux, Git Bash)**

```bash
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
curl -sL -m 30 --compressed -A "$UA" -b "SOCS=CAI" -o search.html \
  "https://www.youtube.com/results?search_query=animated+survival+story&hl=en&gl=US&sp=CAMSBAgEEAE%3D"
perl -0777 -ne 'for $b (split /"videoRenderer":\{"videoId":"/){ next unless $b=~/^([\w-]{11})"/; $id=$1; $b=substr($b,0,6000);
 ($v)=$b=~/"viewCountText":\{"simpleText":"([^"]*)/; ($l)=$b=~/"lengthText":\{.*?"simpleText":"([^"]*)/; ($t)=$b=~/"title":\{"runs":\[\{"text":"([^"]*)/;
 print "$id | $v | $l | $t\n" }' search.html
```

**PowerShell (Windows)**

```powershell
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
curl.exe -sL -m 30 --compressed -A $ua -b "SOCS=CAI" -o search.html "https://www.youtube.com/results?search_query=animated+survival+story&hl=en&gl=US&sp=CAMSBAgEEAE%3D"
function Get-Bit($s, $p) { if ($s -match $p) { $matches[1] } else { '-' } }
$page = [IO.File]::ReadAllText("$PWD\search.html", [Text.Encoding]::UTF8)
$page -split '"videoRenderer":\{"videoId":"' | Select-Object -Skip 1 | ForEach-Object {
  $b = $_.Substring(0, [Math]::Min(6000, $_.Length))
  $b.Substring(0, 11), (Get-Bit $b '"viewCountText":\{"simpleText":"([^"]*)'), (Get-Bit $b '"lengthText":\{.*?"simpleText":"([^"]*)'),
    (Get-Bit $b '"title":\{"runs":\[\{"text":"([^"]*)') -join ' | '
}
```

Each row is: video id, views, length, title. Choose about nine long videos (4 minutes and up) from different channels, close to this video's topic and mood.

Save their pictures as `n1.jpg` to `n9.jpg` in the `thumbnails/` folder (use `curl.exe` in PowerShell):

```bash
curl -s -m 20 -o n1.jpg "https://i.ytimg.com/vi/VIDEO_ID/mqdefault.jpg"
```

Copy `templates/check-sheet.html` into the folder, render it (see `render.md`), and look at the row. The spaces for your own three stay empty for now.

These pictures belong to other people. They are here to look at, and they never go into a thumbnail or onto the channel. Delete them when the thumbnails are done.

If YouTube does not answer (no rows, a consent page, "unusual traffic"), stop after one more try. Ask the creator for a screenshot of the search page, or go on without the row and say so.
