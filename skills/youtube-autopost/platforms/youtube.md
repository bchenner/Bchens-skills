# YouTube

Read from YouTube's own pages on 2026-12-31 (links at the end). YouTube changes its pages and rules often: when the screen says something else, the screen wins, and when a rule matters, open the link.

**Not yet run on a real channel.** The browser steps were tested on this skill's practice page and up to Google's sign-in page. Button names below come from YouTube's Help, and Studio may show others, or another language. Work by what a control does.

## The three questions

Ask when you are not sure. Show the answers with the plan.

**Made for kids** (`madeForKids`). YouTube requires an answer for each video, in every country. Yes when children are the main audience, or the video is aimed at them with its characters, songs, games, toys or stories. A video that is only safe for everyone, or a general audience video, is No. A wrong answer can have legal consequences, so cartoons, toys, nursery songs and child actors always go to the person.

**AI use** (`aiContent`, reason in `aiReason`). Yes when AI made or changed something that **looks real**: a real person says or does what they did not, a real event or place is changed, a realistic scene never happened. Also yes for AI-made music that is the main point of the video.

| Yes | No |
|---|---|
| AI people, rooms or places that look filmed | Cartoon or clearly unreal AI video |
| A real person's face or voice, made by AI | Their own cloned voice as the voice-over |
| AI-made music | AI only for the script, ideas, title, thumbnail or captions |
| Extra AI footage of a real place | Colour, blur, sharpening, upscaling, sound repair |

Most realistic video from PatchWork is a Yes. The label alone does not limit the audience or the earnings. Hiding it can lead to a forced label, removal, or losing monetization. YouTube also adds the label by itself for files that carry C2PA data, and that one cannot be removed.

**Paid promotion** (`paidPromotion`). Yes for a sponsor, an endorsement, or another business relationship with what the video shows. Affiliate links and free products: ask.

## Upload

What worked with T3 Code's tools on the practice page:

- **Files:** `preview_act` `upload` with the locator of the file input, for example `input[type=file]`. It works when the input is hidden, and 300 MB went through at once. More than one input on the page: narrow it with `[accept*="video"]` or `[accept*="image"]`. If a click opens a picker instead, `preview_status` shows it and `upload` with only `paths` answers it.
- **Text:** `type` with `clear: true`. YouTube fills the title with the file name.
- **Yes and No:** the word appears in more than one question. Take the exact `aria-ref` from a new snapshot, or stay inside the question: `role=radiogroup[name="AI use"] >> role=radio[name="Yes"]`. Then look at the picture.
- **Waiting:** `preview_wait_for` with `locator: "text=…"`. Its `text` option does not see into parts of the page that sites like this build with shadow roots.
- **Reading back:** a snapshot can leave out text in editable boxes. Use a snapshot with the image.

Steps:

1. **CREATE > Upload videos**, then set the file. One file at a time, although Studio takes 15.
2. **Details:** title, description, thumbnail (needs phone verification), audience (made for kids). **Show more:** paid promotion, AI use (Help also calls it "Altered content"), tags. Do not use "Reuse details": it copies old answers.
3. **Look at a picture of the page** and compare every field with the plan, above all the three answers.
4. **Next** through video elements and checks. A copyright finding: leave the video private, stop, and tell the person what it says.
5. **Visibility.** Choose it yourself every time: for adults YouTube's default is **public**.
   - Private, unlisted or public: Save or publish.
   - Scheduled: the Schedule card, then date, time and time zone. Read the zone on the page and compare it with the plan's `timezone`. If the exact time is not accepted, do not round it: ask.
   - Premiere stays off unless they asked for it.
6. Copy the video link. Save.
7. **Stay on the page until the upload itself has finished** (processing may go on). Leaving early breaks it. For a big file, look every few minutes.

Closed the window too early? YouTube keeps the video as private on the Content page.

**Change a video that is already there:** Content, then
- the visibility only: the arrows under "Visibility" on its row, choose, Save. For a new publish time, open the same menu and use Schedule;
- the title, description, thumbnail, tags or the three answers: click the video's title, change them, Save. The visibility box is on that page too.

## Check that it landed

1. Content page: the title, the visibility, the date and time, and no restriction or copyright note on the row.
2. The link opens the right video. Its details page (click the title) has the tags, the thumbnail and the three answers from the plan: the Content page does not show them, and `plan.mjs` cannot see them.
3. Public or unlisted: open the link signed out (T3 Code: a new tab with `profileId: "incognito"`). It must play. Private and scheduled videos only show for the owner, so the Content page is the proof.
4. `done` with what you saw. Low quality in the first hour is normal: HD and 4K take longer.

## When it goes wrong

| You see | Do |
|---|---|
| Google does not let them sign in ("browser or app may not be secure") | Google can refuse browsers inside another app or under automation. Do not work around it. Use the next browser on the list in SKILL.md |
| Signed out in the middle | Ask them to sign in again, then `next` |
| Daily upload limit | Stop. Wait 24 hours, or the person verifies their identity for a higher limit. Never use a second channel to get around it |
| Daily custom thumbnail limit | Upload without it, say so, add it after 24 hours |
| No long videos or thumbnails | Studio > Settings > Channel > Feature eligibility. The person verifies their phone |
| A scheduled video did not go public | A Community Guidelines strike keeps it private. Tell the person |
| Captcha, warning, strike, "unusual activity" | Stop. The person handles it |

## Numbers

Title 100 characters. Description 5,000. No `<` or `>`. Tags 500 together. Video up to 256 GB or 12 hours, over 15 minutes only with a verified phone. Thumbnail JPG or PNG up to 50 MB, 3840 x 2160 recommended (2160 x 3840 for Shorts), 640 or more on the long side. A Short is square or vertical and up to 3 minutes. The date under a video is in Pacific time.

## The official API

The YouTube Data API (`videos.insert`) is the way YouTube gives to software. It is better for posting with nobody watching, for many videos or channels, and for a channel they cannot risk.

- **It can** upload up to 256 GB, set private, unlisted or public, schedule (`status.publishAt`, private until then), answer made for kids (`status.selfDeclaredMadeForKids`), AI use (`status.containsSyntheticMedia`) and paid promotion (`paidProductPlacementDetails.hasPaidProductPlacement`), and set a thumbnail (`thumbnails.set`).
- **Limits:** 100 uploads a day for each Google Cloud project without an audit. The channel's own daily limit still counts.
- **New since 2026-11-02:** uploads from a project without an audit are no longer locked to private. Older guides, and one YouTube Help page, still say they are.
- **Careful:** without `privacyStatus` the video is **public**. Always send it.
- **It needs** a Google Cloud project with the API turned on, an OAuth client, and one sign-in by the person. While the consent screen is in "Testing", that sign-in ends after 7 days.

The spam, AI and kids rules are the same on both ways.

## Sources

- [Upload videos](https://support.google.com/youtube/answer/57407?co=GENIE.Platform%3DDesktop), [Shorts](https://support.google.com/youtube/answer/12779649), [longer than 15 minutes](https://support.google.com/youtube/answer/71673), [schedule](https://support.google.com/youtube/answer/1270709), [thumbnails](https://support.google.com/youtube/answer/72431), [tags](https://support.google.com/youtube/answer/146402), [features and daily limits](https://support.google.com/youtube/answer/9890437)
- [AI use](https://support.google.com/youtube/answer/14328491), [made for kids](https://support.google.com/youtube/answer/9528076), [paid promotion](https://support.google.com/youtube/answer/154235), [spam policy](https://support.google.com/youtube/answer/2801973)
- [Terms of Service](https://www.youtube.com/t/terms) (dated January 5, 2022; "Permissions and Restrictions"), [browsers Google lets sign in](https://support.google.com/accounts/answer/7675428)
- API: [videos.insert](https://developers.google.com/youtube/v3/docs/videos/insert), [video fields](https://developers.google.com/youtube/v3/docs/videos), [quota and audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits), [changes](https://developers.google.com/youtube/data/revision_history), [OAuth sign-in length](https://developers.google.com/identity/protocols/oauth2)
