# TikTok

Read from TikTok's own pages on 2026-12-31 (links at the end). TikTok changes its pages and rules often: when the screen says something else, the screen wins, and when a rule matters, open the link.

**Not run on a real account yet.** The names below come from TikTok's help pages, and the steps were tried on the practice page only. Work by what a control does, and write down here what you find on the first real run.

## The questions

Ask when you are not sure. Show the answers with the plan.

**AI-generated content** (`aiContent`, reason in `aiReason`). TikTok requires the label for realistic pictures, sound or video made or changed by AI, and asks for it on everything that is fully or mostly made by AI.

| Yes | No |
|---|---|
| AI people, places or events that look real | AI only for the script, ideas or captions |
| A real voice or face made by AI | Colour, cut, sharpening, sound repair |
| A video fully made by AI, also a drawn one | A normal filmed video. Labelling it as AI breaks the rules too |

Most video from PatchWork is a Yes. TikTok also adds the label by itself for files that carry C2PA data, and that one cannot be removed. Not allowed, with a label or without: the likeness of anyone under 18, of a private person who did not agree, or of a public figure who seems to endorse something. Such a video: stop and ask.

**Branded content** (`paidPromotion`). Yes when somebody else pays or gives something for the video. Then "Disclose post content" > "Branded content". TikTok does not allow "Only you" for these, so they cannot be the first upload.

**Your brand** (`ownBrand`). Yes when the video promotes the person's own business or product. Then "Disclose post content" > "Your brand". A video can be both.

## Upload

`https://www.tiktok.com/tiktokstudio/upload`. Signed out, it goes to the login page. The account's @username must be the plan's: look at it before the first upload.

1. **Select video**, then set the file (the hidden `input[type=file]`). One at a time.
2. **Description:** TikTok can fill in the file name. Replace it with `caption`. The editor may open a list of hashtags or names while you type: read the text back, and close the list with Escape if it covers something. Judge blank lines from a picture; `innerText` can count them twice.
3. **Cover:** upload `thumbnail` if there is one.
4. **Who can watch this video.** Set it yourself every time: it can start on Everyone, or on what the last video had.

   | `uploadAs` | Choose |
   |---|---|
   | `private` | Only you |
   | `friends` | Friends |
   | `public`, `scheduled` | Everyone |

5. **When to post:** Now, or Schedule with date and time. TikTok does not schedule a video that is "Only you". Read which time zone the page uses, and compare it with the plan's `timezone`. If the page does not offer the exact minute, do not round it: ask.
6. **Show more:** the AI switch and "Disclose post content". Set all three answers. Leave comments, Duet and the other switches as they are, unless the person asked.
7. A copyright check may run on this page. A finding: stop, and tell the person what it says.
8. Wait until the upload has finished. **Read every field back and look at a picture of the page.** Then Post or Schedule, as a click of its own.

**Change a video that is already there:**
- who can watch it: the privacy menu on its row under Posts;
- a scheduled one: help says it must be deleted and posted again to change the text or the time;
- from "Only you" to scheduled: not possible, so `next` says `replace`. Delete that one video, look that it is gone, `removed`, and upload it again. The approval question tells the person this before they say yes.

## Check that it landed

1. **Posts** in TikTok Studio's menu: the text, the privacy or the date and time, and no note about a restriction. A new video can be "under review" for a while: say so, and look again later.
2. Open the video: right picture, cover, and the AI label when the answer was Yes.
3. Public: open its link signed out (T3 Code: a new tab with `profileId: "incognito"`). TikTok may show a login window over it; the @username and text behind it are enough.
4. `done` with what you saw. "Only you" and scheduled videos have no public link: `--url` can stay out. Add it when the video is live.

## When it goes wrong

| You see | Do |
|---|---|
| Captcha, "unusual activity", a warning or a violation | Stop. The person handles it. Do not solve a captcha |
| Login does not work in this browser | Do not work around it. Use the next browser on the list in SKILL.md |
| No Schedule choice | It can be missing for "Only you", or for this account. Do not post now instead: ask |
| "Too many posts", or the button stays grey | Stop, and tell the person what the page says |
| The video is up without the AI label | Look for the switch in its edit page. Not there: ask, then delete it and post again |

## Numbers

Up to 60 minutes and 30 GB in the browser. MP4 is the safe choice, 9:16, 1080p or more. Caption: the API documents say 2,200 characters, the page may take more, so look at its counter. Schedule from 15 minutes to 30 days ahead (an older help page says 10 days).

Videos that are copied or made of other people's material do not get into the For You feed.

## The official API

The Content Posting API is the way TikTok gives to software. For one person who posts to their own account it is **rarely the better choice**:

- an app without TikTok's audit can only post as "Only you", for 5 users a day at most, to accounts that are set to private;
- the audit is not open to apps that are only for private or internal use;
- it has no scheduling. The app has to be running at the right time.

With an audit: about 15 posts a day for each creator, AI label (`is_aigc`), branded content (`brand_content_toggle`) and own brand (`brand_organic_toggle`). For steady posting with nobody watching, a scheduling service that passed the audit is the allowed way.

## Sources

- [TikTok Studio on the web](https://www.tiktok.com/creator-academy/en/article/tool-web-creation-intro), [scheduled posts](https://seller-us.tiktok.com/university/essay?knowledge_id=1929072592013111)
- [AI-generated content](https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content), [integrity rules](https://www.tiktok.com/community-guidelines/en/integrity-authenticity) (released August 25, 2026)
- [Terms of Service, US](https://www.tiktok.com/legal/page/us/terms-of-service/en) (July 15, 2026)
- API: [posting rules](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
