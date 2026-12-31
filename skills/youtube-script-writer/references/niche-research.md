# Niche research

The aim is to learn what makes people click and stay in this niche **this month**, and to turn that into stories nobody has told yet.

A big channel gets views with anything. So the measure is the **multiple**: a video's views divided by what that channel's videos normally get. A video at 10 times its channel's normal had a strong idea. That idea can work for a new channel too.

Keep it small: about four searches and a dozen channel feeds. They are public pages, read one at a time like a person would.

## 1. Search the last 30 days

Pick three or four searches a viewer would type: the topic, the format ("animated survival story"), the feeling ("true survival story alone"), a neighbour niche. Run each with the filter below. It means: videos, uploaded in the last month, most viewed first.

Save the page to a file, then read the file. The page is over a megabyte, so print only the rows.

**bash (Mac, Linux, Git Bash)**

```bash
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
curl -sL -m 30 --compressed -A "$UA" -b "SOCS=CAI" -o search1.html \
  "https://www.youtube.com/results?search_query=animated+survival+story&hl=en&gl=US&sp=CAMSBAgEEAE%3D"
perl -0777 -ne 'for $b (split /"videoRenderer":\{"videoId":"/){ next unless $b=~/^([\w-]{11})"/; $id=$1; $b=substr($b,0,6000);
 ($v)=$b=~/"viewCountText":\{"simpleText":"([^"]*)/; ($a)=$b=~/"publishedTimeText":\{"simpleText":"([^"]*)/; ($l)=$b=~/"lengthText":\{.*?"simpleText":"([^"]*)/;
 ($c)=$b=~/"browseId":"(UC[\w-]+)/; ($n)=$b=~/"longBylineText":\{"runs":\[\{"text":"([^"]*)/; ($t)=$b=~/"title":\{"runs":\[\{"text":"([^"]*)/;
 print "$id | $v | $a | $l | $c | $n | $t\n" }' search1.html
```

**PowerShell (Windows)**

```powershell
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
curl.exe -sL -m 30 --compressed -A $ua -b "SOCS=CAI" -o search1.html "https://www.youtube.com/results?search_query=animated+survival+story&hl=en&gl=US&sp=CAMSBAgEEAE%3D"
function Get-Bit($s, $p) { if ($s -match $p) { $matches[1] } else { '-' } }
$page = [IO.File]::ReadAllText("$PWD\search1.html", [Text.Encoding]::UTF8)
$page -split '"videoRenderer":\{"videoId":"' | Select-Object -Skip 1 | ForEach-Object {
  $b = $_.Substring(0, [Math]::Min(6000, $_.Length))
  $b.Substring(0, 11), (Get-Bit $b '"viewCountText":\{"simpleText":"([^"]*)'), (Get-Bit $b '"publishedTimeText":\{"simpleText":"([^"]*)'),
    (Get-Bit $b '"lengthText":\{.*?"simpleText":"([^"]*)'), (Get-Bit $b '"browseId":"(UC[\w-]+)'),
    (Get-Bit $b '"longBylineText":\{"runs":\[\{"text":"([^"]*)'), (Get-Bit $b '"title":\{"runs":\[\{"text":"([^"]*)') -join ' | '
}
```

Each row is: video id, views, age, length, channel id, channel name, title. Leave `hl=en` alone, because the patterns look for English labels. Change `gl` when their viewers are in another country.

Drop rows under about 4 minutes, streams and replays, and videos in a language their viewers do not speak.

## 2. Find each channel's normal

For the 10 to 12 best rows, one feed per channel. It lists the channel's last 15 uploads with their views and dates.

**bash**

```bash
curl -s -m 20 -o feed.xml "https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID"
perl -0777 -ne 'while(/<entry>(.*?)<\/entry>/gs){ $e=$1; ($t)=$e=~/<title>(.*?)</; ($d)=$e=~/<published>(.{10})/; ($v)=$e=~/views="(\d+)"/; print $e=~m{/shorts/}?"short":"long"," | $d | $v | $t\n" }' feed.xml
```

**PowerShell**

```powershell
curl.exe -s -m 20 -o feed.xml "https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID"
[regex]::Matches([IO.File]::ReadAllText("$PWD\feed.xml", [Text.Encoding]::UTF8), '(?s)<entry>.*?</entry>') | ForEach-Object {
  $e = $_.Value; $kind = if ($e -match '/shorts/') { 'short' } else { 'long' }
  $t = if ($e -match '<title>(.*?)<') { $matches[1] }; $d = if ($e -match '<published>(.{10})') { $matches[1] }; $v = if ($e -match 'views="(\d+)"') { $matches[1] }
  "$kind | $d | $v | $t"
}
```

The channel's normal is the **median views of its other long videos** in the feed. The multiple is the video's views divided by that.

- 3 or more counts as beating the channel. 10 or more is strong.
- Fewer than five other long videos: the normal is a guess, so say so.
- The feed's date is exact. Keep only videos published in the last 30 days.
- A video a few days old is still growing, so its multiple will rise.

If fewer than three videos pass, say that the niche was quiet this month and show the few that did. Try one or two neighbour searches before you give up. Do not fill the list with older videos or fame.

## 3. Read what the winners share

Look past the topic words. For each winner write what it **promises**: who is in trouble, where, what the clock is, what is strange about it. Then find what the winners have in common that the weak videos in the same search lack. That is the lesson. "Shelter in an odd place, for a fixed number of days" is a lesson. "Zombies are popular" is a topic.

## 4. Five suggestions (broad topic only)

Each suggestion is a new story that uses a lesson. The idea is what you learned from; the people, place, events and title are your own. A true story is checked first: search the web and make sure it happened and has sources.

Show them like this, best first, and say which one you would make:

> **1. The lamp in the ice hut** (invented)
> A radio operator has fuel for nine nights, and the plane comes in fourteen.
> *Why now:* "<title>" by <channel>, 1.7M views in 9 days, 6 times its normal. A fixed number of days in an odd shelter also carried two others this month.
> *Watch out:* one person in one room, so the pictures need variety.

Give the numbers you measured. Where a number is a guess, say so.

Save the rows, the multiples and the lessons in `plan/niche.md`, with today's date.

## When the page does not open

No rows, a consent page or an "unusual traffic" page means YouTube is not answering this computer. Try once more after a minute, then stop. Use web search for what is known about the niche, and ask the creator to open YouTube, search, filter by "This month", and paste the titles, channels and views they see. Say in the suggestions that you could not measure the multiples.
