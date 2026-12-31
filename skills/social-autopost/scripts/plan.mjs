#!/usr/bin/env node
// The posting plan: what to upload, when, and what may happen next.
// It reads and writes local files only. It never opens a browser or the network, and it stores no login.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DAY = 864e5;
const GB = 1024 ** 3;
const HELP = `Usage: node plan.mjs <command> <plan.json> [...]

  new <plan> --channel @handle [--platform youtube|tiktok|instagram|facebook] [--timezone Area/City] <video files...>
  copy <plan> <new plan> --platform <name> --channel @handle   the same videos for another platform
  spread <plan> --start 2027-01-05 --time 18:00 [--every 1]   schedule the videos in order, every N days
  check <plan>                        what is missing or wrong
  next <plan>                         the one thing to do now, as JSON
  start <plan> <id>                   just before the upload
  done <plan> <id> --visibility <what the site shows> [--url <link>] [--publish-at 2027-01-05T18:00]
  fail <plan> <id> --why "..."        only after you looked and the video is not on the channel
  removed <plan> <id>                 it was deleted on the site; it can be uploaded again
  channel-ok <plan> --words "..."     the person looked at the first private or draft upload and it is right
  approve <plan> [ids...] --words "..."   the person approved these videos (all by default)
  status <plan> [more plans...]       every video, with its link`;

class Stop extends Error {}
const stop = (m) => { throw new Stop(m); };

// ---------- platforms: add one entry here and one guide in platforms/ ----------
// first: where the first upload on a channel goes, so that nobody else sees it.
// noLink: states in which the site shows no public link yet.
// window: how far ahead the site can schedule, in ms.
const MINUTE = 6e4;
const handleLink = (re) => (url, plan) => { const m = re.exec(url) || []; return m[1]?.toLowerCase() === plan.channel.slice(1).toLowerCase() ? m[2] : undefined; };
const PLATFORMS = {
  youtube: {
    name: 'YouTube',
    guide: 'platforms/youtube.md',
    channel: /^(@[^\s@]{3,30}|UC[\w-]{22})$/,
    channelHint: 'an @handle or a UC... channel ID',
    text: ['title', 'description', 'tags'],
    visibilities: ['private', 'unlisted', 'scheduled', 'public'],
    first: 'private', noLink: [], undo: 'Set it to private on the site now',
    videoId: (url) => (/^https:\/\/(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/)|studio\.youtube\.com\/video\/)([\w-]{11})(?=$|[?&/#])/.exec(url) || [])[1],
    link: (id) => `https://youtu.be/${id}`,
    questions: ['madeForKids', 'aiContent', 'paidPromotion'],
    check: checkYouTube,
  },
  tiktok: {
    name: 'TikTok',
    guide: 'platforms/tiktok.md',
    channel: /^@[\w.]{2,24}$/,
    channelHint: 'the @username',
    text: ['caption'],
    visibilities: ['private', 'friends', 'scheduled', 'public'],
    first: 'private', noLink: ['private', 'scheduled'], undo: 'Set it to "Only you" on the site now',
    onlyNewCanBeScheduled: true,
    window: { min: 15 * MINUTE, max: 30 * DAY },
    videoId: handleLink(/^https:\/\/(?:www\.|m\.)?tiktok\.com\/@([\w.]+)\/video\/(\d{15,21})(?=$|[?/#])/),
    link: (id, plan) => `https://www.tiktok.com/${plan.channel}/video/${id}`,
    questions: ['aiContent', 'paidPromotion', 'ownBrand'],
    check: checkTikTok,
  },
  instagram: {
    name: 'Instagram',
    guide: 'platforms/meta.md',
    channel: /^@[\w.]{1,30}$/,
    channelHint: 'the @username',
    text: ['caption'],
    visibilities: ['draft', 'scheduled', 'public'],
    first: 'draft', noLink: ['draft', 'scheduled'], undo: 'Ask the person now whether to delete it: a post that is out cannot go back to draft',
    window: { min: 20 * MINUTE, max: 29 * DAY },
    videoId: (url) => (/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:reel|p)\/([\w-]{5,30})(?=$|[?/#])/.exec(url) || [])[1],
    link: (id) => `https://www.instagram.com/reel/${id}/`,
    questions: ['aiContent', 'paidPromotion'],
    check: checkInstagram,
  },
  facebook: {
    name: 'Facebook',
    guide: 'platforms/meta.md',
    channel: /^(@[\w.]{3,50}|\d{5,20})$/,
    channelHint: 'the @username or the number of a Page',
    text: ['caption'],
    visibilities: ['draft', 'scheduled', 'public'],
    first: 'draft', noLink: ['draft', 'scheduled'], undo: 'Ask the person now whether to delete it: a post that is out cannot go back to draft',
    window: { min: 20 * MINUTE, max: 29 * DAY },
    videoId: (url) => (/^https:\/\/(?:www\.|m\.|web\.)?facebook\.com\/(?:reel\/|watch\/?\?v=|[\w.]+\/videos\/(?:[\w.-]+\/)?)(\d{8,20})(?=$|[?&/#])/.exec(url) || [])[1],
    link: (id) => `https://www.facebook.com/reel/${id}`,
    questions: ['aiContent', 'paidPromotion'],
    check: checkFacebook,
  },
};
const siteOf = (name) => (Object.hasOwn(PLATFORMS, name ?? '') ? PLATFORMS[name] : stop(`platform "${name}" is not built; there is: ${Object.keys(PLATFORMS).join(', ')}`));

const ASK = {
  madeForKids: '"made for kids"', aiContent: '"AI use" (altered or synthetic)', paidPromotion: '"paid promotion"',
  ownBrand: '"your brand" (the video promotes the person\'s own business)',
};
function checkAnswers(v, site, bad) {
  for (const q of site.questions) if (typeof v[q] !== 'boolean') bad(`${ASK[q]} has no answer: ask the person, then set ${q} to true or false`);
  if (typeof v.aiContent === 'boolean' && !v.aiReason) bad('write in aiReason, in one line, why the "AI use" answer is right');
}
function checkCover(thumb, v, media, bad, warn) {
  if (!thumb) return;
  if (!/\.(jpe?g|png)$/i.test(v.thumbnail)) bad('the thumbnail must be a JPG or PNG');
  if (media?.width && thumb.width && (media.height > media.width) !== (thumb.height > thumb.width)) warn('the thumbnail and the video do not have the same direction (tall or wide): it will be cropped');
}
const upright = (media) => !media?.width || media.height > media.width;
const count = (text, re) => (text.match(re) || []).length;

function checkTikTok(v, media, thumb, bad, warn, channelOk) {
  const text = v.caption || '';
  if (text.length > 4000) bad(`the caption has ${text.length} characters; TikTok allows 4000 at most`);
  else if (text.length > 2200) warn(`the caption has ${text.length} characters; TikTok's own documents say 2200. Look at the counter on the page`);
  if (v.paidPromotion && (v.visibility === 'private' || !channelOk)) bad('TikTok does not allow "Only you" for branded content, and the first upload on an account is "Only you". Post a video without paid promotion first');
  if (!/\.(mp4|mov|webm)$/i.test(v.file || '')) warn('MP4 is the safe choice for TikTok');
  if (media?.size > 30 * GB) bad('the file is over 30 GB');
  if (media?.seconds > 3600) bad('the video is over 60 minutes');
  if (!upright(media)) warn('the video is not vertical: TikTok shows it small');
  checkCover(thumb, v, media, bad, warn);
}
function checkInstagram(v, media, thumb, bad, warn) {
  const text = v.caption || '';
  if (text.length > 2200) bad(`the caption has ${text.length} characters; Instagram allows 2200`);
  const tags = count(text, /(^|\s)#[^\s#]+/g);
  if (tags > 30) bad(`the caption has ${tags} hashtags; Instagram allows 30 at most`);
  else if (tags > 5) warn(`the caption has ${tags} hashtags; Instagram is cutting the limit to 5`);
  if (count(text, /(^|\s)@[\w.]+/g) > 20) bad('the caption has more than 20 @ names');
  if (!/\.(mp4|mov)$/i.test(v.file || '')) bad('Instagram takes MP4 or MOV');
  if (media?.seconds && media.seconds < 3) bad('the video is under 3 seconds');
  if (media?.seconds > 1200) bad('the video is over 20 minutes');
  else if (media?.seconds > 180) warn('over 3 minutes: Instagram does not recommend it to new people');
  if (!upright(media)) warn('the video is not vertical: a reel is 9:16');
  if (v.paidPromotion) warn(APP_LABEL);
  checkCover(thumb, v, media, bad, warn);
}
function checkFacebook(v, media, thumb, bad, warn) {
  if (!/\.(mp4|mov)$/i.test(v.file || '')) warn('MP4 is the safe choice for Facebook');
  if (media?.seconds && media.seconds < 3) bad('the video is under 3 seconds');
  if (v.paidPromotion) warn(APP_LABEL);
  checkCover(thumb, v, media, bad, warn);
}
const APP_LABEL = 'the paid partnership label may be missing in Business Suite. Not there: keep it as a draft, and the person adds the label in the app';

function checkYouTube(v, media, thumb, bad, warn) {
  const title = v.title || '';
  const text = v.description || '';
  const tags = v.tags || [];
  if (title.length > 100) bad(`the title has ${title.length} characters; YouTube allows 100`);
  if (text.length > 5000) bad(`the description has ${text.length} characters; YouTube allows 5000`);
  if (/[<>]/.test(title + text)) bad('YouTube does not accept < or > in a title or description');
  if (!Array.isArray(tags)) bad('tags must be a list');
  else {
    const total = tags.reduce((n, t) => n + t.length + (/\s/.test(t) ? 2 : 0), 0) + Math.max(0, tags.length - 1);
    if (total > 500) bad(`the tags add up to ${total} characters; YouTube allows 500`);
    if (tags.some((t) => t.length > 100)) bad('a tag is longer than 100 characters');
  }
  if (!/\.(mov|mpe?g|mpg|mp4|m4v|avi|wmv|flv|3gpp?|webm|mkv)$/i.test(v.file || '')) warn('this file type is not on YouTube\'s list; MP4 is the safe choice');
  if (media) {
    if (media.size > 256 * GB) bad('the file is over 256 GB');
    if (media.seconds > 12 * 3600) bad('the video is over 12 hours');
    else if (media.seconds > 900) warn('longer than 15 minutes: the channel needs phone verification (youtube.com/verify)');
    if (media.seconds && media.seconds <= 180 && media.height >= media.width) warn('square or vertical and 3 minutes or less: YouTube treats it as a Short');
  }
  if (thumb) {
    if (!/\.(jpe?g|png)$/i.test(v.thumbnail)) bad('the thumbnail must be a JPG or PNG');
    if (thumb.size > 50 * 1024 ** 2) bad('the thumbnail is over 50 MB');
    if (thumb.width && Math.max(thumb.width, thumb.height) < 640) bad(`the thumbnail is ${thumb.width}x${thumb.height}; the long side needs 640 or more`);
  }
}

// ---------- time ----------
function wallClock(tz, ms) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(ms).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
/** "2027-01-05T18:00" in a time zone -> UTC ms, or null when that time does not exist (bad date, clock change). */
export function toUtc(local, tz) {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local || '')) return null;
  const want = Date.parse(`${local}:00Z`);
  if (Number.isNaN(want)) return null;
  let t = want;
  for (let i = 0; i < 3; i++) t += want - Date.parse(`${wallClock(tz, t)}:00Z`);
  return wallClock(tz, t) === local ? t : null;
}

// ---------- files ----------
const disk = {
  read(f) { try { return fs.readFileSync(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
  write(f, text) {
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(`${f}.tmp`, text);
    fs.renameSync(`${f}.tmp`, f);
  },
};
function readJson(ctx, f, or) {
  const text = ctx.store.read(f);
  if (text === null) return or ?? stop(`there is no file ${f}`);
  try { return JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { return stop(`cannot read ${f}: ${e.message}`); }
}
const writeJson = (ctx, f, data) => ctx.store.write(f, `${JSON.stringify(data, null, 2)}\n`);
/** Size plus the first and last MB: enough to know the same file again, fast on a 50 GB video. */
function fingerprint(file) {
  const { size } = fs.statSync(file);
  const buf = Buffer.alloc(Math.min(size, 1 << 20));
  const h = createHash('sha256').update(String(size));
  const fd = fs.openSync(file, 'r');
  try { for (const at of [0, size - buf.length]) h.update(buf.subarray(0, fs.readSync(fd, buf, 0, buf.length, at))); } finally { fs.closeSync(fd); }
  return h.digest('hex').slice(0, 24);
}
/** { seconds, width, height }, 'missing' without ffprobe, or null when the file cannot be read. */
function ffprobe(file) {
  try {
    const out = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height:stream_side_data=rotation', '-of', 'json', file], { encoding: 'utf8', timeout: 30000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }));
    const s = (out.streams || []).find((x) => x.codec_type === 'video');
    if (!s) return null;
    const turned = (s.side_data_list || []).some((d) => Math.abs(d.rotation) % 180 === 90);
    return { seconds: Number(out.format?.duration) || 0, width: turned ? s.height : s.width, height: turned ? s.width : s.height };
  } catch (e) { return e.code === 'ENOENT' ? 'missing' : null; }
}

// ---------- the plan ----------
function open(file, ctx) {
  if (!file) stop(HELP);
  const f = path.resolve(file);
  const plan = readJson(ctx, f);
  const site = siteOf(plan.platform);
  if (!site.channel.test(plan.channel || '')) stop(`channel must be ${site.channelHint}`);
  try { wallClock(plan.timezone, 0); if (!plan.timezone) throw 0; } catch { stop(`timezone "${plan.timezone}" is not a zone name like America/New_York`); }
  const cap = plan.maxUploadsPerDay ?? 7;
  if (!Number.isInteger(cap) || cap < 1 || cap > 15) stop('maxUploadsPerDay must be 1 to 15; for more, use the official API');
  if (!Array.isArray(plan.videos) || !plan.videos.length) stop('the plan has no videos');
  if (new Set(plan.videos.map((v) => v.id)).size !== plan.videos.length || plan.videos.some((v) => !v.id)) stop('every video needs its own id');
  const histFile = path.join(ctx.home, 'history.json');
  const hist = readJson(ctx, histFile, { channels: {} });
  const key = `${plan.platform}:${plan.channel.startsWith('@') ? plan.channel.toLowerCase() : plan.channel}`;
  const chan = (hist.channels[key] ??= { ok: null, uploads: [] });
  const at = (p) => path.resolve(path.dirname(f), p);
  return { f, plan, site, cap, chan, at, ctx, save() { writeJson(ctx, histFile, hist); writeJson(ctx, f, plan); } };
}
const find = (S, id) => S.plan.videos.find((v) => v.id === id) || stop(`no video "${id}" in the plan; there is: ${S.plan.videos.map((v) => v.id).join(', ')}`);
const digest = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 24);
const print = (S, file) => { try { return fingerprint(S.at(file)); } catch { return null; } };

const label = (v) => v.title || (v.caption || '').trim().split('\n')[0].slice(0, 60) || path.basename(v.file || '');
const onSite = (u) => !!(u.url || u.landed);
const place = (l) => l.url || 'no public link yet';

/** What the person approves. Any change to it, or to the files, needs a new yes. */
function approvalHash(S, v) {
  const what = [S.plan.platform, S.plan.channel.toLowerCase(), S.plan.timezone, print(S, v.file), v.visibility, v.visibility === 'scheduled' ? v.publishAt : null, fields(S, v)];
  return digest(what);
}
const approved = (S, v) => !!v.approved && v.approved.hash === approvalHash(S, v);
const passed = (S, v) => v.visibility === 'scheduled' && toUtc(v.publishAt, S.plan.timezone) <= S.ctx.now;
/** Why the publish time cannot work, or null. */
function badTime(S, v) {
  const t = toUtc(v.publishAt, S.plan.timezone);
  if (t === null) return `publishAt "${v.publishAt ?? ''}" is not a real time in ${S.plan.timezone}; write it like 2027-01-05T18:00`;
  if (t <= S.ctx.now) return `publishAt ${v.publishAt} has passed; ask for a new time`;
  if (t < S.ctx.now + (S.site.window?.min || 0)) return `publishAt ${v.publishAt} is too soon: ${S.site.name} needs ${S.site.window.min / MINUTE} minutes; ask for a new time`;
  return null;
}
/** When the site starts to accept this publish time (ms), or null when it does already. */
function opens(S, v) {
  const t = v.visibility === 'scheduled' && S.site.window ? toUtc(v.publishAt, S.plan.timezone) - S.site.window.max : 0;
  return t > S.ctx.now ? t : null;
}
/** The texts and answers as they are now. */
const fields = (S, v) => ({ ...Object.fromEntries(S.site.text.map((k) => [k, v[k] || (k === 'tags' ? [] : '')])), thumbnail: v.thumbnail ? print(S, v.thumbnail) : null, ...Object.fromEntries(S.site.questions.map((q) => [q, v[q]])) });
/** The same as fingerprints, kept in the plan to see later what the site does not have yet. No text, so an edit of the plan cannot change it by accident. */
const snapshot = (S, v) => Object.fromEntries(Object.entries(fields(S, v)).map(([k, x]) => [k, digest(x)]));
/** What must still change on the site for a video that is already there. */
function pending(S, v) {
  const set = {}, now = fields(S, v), l = v.landed;
  for (const k of Object.keys(now)) if (digest(now[k]) !== v.sent?.[k]) set[k] = k === 'thumbnail' && v.thumbnail ? S.at(v.thumbnail) : now[k];
  const live = v.visibility === 'scheduled' && (l.visibility === 'public' || (l.visibility === 'scheduled' && passed(S, v)));
  if (live) return set;
  if (v.visibility === 'scheduled' && (l.visibility !== 'scheduled' || l.publishAt !== v.publishAt)) Object.assign(set, { visibility: 'scheduled', publishAt: v.publishAt, timezone: S.plan.timezone });
  else if (l.visibility !== v.visibility) set.visibility = v.visibility;
  return set;
}
const complete = (S, v) => v.status === 'uploaded' && !v.wrong && !Object.keys(pending(S, v)).length;

function inspect(S, v) {
  const problems = [], warnings = [];
  const bad = (m) => problems.push(m), warn = (m) => warnings.push(m);
  const { ctx, plan, site } = S;
  let media = null, thumb = null;
  const look = (p, what) => {
    let st;
    try { st = fs.statSync(S.at(p)); } catch { bad(`${what} not found: ${p}`); return null; }
    if (!st.isFile() || !st.size) { bad(`${what} is empty or not a file: ${p}`); return null; }
    const r = ctx.probe(S.at(p));
    if (r === null) { bad(`${what} cannot be read (unfinished export?): ${p}`); return null; }
    if (r === 'missing') { warn(`ffprobe is not installed, so the length and shape of the ${what} were not checked`); return { size: st.size }; }
    return { size: st.size, ...r };
  };
  if (site.text.includes('title') && !(v.title || '').trim()) bad('no title');
  if (site.text.includes('caption') && !(v.caption || '').trim()) warn('no caption');
  if (!site.visibilities.includes(v.visibility)) bad(`visibility must be one of: ${site.visibilities.join(', ')}`);
  if (v.visibility === 'scheduled') {
    const no = badTime(S, v), from = opens(S, v);
    if (no) bad(no);
    else if (from) warn(`${site.name} takes a publish time ${site.window.max / DAY} days ahead at most: this one can go up from ${wallClock(plan.timezone, from).replace('T', ' ')}`);
    else if (toUtc(v.publishAt, plan.timezone) < ctx.now + 36e5) warn('goes public in under an hour: processing may not be ready');
  }
  if (v.file) media = look(v.file, 'video'); else bad('no video file');
  if (v.thumbnail) thumb = look(v.thumbnail, 'thumbnail'); else warn(`no thumbnail: ${site.name} picks a frame`);
  checkAnswers(v, site, bad);
  site.check(v, media, thumb, bad, warn, !!S.chan.ok);
  if (media && !v.allowRepeat) {
    const fp = print(S, v.file);
    const old = S.chan.uploads.find((u) => onSite(u) && u.fingerprint === fp && u.key !== v.uploadKey);
    if (old) bad(`this file is already on the channel: ${place(old)} (${old.at.slice(0, 10)}). If a second copy is wanted, set allowRepeat to true`);
    if (plan.videos.some((o) => o !== v && plan.videos.indexOf(o) < plan.videos.indexOf(v) && print(S, o.file || '') === fp)) bad('the same file is in the plan twice');
  }
  const main = site.text[0];
  if (plan.videos.some((o) => o !== v && o[main] && o[main] === v[main])) warn(`another video in the plan has the same ${main}`);
  return { problems, warnings };
}

// ---------- what may happen next ----------
function decide(S) {
  const { plan, chan, cap, ctx, site } = S;
  const vids = plan.videos;
  const ask = (tell, extra) => ({ action: 'ask', tell, ...extra });
  const wrong = vids.find((v) => v.wrong);
  if (wrong) return { action: 'fix', id: wrong.id, link: wrong.landed.url, tell: wrong.wrong };
  const open_ = vids.find((v) => v.status === 'uploading');
  if (open_) return { action: 'verify', id: open_.id, title: label(open_), tell: 'This upload was started and never finished. Look for it on the channel\'s content page, and in the drafts, before anything else. There: finish it, then "done". Not there: "fail".' };
  const stuck = vids.find((v) => v.status !== 'uploaded' && (v.fails || 0) >= 2);
  if (stuck) return ask(`"${label(stuck)}" failed ${stuck.fails} times (${stuck.why}). Tell the person and stop. To try again after a fix, set its fails to 0.`, { id: stuck.id });

  const landed = chan.uploads.filter(onSite);
  if (!chan.ok && landed.length) return ask(`The first upload on this channel is ${site.first === 'draft' ? 'a draft, so nothing is public. Tell the person where to find it' : 'private. Give the person the link, or show where it is on the site'}, and ask them to look at it: right channel, text, thumbnail, picture and sound. After their yes: "channel-ok".`, { link: landed[0].url, title: landed[0].title });

  let later = null;
  for (const v of vids) {
    if (complete(S, v)) continue;
    const landedAlready = v.status === 'uploaded';
    const as = chan.ok ? v.visibility : site.first;
    const set = landedAlready ? pending(S, v) : null;
    const late = set?.publishAt ? badTime(S, v) : null;
    const { problems, warnings } = set ? { problems: late ? [late] : [] } : inspect(S, v);
    if (problems.length) return ask('This video is not ready.', { id: v.id, title: label(v), problems });
    const again = (o) => !!site.onlyNewCanBeScheduled && o.status === 'uploaded' && !!pending(S, o).publishAt;
    if (as !== site.first && !approved(S, v)) {
      const waiting = vids.filter((o) => !complete(S, o) && o.visibility !== site.first && !approved(S, o));
      const twice = waiting.filter(again).map((o) => o.id);
      return ask('Show the person the plan (status) and ask for a yes before anything goes public. After their yes: "approve".', { waiting: waiting.map((o) => o.id), ...(twice.length && { deleteAndUploadAgain: twice, note: `${site.name} can only schedule a new upload. Tell the person that you delete the copy of these videos that is there now and upload it again` }) });
    }
    if (as === 'scheduled' && (!set || set.publishAt) && opens(S, v)) { later = Math.min(later ?? Infinity, opens(S, v)); continue; }
    if (set && again(v)) return { action: 'replace', id: v.id, link: v.landed.url, title: label(v), now: v.landed.visibility, tell: `${site.name} can only schedule a new upload. Delete this one video on the site, check that it is gone, run "removed", then "next".` };
    if (set) return { action: 'change', id: v.id, link: v.landed.url, title: label(v), now: v.landed.visibility, set };
    const recent = chan.uploads.filter((u) => ctx.now - Date.parse(u.at) < DAY);
    if (recent.length >= cap) return { action: 'wait', until: new Date(Date.parse(recent[recent.length - cap].at) + DAY).toISOString(), tell: `${recent.length} uploads in the last 24 hours; this plan allows ${cap}.` };
    return {
      action: 'upload', id: v.id, channel: plan.channel, guide: site.guide, uploadAs: as,
      why: as === v.visibility ? undefined : `first upload on this channel: ${site.first} now, "${v.visibility}" after the person checked it`,
      file: S.at(v.file), ...Object.fromEntries(site.text.map((k) => [k, v[k] || (k === 'tags' ? [] : '')])), thumbnail: v.thumbnail ? S.at(v.thumbnail) : null,
      publishAt: as === 'scheduled' ? v.publishAt : undefined, timezone: as === 'scheduled' ? plan.timezone : undefined,
      ...Object.fromEntries(site.questions.map((q) => [q, v[q]])), aiReason: v.aiReason, warnings,
    };
  }
  const live = vids.filter((v) => v.landed?.visibility === 'scheduled' && passed(S, v)).map((v) => ({ id: v.id, title: label(v), link: v.landed.url }));
  if (live.length) return { action: 'check-public', videos: live, tell: 'The publish time has passed. Get the link from the site if there is none here, and open each one signed out. Public: "done" with --visibility public and --url. Not public: tell the person.' };
  if (later) return { action: 'wait', until: new Date(later).toISOString(), tell: `${site.name} takes a publish time ${site.window.max / DAY} days ahead at most. The rest of the plan goes on then.` };
  return { action: 'finished', tell: 'Every video is where the plan wants it.' };
}

const SHORT = { madeForKids: 'kids', aiContent: 'AI', paidPromotion: 'paid', ownBrand: 'own brand' };
const blank = (site, id, file) => ({
  id, file, ...Object.fromEntries(site.text.map((k) => [k, k === 'tags' ? [] : ''])), thumbnail: null, visibility: site.first, publishAt: null,
  ...Object.fromEntries(site.questions.map((q) => [q, null])), aiReason: '',
});

const COMMANDS = {
  new({ pos: [file, ...videos], opt }, ctx) {
    if (!file || !videos.length || !opt.channel) stop(HELP);
    const f = path.resolve(file);
    if (ctx.store.read(f) !== null) stop(`${f} is already there; edit it, or pick another name`);
    const site = siteOf(opt.platform || 'youtube');
    if (!site.channel.test(opt.channel)) stop(`--channel must be ${site.channelHint}`);
    writeJson(ctx, f, {
      platform: opt.platform || 'youtube', channel: opt.channel, timezone: opt.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone, maxUploadsPerDay: 7,
      videos: videos.map((v, i) => blank(site, `v${i + 1}`, path.resolve(v))),
    });
    open(f, ctx);
    return `Wrote ${f} with ${videos.length} video(s). Fill in the empty fields, then run check.`;
  },
  copy({ pos: [file, target], opt }, ctx) {
    const S = open(file, ctx);
    if (!target || !opt.platform || !opt.channel) stop(HELP);
    const f = path.resolve(target), site = siteOf(opt.platform);
    if (ctx.store.read(f) !== null) stop(`${f} is already there; edit it, or pick another name`);
    if (!site.channel.test(opt.channel)) stop(`--channel must be ${site.channelHint}`);
    const words = (v) => (S.site.text.includes('caption') ? v.caption || '' : [v.title, v.description].filter(Boolean).join('\n\n'));
    writeJson(ctx, f, {
      platform: opt.platform, channel: opt.channel, timezone: S.plan.timezone, maxUploadsPerDay: S.cap,
      videos: S.plan.videos.map((v) => {
        const out = blank(site, v.id, S.at(v.file));
        if (site.text.includes('caption')) out.caption = words(v); else out.description = words(v);
        if (v.thumbnail) out.thumbnail = S.at(v.thumbnail);
        if (['scheduled', 'public'].includes(v.visibility)) Object.assign(out, { visibility: v.visibility, publishAt: v.publishAt });
        // "yes" stays yes. "no" is asked again: each platform draws the line for AI somewhere else.
        if (v.aiContent === true) Object.assign(out, { aiContent: true, aiReason: v.aiReason });
        if (typeof v.paidPromotion === 'boolean') out.paidPromotion = v.paidPromotion;
        return out;
      }),
    });
    return `Wrote ${f} for ${site.name}. Read each text again for ${site.name}, answer what is empty, then run check. Nothing is approved yet.`;
  },
  spread({ pos: [file], opt }, ctx) {
    const S = open(file, ctx);
    const every = Number(opt.every ?? 1);
    if (!Number.isInteger(every) || every < 1) stop('--every must be 1 or more days');
    const todo = S.plan.videos.filter((v) => !v.status || v.status === 'planned');
    const times = todo.map((_, i) => {
      const day = Date.parse(`${opt.start}T00:00:00Z`);
      const t = Number.isNaN(day) ? '' : `${new Date(day + i * every * DAY).toISOString().slice(0, 10)}T${opt.time}`;
      if (toUtc(t, S.plan.timezone) === null) stop(`"${opt.start} ${opt.time}" plus ${i * every} days is not a real time in ${S.plan.timezone}`);
      return t;
    });
    todo.forEach((v, i) => { v.visibility = 'scheduled'; v.publishAt = times[i]; });
    S.save();
    return todo.map((v) => `${v.id}  ${v.publishAt} ${S.plan.timezone}  ${label(v)}`).join('\n') || 'Nothing left to schedule.';
  },
  check({ pos: [file] }, ctx) {
    const S = open(file, ctx);
    const out = [];
    let n = 0;
    for (const v of S.plan.videos) {
      if (v.status === 'uploaded') continue;
      const { problems, warnings } = inspect(S, v);
      n += problems.length;
      out.push(`${v.id}  ${problems.length ? 'NOT READY' : 'ready'}  ${label(v)}`, ...problems.map((p) => `    fix:  ${p}`), ...warnings.map((w) => `    note: ${w}`));
    }
    const days = {};
    for (const v of S.plan.videos) if (v.visibility === 'scheduled' && v.publishAt) days[v.publishAt.slice(0, 10)] = (days[v.publishAt.slice(0, 10)] || 0) + 1;
    for (const [d, c] of Object.entries(days)) if (c > 3) out.push(`note: ${c} videos go public on ${d}. Many similar videos at once can count as spam on ${S.site.name}.`);
    out.push(n ? `${n} thing(s) to fix.` : 'Ready.');
    return { code: n ? 1 : 0, out: out.join('\n') };
  },
  next({ pos: [file] }, ctx) { return JSON.stringify(decide(open(file, ctx)), null, 2); },
  start({ pos: [file, id] }, ctx) {
    const S = open(file, ctx), v = find(S, id), d = decide(S);
    if (d.action !== 'upload' || d.id !== id) stop(`not now. "next" says: ${d.action}${d.id ? ` ${d.id}` : ''}. ${d.tell || ''}`);
    const at = new Date(ctx.now).toISOString();
    v.status = 'uploading';
    v.uploadAs = d.uploadAs;
    v.sent = snapshot(S, v);
    v.uploadKey = `${at} ${id}`;
    S.chan.uploads.push({ at, key: v.uploadKey, title: label(v), fingerprint: print(S, v.file) });
    S.save();
    return `Started ${id}. Upload it as ${d.uploadAs}.`;
  },
  done({ pos: [file, id], opt }, ctx) {
    const S = open(file, ctx), v = find(S, id);
    if (!['uploading', 'uploaded'].includes(v.status)) stop(`${id} was never started`);
    if (!S.site.visibilities.includes(opt.visibility)) stop(`--visibility must be what the site shows: ${S.site.visibilities.join(', ')}`);
    const given = opt.url === undefined ? undefined : S.site.videoId(String(opt.url), S.plan);
    if (opt.url === undefined ? !v.landed?.videoId && !S.site.noLink.includes(opt.visibility) : !given) stop(`--url must be the link of this video on ${S.plan.channel}`);
    if (v.landed?.videoId && given && v.landed.videoId !== given) stop(`${id} is already ${v.landed.url}; this is another video`);
    const vid = given || v.landed?.videoId;
    const twin = vid && S.chan.uploads.find((u) => u.url === S.site.link(vid, S.plan) && u.key !== v.uploadKey);
    if (twin) stop(`${twin.url} is "${twin.title}", not ${id}`);
    const yes = S.chan.ok && approved(S, v);
    const may = v.status === 'uploading' ? v.uploadAs : yes ? v.visibility : S.site.first;
    const wentLive = may === 'scheduled' && opt.visibility === 'public' && passed(S, v);
    const asBefore = v.landed?.visibility === opt.visibility && !v.wrong;
    const entry = S.chan.uploads.find((u) => u.key === v.uploadKey) || stop(`the history in ${ctx.home} does not know this upload; was the plan made on another computer?`);
    entry.landed = true;
    if (vid) entry.url = S.site.link(vid, S.plan);
    if (v.status === 'uploaded' && (yes || v.visibility === S.site.first)) v.sent = snapshot(S, v);
    v.status = 'uploaded';
    v.landed = { videoId: vid, url: entry.url, visibility: opt.visibility, publishAt: opt['publish-at'], at: new Date(ctx.now).toISOString() };
    delete v.wrong;
    if (opt.visibility !== may && opt.visibility !== S.site.first && !wentLive && !asBefore) v.wrong = `WRONG: it is "${opt.visibility}" and only "${may}" was allowed. ${S.site.undo}. Then run done again (or removed, when it is deleted), and tell the person.`;
    else if (opt.visibility === 'scheduled' && opt['publish-at'] !== v.publishAt) v.wrong = `WRONG TIME: the plan says ${v.publishAt} (${S.plan.timezone}), the site shows ${opt['publish-at'] || 'nothing you passed in --publish-at'}. Fix it on the site, then run done again.`;
    S.save();
    if (v.wrong) return { code: 1, out: v.wrong };
    return `${id} is on the channel, ${opt.visibility}: ${place(entry)}`;
  },
  fail({ pos: [file, id], opt }, ctx) {
    const S = open(file, ctx), v = find(S, id);
    if (v.status !== 'uploading') stop(`${id} is not being uploaded`);
    if (typeof opt.why !== 'string') stop('--why "what happened" is needed');
    v.status = 'planned'; v.fails = (v.fails || 0) + 1; v.why = opt.why;
    S.save();
    return v.fails >= 2 ? `${id} failed ${v.fails} times. Stop and tell the person.` : `${id} can be tried once more.`;
  },
  removed({ pos: [file, id] }, ctx) {
    const S = open(file, ctx), v = find(S, id);
    if (v.status !== 'uploaded') stop(`${id} is not on the channel`);
    const entry = S.chan.uploads.find((u) => u.key === v.uploadKey);
    const next = decide(S), keep = next.action === 'replace' && next.id === id;
    if (entry) { delete entry.url; delete entry.landed; }
    for (const k of ['landed', 'wrong', 'sent', 'uploadAs', 'uploadKey', ...(keep ? [] : ['approved'])]) delete v[k];
    v.status = 'planned';
    S.save();
    return `${id} can be uploaded again.`;
  },
  'channel-ok'({ pos: [file], opt }, ctx) {
    const S = open(file, ctx);
    if (typeof opt.words !== 'string') stop('--words "what the person said" is needed. Only the person can say the channel is right');
    if (!S.chan.uploads.some(onSite)) stop(`there is no upload to look at yet; the first one goes up ${S.site.first === 'draft' ? 'as a draft' : 'private'}`);
    S.chan.ok = { at: new Date(ctx.now).toISOString(), words: opt.words };
    S.save();
    return `${S.plan.channel} is checked. Next: the person approves the plan.`;
  },
  approve({ pos: [file, ...ids], opt }, ctx) {
    const S = open(file, ctx);
    if (typeof opt.words !== 'string') stop('--words "what the person said" is needed. Only the person can approve');
    if (!S.chan.ok) stop(`not yet: the first upload on this channel goes up ${S.site.first === 'draft' ? 'as a draft' : 'private'} and the person looks at it first`);
    const vids = ids.length ? ids.map((id) => find(S, id)) : S.plan.videos.filter((v) => !complete(S, v));
    for (const v of vids) if (v.status !== 'uploaded') { const { problems } = inspect(S, v); if (problems.length) stop(`${v.id} is not ready: ${problems[0]}`); }
    for (const v of vids) v.approved = { at: new Date(ctx.now).toISOString(), words: opt.words, hash: approvalHash(S, v) };
    S.save();
    return `Approved: ${vids.map((v) => v.id).join(', ') || 'nothing left'}. A change to a video after this needs a new yes.`;
  },
  status({ pos: [file, ...more] }, ctx) {
    if (more.length) return [file, ...more].map((f) => COMMANDS.status({ pos: [f] }, ctx)).join('\n\n');
    const S = open(file, ctx);
    const answer = (x) => (x === true ? 'yes' : x === false ? 'no' : '?');
    return [`${S.plan.channel} (${S.plan.platform}), times in ${S.plan.timezone}, channel checked: ${S.chan.ok ? 'yes' : 'no'}`, ...S.plan.videos.map((v) => {
      const goal = `${v.visibility}${v.visibility === 'scheduled' ? ` ${v.publishAt}` : ''}`;
      const now = v.status === 'uploaded' ? `on the channel, ${v.landed.visibility}: ${place(v.landed)}` : v.status || 'planned';
      return `${v.id}  ${label(v)}\n    plan: ${goal}; approved: ${v.visibility === S.site.first ? 'not needed' : approved(S, v) ? 'yes' : 'no'}; ${S.site.questions.map((q) => `${SHORT[q]}: ${answer(v[q])}`).join('; ')}\n    now:  ${now}`;
    })].join('\n');
  },
};

export function run(argv, over = {}) {
  const ctx = { home: process.env.AUTOPOST_HOME || path.join(os.homedir(), '.social-autopost'), now: Date.now(), probe: ffprobe, store: disk, ...over };
  const pos = [], opt = {};
  for (let i = 1; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) pos.push(argv[i]);
    else opt[argv[i].slice(2)] = argv[i + 1] !== undefined && !argv[i + 1].startsWith('--') ? argv[++i] : true;
  }
  try {
    const r = (Object.hasOwn(COMMANDS, argv[0] || '') ? COMMANDS[argv[0]] : () => stop(HELP))({ pos, opt }, ctx);
    return typeof r === 'string' ? { code: 0, out: r } : r;
  } catch (e) {
    if (e instanceof Stop) return { code: 2, out: e.message };
    throw e;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const { code, out } = run(process.argv.slice(2));
  console.log(out);
  process.exitCode = code;
}
