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

  new <plan> --channel @handle [--timezone Area/City] <video files...>
  spread <plan> --start 2027-01-05 --time 18:00 [--every 1]   schedule the videos in order, every N days
  check <plan>                        what is missing or wrong
  next <plan>                         the one thing to do now, as JSON
  start <plan> <id>                   just before the upload
  done <plan> <id> --url <link> --visibility <what the site shows> [--publish-at 2027-01-05T18:00]
  fail <plan> <id> --why "..."        only after you looked and the video is not on the channel
  removed <plan> <id>                 the person deleted it on the site; it can be uploaded again
  channel-ok <plan> --words "..."     the person looked at the first private upload and it is right
  approve <plan> [ids...] --words "..."   the person approved these videos (all by default)
  status <plan>                       every video, with its link`;

class Stop extends Error {}
const stop = (m) => { throw new Stop(m); };

// ---------- platforms: add one entry here and one guide in platforms/ ----------
const PLATFORMS = {
  youtube: {
    guide: 'platforms/youtube.md',
    channel: /^(@[^\s@]{3,30}|UC[\w-]{22})$/,
    channelHint: 'an @handle or a UC... channel ID',
    visibilities: ['private', 'unlisted', 'scheduled', 'public'],
    videoId: (url) => (/^https:\/\/(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|shorts\/)|studio\.youtube\.com\/video\/)([\w-]{11})(?=$|[?&/#])/.exec(url) || [])[1],
    link: (id) => `https://youtu.be/${id}`,
    questions: ['madeForKids', 'aiContent', 'paidPromotion'],
    check: checkYouTube,
  },
};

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
  if (typeof v.madeForKids !== 'boolean') bad('"made for kids" has no answer: ask the person, then set madeForKids to true or false');
  if (typeof v.aiContent !== 'boolean') bad('"AI use" (altered or synthetic) has no answer: ask the person, then set aiContent to true or false');
  else if (!v.aiReason) bad('write in aiReason, in one line, why the "AI use" answer is right');
  if (typeof v.paidPromotion !== 'boolean') bad('"paid promotion" has no answer: ask the person, then set paidPromotion to true or false');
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
  const site = PLATFORMS[plan.platform];
  if (!site) stop(`platform "${plan.platform}" is not built; there is: ${Object.keys(PLATFORMS).join(', ')}`);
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

/** What the person approves. Any change to it, or to the files, needs a new yes. */
function approvalHash(S, v) {
  const what = [S.plan.platform, S.plan.channel.toLowerCase(), S.plan.timezone, print(S, v.file), v.title, v.description, v.tags, v.thumbnail ? print(S, v.thumbnail) : null, v.visibility, v.visibility === 'scheduled' ? v.publishAt : null, v.madeForKids, v.aiContent, v.paidPromotion];
  return digest(what);
}
const approved = (S, v) => !!v.approved && v.approved.hash === approvalHash(S, v);
const passed = (S, v) => v.visibility === 'scheduled' && toUtc(v.publishAt, S.plan.timezone) <= S.ctx.now;
/** The texts and answers as they are now. */
const fields = (S, v) => ({ title: v.title, description: v.description || '', tags: v.tags || [], thumbnail: v.thumbnail ? print(S, v.thumbnail) : null, ...Object.fromEntries(S.site.questions.map((q) => [q, v[q]])) });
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
  if (!(v.title || '').trim()) bad('no title');
  if (!site.visibilities.includes(v.visibility)) bad(`visibility must be one of: ${site.visibilities.join(', ')}`);
  if (v.visibility === 'scheduled') {
    const t = toUtc(v.publishAt, plan.timezone);
    if (t === null) bad(`publishAt "${v.publishAt ?? ''}" is not a real time in ${plan.timezone}; write it like 2027-01-05T18:00`);
    else if (t <= ctx.now) bad(`publishAt ${v.publishAt} has passed; ask for a new time`);
    else if (t < ctx.now + 36e5) warn('goes public in under an hour: processing may not be ready');
  }
  if (v.file) media = look(v.file, 'video'); else bad('no video file');
  if (v.thumbnail) thumb = look(v.thumbnail, 'thumbnail'); else warn('no thumbnail: YouTube picks a frame');
  site.check(v, media, thumb, bad, warn);
  if (media && !v.allowRepeat) {
    const fp = print(S, v.file);
    const old = S.chan.uploads.find((u) => u.url && u.fingerprint === fp);
    if (old) bad(`this file is already on the channel: ${old.url} (${old.at.slice(0, 10)}). If a second copy is wanted, set allowRepeat to true`);
    if (plan.videos.some((o) => o !== v && plan.videos.indexOf(o) < plan.videos.indexOf(v) && print(S, o.file || '') === fp)) bad('the same file is in the plan twice');
  }
  if (plan.videos.some((o) => o !== v && o.title && o.title === v.title)) warn('another video in the plan has the same title');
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
  if (open_) return { action: 'verify', id: open_.id, title: open_.title, tell: 'This upload was started and never finished. Look for it on the channel\'s content page before anything else. There: finish it, then "done". Not there: "fail".' };
  const stuck = vids.find((v) => v.status !== 'uploaded' && (v.fails || 0) >= 2);
  if (stuck) return ask(`"${stuck.title}" failed ${stuck.fails} times (${stuck.why}). Tell the person and stop. To try again after a fix, set its fails to 0.`, { id: stuck.id });

  const landed = chan.uploads.filter((u) => u.url);
  if (!chan.ok && landed.length) return ask('The first upload on this channel is private. Give the person the link and ask them to look at it: right channel, title, thumbnail, picture and sound. After their yes: "channel-ok".', { link: landed[0].url });

  for (const v of vids) {
    if (complete(S, v)) continue;
    const landedAlready = v.status === 'uploaded';
    const as = chan.ok ? v.visibility : 'private';
    const set = landedAlready ? pending(S, v) : null;
    const { problems, warnings } = set ? { problems: set.publishAt && passed(S, v) ? [`publishAt ${v.publishAt} has passed; ask for a new time`] : [] } : inspect(S, v);
    if (problems.length) return ask('This video is not ready.', { id: v.id, title: v.title, problems });
    if (as !== 'private' && !approved(S, v)) {
      const waiting = vids.filter((o) => !complete(S, o) && o.visibility !== 'private' && !approved(S, o)).map((o) => o.id);
      return ask('Show the person the plan (status) and ask for a yes before anything goes public. After their yes: "approve".', { waiting });
    }
    if (set) return { action: 'change', id: v.id, link: v.landed.url, now: v.landed.visibility, set };
    const recent = chan.uploads.filter((u) => ctx.now - Date.parse(u.at) < DAY);
    if (recent.length >= cap) return { action: 'wait', until: new Date(Date.parse(recent[recent.length - cap].at) + DAY).toISOString(), tell: `${recent.length} uploads in the last 24 hours; this plan allows ${cap}.` };
    return {
      action: 'upload', id: v.id, channel: plan.channel, guide: site.guide, uploadAs: as,
      why: as === v.visibility ? undefined : `first upload on this channel: private now, "${v.visibility}" after the person checked it`,
      file: S.at(v.file), title: v.title, description: v.description || '', tags: v.tags || [], thumbnail: v.thumbnail ? S.at(v.thumbnail) : null,
      publishAt: as === 'scheduled' ? v.publishAt : undefined, timezone: as === 'scheduled' ? plan.timezone : undefined,
      ...Object.fromEntries(site.questions.map((q) => [q, v[q]])), aiReason: v.aiReason, warnings,
    };
  }
  const live = vids.filter((v) => v.landed?.visibility === 'scheduled' && passed(S, v)).map((v) => ({ id: v.id, link: v.landed.url }));
  if (live.length) return { action: 'check-public', videos: live, tell: 'The publish time has passed. Open each link signed out. Public: "done" with --visibility public. Not public: tell the person.' };
  return { action: 'finished', tell: 'Every video is where the plan wants it.' };
}

const COMMANDS = {
  new({ pos: [file, ...videos], opt }, ctx) {
    if (!file || !videos.length || !opt.channel) stop(HELP);
    const f = path.resolve(file);
    if (ctx.store.read(f) !== null) stop(`${f} is already there; edit it, or pick another name`);
    const site = PLATFORMS[opt.platform || 'youtube'];
    if (!site) stop(`platform "${opt.platform}" is not built; there is: ${Object.keys(PLATFORMS).join(', ')}`);
    if (!site.channel.test(opt.channel)) stop(`--channel must be ${site.channelHint}`);
    writeJson(ctx, f, {
      platform: opt.platform || 'youtube', channel: opt.channel, timezone: opt.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone, maxUploadsPerDay: 7,
      videos: videos.map((v, i) => ({ id: `v${i + 1}`, file: path.resolve(v), title: '', description: '', tags: [], thumbnail: null, visibility: 'private', publishAt: null, madeForKids: null, aiContent: null, aiReason: '', paidPromotion: null })),
    });
    open(f, ctx);
    return `Wrote ${f} with ${videos.length} video(s). Fill in the empty fields, then run check.`;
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
    return todo.map((v) => `${v.id}  ${v.publishAt} ${S.plan.timezone}  ${v.title || path.basename(v.file)}`).join('\n') || 'Nothing left to schedule.';
  },
  check({ pos: [file] }, ctx) {
    const S = open(file, ctx);
    const out = [];
    let n = 0;
    for (const v of S.plan.videos) {
      if (v.status === 'uploaded') continue;
      const { problems, warnings } = inspect(S, v);
      n += problems.length;
      out.push(`${v.id}  ${problems.length ? 'NOT READY' : 'ready'}  ${v.title || path.basename(v.file || '')}`, ...problems.map((p) => `    fix:  ${p}`), ...warnings.map((w) => `    note: ${w}`));
    }
    const days = {};
    for (const v of S.plan.videos) if (v.visibility === 'scheduled' && v.publishAt) days[v.publishAt.slice(0, 10)] = (days[v.publishAt.slice(0, 10)] || 0) + 1;
    for (const [d, c] of Object.entries(days)) if (c > 3) out.push(`note: ${c} videos go public on ${d}. Many similar videos at once can count as spam on YouTube.`);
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
    S.chan.uploads.push({ at, key: v.uploadKey, title: v.title, fingerprint: print(S, v.file) });
    S.save();
    return `Started ${id}. Upload it as ${d.uploadAs}.`;
  },
  done({ pos: [file, id], opt }, ctx) {
    const S = open(file, ctx), v = find(S, id);
    if (!['uploading', 'uploaded'].includes(v.status)) stop(`${id} was never started`);
    const vid = S.site.videoId(String(opt.url || ''));
    if (!vid) stop('--url must be the link of this video');
    if (!S.site.visibilities.includes(opt.visibility)) stop(`--visibility must be what the site shows: ${S.site.visibilities.join(', ')}`);
    if (v.landed && v.landed.videoId !== vid) stop(`${id} is already ${v.landed.url}; this is another video`);
    const twin = S.chan.uploads.find((u) => u.url === S.site.link(vid) && u.key !== v.uploadKey);
    if (twin) stop(`${twin.url} is "${twin.title}", not ${id}`);
    const yes = S.chan.ok && approved(S, v);
    const may = v.status === 'uploading' ? v.uploadAs : yes ? v.visibility : 'private';
    const wentLive = may === 'scheduled' && opt.visibility === 'public' && passed(S, v);
    const asBefore = v.landed?.visibility === opt.visibility && !v.wrong;
    const entry = S.chan.uploads.find((u) => u.key === v.uploadKey) || stop(`the history in ${ctx.home} does not know this upload; was the plan made on another computer?`);
    entry.url = S.site.link(vid);
    if (v.status === 'uploaded' && (yes || v.visibility === 'private')) v.sent = snapshot(S, v);
    v.status = 'uploaded';
    v.landed = { videoId: vid, url: entry.url, visibility: opt.visibility, publishAt: opt['publish-at'], at: new Date(ctx.now).toISOString() };
    delete v.wrong;
    if (opt.visibility !== may && opt.visibility !== 'private' && !wentLive && !asBefore) v.wrong = `WRONG: it is "${opt.visibility}" and only "${may}" was allowed. Set it to private on the site now, run done again, and tell the person.`;
    else if (opt.visibility === 'scheduled' && opt['publish-at'] !== v.publishAt) v.wrong = `WRONG TIME: the plan says ${v.publishAt} (${S.plan.timezone}), the site shows ${opt['publish-at'] || 'nothing you passed in --publish-at'}. Fix it on the site, then run done again.`;
    S.save();
    if (v.wrong) return { code: 1, out: v.wrong };
    return `${id} is on the channel, ${opt.visibility}: ${entry.url}`;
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
    if (entry) delete entry.url;
    for (const k of ['landed', 'wrong', 'sent', 'approved', 'uploadAs', 'uploadKey']) delete v[k];
    v.status = 'planned';
    S.save();
    return `${id} can be uploaded again.`;
  },
  'channel-ok'({ pos: [file], opt }, ctx) {
    const S = open(file, ctx);
    if (typeof opt.words !== 'string') stop('--words "what the person said" is needed. Only the person can say the channel is right');
    if (!S.chan.uploads.some((u) => u.url)) stop('there is no upload to look at yet; the first one goes up private');
    S.chan.ok = { at: new Date(ctx.now).toISOString(), words: opt.words };
    S.save();
    return `${S.plan.channel} is checked. Next: the person approves the plan.`;
  },
  approve({ pos: [file, ...ids], opt }, ctx) {
    const S = open(file, ctx);
    if (typeof opt.words !== 'string') stop('--words "what the person said" is needed. Only the person can approve');
    if (!S.chan.ok) stop('not yet: the first upload on this channel goes up private and the person looks at it first');
    const vids = ids.length ? ids.map((id) => find(S, id)) : S.plan.videos.filter((v) => !complete(S, v));
    for (const v of vids) if (v.status !== 'uploaded') { const { problems } = inspect(S, v); if (problems.length) stop(`${v.id} is not ready: ${problems[0]}`); }
    for (const v of vids) v.approved = { at: new Date(ctx.now).toISOString(), words: opt.words, hash: approvalHash(S, v) };
    S.save();
    return `Approved: ${vids.map((v) => v.id).join(', ') || 'nothing left'}. A change to a video after this needs a new yes.`;
  },
  status({ pos: [file] }, ctx) {
    const S = open(file, ctx);
    const answer = (x) => (x === true ? 'yes' : x === false ? 'no' : '?');
    return [`${S.plan.channel} (${S.plan.platform}), times in ${S.plan.timezone}, channel checked: ${S.chan.ok ? 'yes' : 'no'}`, ...S.plan.videos.map((v) => {
      const goal = `${v.visibility}${v.visibility === 'scheduled' ? ` ${v.publishAt}` : ''}`;
      const now = v.status === 'uploaded' ? `on the channel, ${v.landed.visibility}: ${v.landed.url}` : v.status || 'planned';
      return `${v.id}  ${v.title || '(no title)'}\n    plan: ${goal}; approved: ${v.visibility === 'private' ? 'not needed' : approved(S, v) ? 'yes' : 'no'}; kids: ${answer(v.madeForKids)}; AI: ${answer(v.aiContent)}; paid: ${answer(v.paidPromotion)}\n    now:  ${now}`;
    })].join('\n');
  },
};

export function run(argv, over = {}) {
  const ctx = { home: process.env.AUTOPOST_HOME || path.join(os.homedir(), '.youtube-autopost'), now: Date.now(), probe: ffprobe, store: disk, ...over };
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
