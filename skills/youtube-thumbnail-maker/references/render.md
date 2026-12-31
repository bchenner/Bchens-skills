# From page to picture

Chrome or Edge turns the page into a PNG without opening a window. Every Windows computer has Edge. On a Mac, use Chrome, Edge or Brave; Safari cannot do this, so if there is no other browser, ask them to install Chrome.

Use full paths. While you work, render at scale 1 (1280 x 720). For the finals, use scale 3 (3840 x 2160).

**PowerShell (Windows)**

```powershell
$dir = "C:\full\path\to\thumbnails"; $name = "thumb-1"; $scale = 1; $size = "1280,720"
$browser = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" | Where-Object { Test-Path $_ } | Select-Object -First 1
$own = "thumb-browser-$(Get-Random)"
New-Item -ItemType Directory -Force "$env:TEMP\$own" | Out-Null
[IO.File]::WriteAllText("$env:TEMP\$own\Local State", '{"password_manager":{"os_password_blank":false,"os_password_last_changed":"9000000000000000000"}}')
& $browser --headless=new --disable-gpu --no-first-run --hide-scrollbars --force-device-scale-factor=$scale --window-size=$size "--user-data-dir=$env:TEMP\$own" "--screenshot=$dir\$name.new.png" ([Uri]"$dir\$name.html").AbsoluteUri
foreach ($i in 1..120) { if (Test-Path "$dir\$name.new.png") { break }; Start-Sleep -Milliseconds 500 }
Start-Sleep 1; Move-Item "$dir\$name.new.png" "$dir\$name.png" -Force
Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$own*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
foreach ($i in 1..5) { Start-Sleep 1; Remove-Item "$env:TEMP\$own" -Recurse -Force -ErrorAction SilentlyContinue; if (-not (Test-Path "$env:TEMP\$own")) { break } }
Get-Item "$dir\$name.png" | Select-Object Name, Length
```

**bash (Mac, Linux, Git Bash)**

Save this once as `draw.sh` in the `thumbnails/` folder. Then run `bash draw.sh thumb-1` for a quick look, `bash draw.sh thumb-1 3` for the final, and `bash draw.sh check-sheet 1 1280,690` for the check sheet.

```bash
#!/bin/bash
# bash draw.sh NAME [scale] [width,height]
NAME=${1:?name}; SCALE=${2:-1}; SIZE=${3:-1280,720}
cd "$(dirname "$0")" || exit 1
DIR=$(pwd -W 2>/dev/null || pwd)
[ -f "$NAME.html" ] || { echo "No page $NAME.html here"; exit 1; }
for B in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" \
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" "/c/Program Files/Google/Chrome/Application/chrome.exe" \
  "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" "$(command -v google-chrome || command -v chromium)"; do [ -x "$B" ] && break; done
[ -x "$B" ] || { echo "No Chrome, Edge or Brave found"; exit 1; }
OWN=$(mktemp -d) || exit 1
printf '%s' '{"password_manager":{"os_password_blank":false,"os_password_last_changed":"9000000000000000000"}}' > "$OWN/Local State"
"$B" --headless=new --disable-gpu --no-first-run --hide-scrollbars --force-device-scale-factor=$SCALE --window-size=$SIZE \
  --user-data-dir="$OWN" --screenshot="$DIR/$NAME.new.png" "file:///${DIR#/}/$NAME.html" >/dev/null 2>&1 &
for i in $(seq 240); do [ -s "$NAME.new.png" ] && break; sleep 0.25; done
sleep 1; kill $! 2>/dev/null; mv -f "$NAME.new.png" "$NAME.png" && ls -l "$NAME.png"
for i in 1 2 3 4 5; do rm -rf "${OWN:?}" 2>/dev/null; [ -e "$OWN" ] || break; sleep 1; done
```

The hidden browser often stays open after the picture is saved. So both commands wait for the file, then close that one browser. Each run has its own temporary profile, so three renders can run at the same time, and the creator's own windows stay open.

**Keep the `Local State` line, before every start.** On Windows, a browser with a new profile checks once whether the computer's password is blank. Windows counts that as a wrong password, and ten of them in ten minutes lock the creator out of their own computer for a while. The line tells the browser that the check is already done.

Then open the PNG and look at it. Look at scale 1 pictures while you work, because the big ones cost a lot to read.

- **A blank or half picture:** open the page's code and look for an unclosed tag. Pictures and fonts must sit in the same folder.
- **Slow:** big blurs and noise filters take the time. Under a minute at scale 3 is normal.

## The check sheet

Copy `templates/check-sheet.html` into the `thumbnails/` folder. It shows `thumb-1.png` to `thumb-3.png` and `n1.jpg` to `n9.jpg`; missing pictures leave an empty box. Render it like a thumbnail, with the name `check-sheet`, scale 1 and the size `1280,690`.
