# Instagram and Facebook

Both go through **Meta Business Suite** (`https://business.facebook.com`), Meta's own tool for posting and scheduling. Read from Meta's own pages on 2026-12-31 (links at the end). Meta changes its pages and rules often: when the screen says something else, the screen wins, and when a rule matters, open the link.

**Not run on a real account yet.** The names below come from Meta's help pages, and the steps were tried on the practice page only. Work by what a control does, and write down here what you find on the first real run.

**One plan is one account.** `instagram` and `facebook` are two plans, also when both accounts are in the same Business Suite. `copy` makes the second from the first.

## What the account needs

- **Instagram:** a professional account (business or creator), connected in Business Suite. A personal account: the person switches it in the app's settings, which is free. Do not switch it for them.
- **Facebook:** a Page, with full control or permission for content. Not a personal profile.

Neither has a private post. So the first upload is a **draft**, and the person looks at it in Business Suite.

## The questions

Ask when you are not sure. Show the answers with the plan.

**AI label** (`aiContent`, reason in `aiReason`). Meta requires it for video or pictures that **look like a photo or film** and were made or changed by AI, and for realistic AI sound.

| Yes | No |
|---|---|
| AI people, rooms or places that look filmed | Cartoon or clearly unreal video |
| Realistic speech or singing made by AI | AI only for the script, ideas or captions |
| A real event or person, changed by AI | Colour, cut, sharpening, small repairs |

Most realistic video from PatchWork is a Yes. Since December 2, 2026 Meta does not recommend a video that should have the label and does not, and when it happens again, the whole account can lose reach. Meta also adds the label by itself when the file's data says AI.

An account that **regularly shows an AI person** needs a label on the account as well: "AI-generated profile" on Instagram, "AI-generated Page" on Facebook. If the videos look like that, tell the person. They set it, not you.

**Paid partnership** (`paidPromotion`). Yes when a brand pays or gives something for the video. Meta requires the paid partnership label. Instagram's help says it is set in the app, so it may be missing in Business Suite. Not there: leave the video as a draft, and the person adds the label in the app.

## Upload

1. **Check the account.** One sign-in can hold several business portfolios and Pages. The Page or @username next to "Post to" must be the plan's.
2. **Create reel.** All Facebook videos are reels now, at any length.
3. **Post to: tick only the plan's account.** With both connected, Business Suite ticks **both**. Read back what is ticked, and look again before the last click.
4. **Add video**, then set the file (the hidden `input[type=file]`; when a picker opens, `upload` with only `paths` answers it). **Thumbnail:** upload `thumbnail` if there is one.
5. **Reel details:** the text is `caption`. Read it back. Judge blank lines from a picture; `innerText` can count them twice.
6. **AI label:** on when the answer is Yes. Look for it in the details and under more options. Answer Yes and no switch anywhere: save as a draft and tell the person. Never post without it.
7. **Next**, then what `uploadAs` says:

   | `uploadAs` | Choose |
   |---|---|
   | `draft` | Save as draft |
   | `scheduled` | Schedule, then date and time |
   | `public` | Share now |

   Read which time zone the page uses, and compare it with the plan's `timezone`. If the exact time is not accepted, do not round it: ask.
8. Wait until the upload has finished. **Read every field back and look at a picture of the page.** Then Save, Schedule or Share, as a click of its own.

**Change a video that is already there:** Content > Posts & reels > the tab Drafts, Scheduled or Published > the three dots > Manage post: Edit, Reschedule, Move to drafts, Delete. The video file of an Instagram reel cannot be changed there: delete the draft and upload again. A published post cannot become a draft.

## Check that it landed

1. **Content > Posts & reels**, the right tab: the text, the account's icon, the date and time.
2. **Look at the other account too.** Nothing new may be there. If the video went to both: tell the person now, and ask before you delete anything that is public.
3. Open the post: right picture, thumbnail, and the AI label when the answer was Yes.
4. Public: open its link signed out (T3 Code: a new tab with `profileId: "incognito"`). Both sites may show a login window; if nothing can be seen, say that you could not check it signed out.
5. `done` with what you saw. Drafts and scheduled reels have no public link: `--url` can stay out. Add it when the video is live.

## When it goes wrong

| You see | Do |
|---|---|
| "Confirm it's you", a code, a captcha, a checkpoint | Stop. The person finishes it. Never read that page or repeat its address |
| The Instagram account is not under "Post to" | It is not connected, or not professional. The person connects it in Business Suite's settings |
| Another Page or portfolio than the plan's | Switch in the menu at the top left, compare again, and tell the person |
| "Action blocked", "Try again later", a restriction | Stop for today. Do not try again, and do not use another account |
| A scheduled reel did not go out | Open it under Scheduled and read what it says. Do not share it now without asking |
| Music or rights notice | Leave it as a draft, and tell the person what it says |

## Numbers

| | Instagram | Facebook |
|---|---|---|
| Length | 3 seconds to 20 minutes. Over 3 minutes it is not recommended to new people | From 3 seconds |
| Text | 2,200 characters | No limit that matters here |
| Hashtags | 30 in the API documents, being cut to 5. Use 5 or fewer | A few |
| File | MP4 or MOV, 9:16 | MP4 or MOV |

Schedule from 20 minutes to 29 days ahead. That is the plan's own careful limit: the API says 10 minutes to 29 days for Facebook, and Business Suite's limit was not confirmed.

## The official API

The API is the way Meta gives to software. **For Instagram it is a good choice for the person's own account:** an app that serves only accounts they own or manage needs no App Review.

- **Instagram:** professional accounts, 100 API posts in 24 hours, reels from 3 seconds to 15 minutes, up to 300 MB, AI label (`is_ai_generated`), paid partnership (`is_paid_partnership`). It has no scheduling, so the app has to be running at the right time, and it takes the video from a public link.
- **Facebook:** Pages only, 30 reels in 24 hours, 3 to 90 seconds, draft, scheduled or published (`video_state`), 10 minutes to 29 days ahead, AI label (`is_ai_generated`).
- **It needs** a Meta developer app, a professional account or a Page, and one sign-in by the person.

The AI, rights and spam rules are the same on both ways.

## Sources

- Business Suite: [create a reel](https://www.facebook.com/business/help/794942355314453), [schedule](https://www.facebook.com/business/help/266630520743543), [manage posts](https://www.facebook.com/business/help/2223502627919449), [post to both](https://www.facebook.com/business/help/563248174101110)
- [All Facebook videos are reels](https://about.fb.com/news/2025/06/making-it-easier-create-videos-facebook/), [Instagram video length](https://help.instagram.com/225190788256708), [paid partnership label](https://help.instagram.com/1109894795810258), [hashtag limit](https://www.socialmediatoday.com/news/instagrams-implementing-new-limits-on-hashtag-use/808309/) (news, not Meta)
- [AI labels](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/) (December 2, 2026)
- [Meta Terms](https://www.facebook.com/legal/terms) and [Instagram Terms](https://help.instagram.com/581066165581870) (both January 1, 2025)
- API: [Instagram publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing), [Instagram access levels](https://developers.facebook.com/documentation/instagram-platform/overview), [Facebook reels](https://developers.facebook.com/documentation/video-api/guides/reels-publishing)
