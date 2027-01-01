#!/usr/bin/env node
// Tests the posting plan with made-up files in a temp folder. No browser, no network, no real history.
// node selftest.mjs        everything
// node selftest.mjs plan   the rules, on YouTube (under a second)
// node selftest.mjs sites  what is different on TikTok, Instagram and Facebook (under a second)
// node selftest.mjs real   the command line and ffprobe only
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, toUtc } from './plan.mjs';

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'autopost-'));
const P = path.join(T, 'plan.json');
const home = path.join(T, 'home');
let now = Date.parse('2027-01-04T15:00:00Z');
let shape = { seconds: 60, width: 1920, height: 1080 };
let failed = 0, passedN = 0;

// Plans live in memory here: rewriting a real file this often is slow under a virus scanner. realTools() uses the disk.
const mem = new Map();
const store = { read: (f) => mem.get(f) ?? null, write: (f, text) => { mem.set(f, text); } };
const go = (...argv) => run(argv, { home, now, probe: () => shape, store });
const next = (p = P) => JSON.parse(go('next', p).out);
const edit = (fn, p = P, s = store) => { const plan = JSON.parse(s.read(p)); fn(plan); s.write(p, JSON.stringify(plan)); };
const ok = (label, pass, got) => { if (pass) passedN++; else { failed++; console.log(`FAIL  ${label}\n      got: ${typeof got === 'string' ? got : JSON.stringify(got)}`); } };
const says = (label, r, code, ...has) => ok(label, r.code === code && has.every((h) => r.out.includes(h)), r);
const file = (name, text) => { const f = path.join(T, name); fs.writeFileSync(f, text); return f; };
const url = (n) => `https://youtu.be/${String(n).padStart(11, 'x')}`;
const ready = (v) => Object.assign(v, { title: `Video ${v.id}`, description: 'Text', madeForKids: false, aiContent: true, aiReason: 'AI people that look real', paidPromotion: false });

const part = process.argv[2] || 'all';
const t0 = Date.now();

function planRules() {
  const a = file('a.mp4', 'aaa'), b = file('b.mp4', 'bbb'), c = file('c.mp4', 'ccc');

  // making and checking a plan
  says('no command shows the help', go(), 2, 'Usage');
  says('an object method is not a command', go('constructor'), 2, 'Usage');
  says('a bad channel is refused', go('new', P, a, '--channel', 'mychannel'), 2, '@handle');
  ok('a refused plan is not written', !mem.has(P));
  says('an unbuilt platform is refused', go('new', P, a, '--channel', '@me_x', '--platform', 'constructor'), 2, 'not built', 'tiktok, instagram, facebook');
  says('new', go('new', P, a, b, c, '--channel', '@Me_x', '--timezone', 'America/New_York'), 0, '3 video(s)');
  says('new never overwrites a plan', go('new', P, a, '--channel', '@me_x'), 2, 'already there');
  says('empty answers are found', go('check', P), 1, 'no title', '"made for kids" has no answer', '"AI use"', '"paid promotion"');
  ok('nothing is uploaded with open questions', next().action === 'ask' && next().problems.length >= 4, next());
  edit((p) => p.videos.forEach(ready));
  says('a filled plan is ready', go('check', P), 0, 'Ready.');

  const one = (label, change, ...has) => { const keep = mem.get(P); edit((p) => change(p.videos[0], p)); says(label, go('check', P), 1, ...has); mem.set(P, keep); };
  one('a long title', (v) => { v.title = 'x'.repeat(101); }, '101 characters');
  one('a long description', (v) => { v.description = 'x'.repeat(5001); }, '5001');
  one('angle brackets', (v) => { v.title = 'a > b'; }, '< or >');
  one('too many tags, spaces cost two more', (v) => { v.tags = Array.from({ length: 50 }, () => 'ab cd ef'); }, '549 characters');
  one('an AI answer without a reason', (v) => { v.aiReason = ''; }, 'aiReason');
  one('a missing file', (v) => { v.file = 'gone.mp4'; }, 'not found');
  one('the same file twice', (v, p) => { p.videos[1].file = v.file; }, 'in the plan twice');
  one('a time that has passed', (v) => { v.visibility = 'scheduled'; v.publishAt = '2027-01-04T09:00'; }, 'has passed');
  one('a word that is not a visibility', (v) => { v.visibility = 'live'; }, 'visibility must be');
  one('a thumbnail that is not an image', (v) => { v.thumbnail = b; }, 'JPG or PNG');
  shape = null; says('an unreadable video', go('check', P), 1, 'unfinished export');
  shape = 'missing'; says('without ffprobe it only notes that', go('check', P), 0, 'ffprobe is not installed');
  shape = { seconds: 1000, width: 1920, height: 1080 }; says('a long video needs verification', go('check', P), 0, 'youtube.com/verify');
  shape = { seconds: 60, width: 1080, height: 1920 }; says('a short tall video is a Short', go('check', P), 0, 'as a Short');
  shape = { seconds: 60, width: 1920, height: 1080 };

  // time
  ok('winter time', toUtc('2027-01-05T18:00', 'America/New_York') === Date.parse('2027-01-05T23:00:00Z'));
  ok('summer time', toUtc('2027-07-05T18:00', 'America/New_York') === Date.parse('2027-07-05T22:00:00Z'));
  ok('half-hour zone', toUtc('2027-01-05T18:00', 'Asia/Kolkata') === Date.parse('2027-01-05T12:30:00Z'));
  ok('an hour the clock skips', toUtc('2027-03-14T02:30', 'America/New_York') === null);
  ok('a day that does not exist', toUtc('2027-02-30T10:00', 'UTC') === null);
  says('spread, one a day', go('spread', P, '--start', '2027-01-30', '--time', '18:00'), 0, 'v1  2027-01-30T18:00', 'v2  2027-01-31T18:00', 'v3  2027-02-01T18:00');
  says('spread refuses a bad time', go('spread', P, '--start', '2027-01-30', '--time', '25:00'), 2, 'not a real time');

  // the first upload on a channel is private, and nothing goes public before a yes
  says('approve is refused before the first private upload', go('approve', P, '--words', 'yes'), 2, 'goes up private');
  says('channel-ok is refused before the first upload', go('channel-ok', P, '--words', 'yes'), 2, 'no upload');
  ok('the first upload is private although the plan says scheduled', next().action === 'upload' && next().uploadAs === 'private' && next().id === 'v1' && /first upload/.test(next().why), next());
  says('a later video cannot jump the line', go('start', P, 'v2'), 2, 'not now');
  says('start', go('start', P, 'v1'), 0, 'as private');
  ok('an unfinished upload is looked up before a retry', next().action === 'verify', next());
  says('done needs a real link', go('done', P, 'v1', '--url', 'https://evil.example/watch?v=xxxxxxxxxx1', '--visibility', 'private'), 2, '--url');
  says('public by mistake is caught', go('done', P, 'v1', '--url', url(1), '--visibility', 'public'), 1, 'Set it to private');
  ok('and nothing else happens until it is fixed', next().action === 'fix' && next().id === 'v1', next());
  says('done', go('done', P, 'v1', '--url', url(1), '--visibility', 'private'), 0, url(1));
  ok('then it waits for the person', next().action === 'ask' && next().link === url(1), next());
  says('channel-ok needs the words of the person', go('channel-ok', P), 2, '--words');
  says('channel-ok', go('channel-ok', P, '--words', 'looks right'), 0);
  ok('nothing goes public without approval', next().action === 'ask' && next().waiting.join() === 'v1,v2,v3', next());
  says('approve', go('approve', P, '--words', 'yes, all three'), 0, 'v1, v2, v3');
  ok('the first video now gets its planned time', next().action === 'change' && next().set.visibility === 'scheduled' && next().set.publishAt === '2027-01-30T18:00' && !('title' in next().set), next());
  says('a wrong time on the site is caught', go('done', P, 'v1', '--url', url(1), '--visibility', 'scheduled', '--publish-at', '2027-01-30T06:00'), 1, 'WRONG TIME');
  says('the right time passes', go('done', P, 'v1', '--url', url(1), '--visibility', 'scheduled', '--publish-at', '2027-01-30T18:00'), 0);
  ok('the next one goes up scheduled', next().action === 'upload' && next().id === 'v2' && next().uploadAs === 'scheduled', next());

  // a change after the yes needs a new yes
  const same = mem.get(P);
  for (const [label, change] of [['title', (v) => { v.title = 'New'; }], ['time', (v) => { v.publishAt = '2027-02-02T18:00'; }], ['visibility', (v) => { v.visibility = 'public'; }], ['AI answer', (v) => { v.aiContent = false; }]]) {
    edit((p) => change(p.videos[1]));
    ok(`changing the ${label} cancels the approval`, next().action === 'ask' && next().waiting.join() === 'v2', next());
    mem.set(P, same);
  }
  fs.writeFileSync(b, 'bbb, new export');
  ok('a new export cancels the approval', next().action === 'ask', next());
  fs.writeFileSync(b, 'bbb');
  ok('and the old state is good again', next().action === 'upload', next());

  // the person changes a title after the upload
  mem.set(P, mem.get(P).replaceAll('Video v1', 'Better title')); // a search and replace over the whole file, the way an agent may do it
  ok('a new title for a scheduled video needs a yes', next().action === 'ask' && next().waiting.join() === 'v1', next());
  says('and is no false alarm', go('done', P, 'v1', '--url', url(1), '--visibility', 'scheduled', '--publish-at', '2027-01-30T18:00'), 0);
  go('approve', P, 'v1', '--words', 'yes');
  ok('then only the title changes on the site', next().action === 'change' && JSON.stringify(next().set) === '{"title":"Better title"}', next());
  go('done', P, 'v1', '--url', url(1), '--visibility', 'scheduled', '--publish-at', '2027-01-30T18:00');
  ok('and then the plan goes on', next().action === 'upload' && next().id === 'v2', next());

  // failures, limits, moving the plan
  go('start', P, 'v2');
  says('done refuses the link of another video', go('done', P, 'v2', '--url', url(1), '--visibility', 'scheduled', '--publish-at', '2027-01-31T18:00'), 2, 'not v2');
  says('first failure', go('fail', P, 'v2', '--why', 'page froze'), 0, 'once more');
  go('start', P, 'v2');
  says('second failure stops', go('fail', P, 'v2', '--why', 'page froze'), 0, 'Stop');
  ok('and next says so', next().action === 'ask' && /failed 2 times/.test(next().tell), next());
  edit((p) => { p.videos[1].fails = 0; p.maxUploadsPerDay = 3; });
  ok('the daily limit counts failed tries', next().action === 'wait' && next().until === '2027-01-05T15:00:00.000Z', next());
  now += 864e5 + 1;
  ok('a day later it goes on', next().action === 'upload' && next().id === 'v2', next());
  const moved = path.join(T, 'sub', 'moved.json');
  go('start', P, 'v2'); mem.set(moved, mem.get(P)); mem.delete(P);
  says('a moved plan still knows its uploads', go('done', moved, 'v2', '--url', url(2), '--visibility', 'scheduled', '--publish-at', '2027-01-31T18:00'), 0, url(2));
  edit((p) => { p.maxUploadsPerDay = 40; }, moved);
  says('more than 15 a day is refused', go('next', moved), 2, 'official API');
  edit((p) => { p.maxUploadsPerDay = 7; }, moved);
  go('start', moved, 'v3'); go('done', moved, 'v3', '--url', url(3), '--visibility', 'scheduled', '--publish-at', '2027-02-01T18:00');
  ok('the plan is finished', next(moved).action === 'finished', next(moved));
  now = Date.parse('2027-01-31T12:00:00Z');
  ok('after the publish time it asks to look', next(moved).action === 'check-public' && next(moved).videos.length === 1, next(moved));
  says('and accepts public', go('done', moved, 'v1', '--url', url(1), '--visibility', 'public'), 0, 'public');
  ok('then that one is done', next(moved).action === 'finished', next(moved));
  says('status', go('status', moved), 0, 'channel checked: yes', url(3), 'AI: yes');

  // a second plan on the same channel, and a new channel
  const Q = path.join(T, 'q.json'), R = path.join(T, 'r.json');
  go('new', Q, a, '--channel', '@me_x', '--timezone', 'UTC'); edit((p) => { ready(p.videos[0]).visibility = 'public'; }, Q);
  says('a file that is already up is not posted again', go('check', Q), 1, 'already on the channel', url(1));
  edit((p) => { p.videos[0].allowRepeat = true; }, Q);
  ok('a checked channel still needs a yes for public', next(Q).action === 'ask' && next(Q).waiting.join() === 'v1', next(Q));
  go('approve', Q, '--words', 'yes');
  ok('then public works at once', next(Q).uploadAs === 'public', next(Q));
  go('new', R, a, '--channel', '@other', '--timezone', 'UTC'); edit((p) => { ready(p.videos[0]).visibility = 'public'; }, R);
  ok('another channel starts private again', next(R).uploadAs === 'private', next(R));
  go('start', R, 'v1'); go('done', R, 'v1', '--url', url(4), '--visibility', 'private');
  ok('the person looks at it', next(R).action === 'ask' && next(R).link === url(4), next(R));
  says('they deleted it on the site', go('removed', R, 'v1'), 0, 'again');
  ok('it starts private again', next(R).action === 'upload' && next(R).uploadAs === 'private', next(R));
  ok('no login is stored', !/password|cookie|token|secret/i.test(mem.get(path.join(home, 'history.json'))));

}

// TikTok, Instagram, Facebook: the same rules, with another first step, other limits and links that come later
function siteRules() {
  shape = { seconds: 60, width: 1080, height: 1920 };
  const a = file('sa.mp4', 'saa'), b = file('sb.mp4', 'sbb'), wmv = file('sc.wmv', 'scc');
  const fill = (v) => Object.assign(v, { caption: `Caption ${v.id}`, aiContent: true, aiReason: 'AI people that look real', paidPromotion: false, ...('ownBrand' in v && { ownBrand: false }) });
  const make = (name, platform, channel, files = [a, b]) => { const p = path.join(T, name); says(`${platform}: new`, go('new', p, ...files, '--platform', platform, '--channel', channel, '--timezone', 'UTC'), 0); return p; };
  const one = (p, label, change, code, ...has) => { const keep = mem.get(p); edit((x) => change(x.videos[0], x), p); says(label, go('check', p), code, ...has); mem.set(p, keep); };
  const plan = (p) => JSON.parse(mem.get(p));

  // TikTok
  const K = make('k.json', 'tiktok', '@My.Name');
  ok('tiktok: a plan has a caption and no title', plan(K).videos[0].caption === '' && !('title' in plan(K).videos[0]) && !('madeForKids' in plan(K).videos[0]) && plan(K).videos[0].visibility === 'private', plan(K));
  says('tiktok: empty answers are found', go('check', K), 1, '"AI use"', '"paid promotion"', '"your brand"', 'no caption');
  edit((p) => p.videos.forEach(fill), K);
  says('tiktok: a filled plan is ready', go('check', K), 0, 'Ready.', 'TikTok picks a frame');
  one(K, 'tiktok: a very long caption', (v) => { v.caption = 'x'.repeat(4001); }, 1, '4001');
  one(K, 'tiktok: a long caption is a note', (v) => { v.caption = 'x'.repeat(2300); }, 0, '2200');
  one(K, 'tiktok: branded content cannot be the private first post', (v) => { v.paidPromotion = true; v.visibility = 'public'; }, 1, 'Only you');
  one(K, 'tiktok: too soon', (v) => { v.visibility = 'scheduled'; v.publishAt = '2027-01-04T15:10'; }, 1, '15 minutes');
  one(K, 'tiktok: unlisted does not exist there', (v) => { v.visibility = 'unlisted'; }, 1, 'visibility must be');
  shape = { seconds: 3700, width: 1920, height: 1080 };
  one(K, 'tiktok: too long, and wide', () => {}, 1, 'over 60 minutes', 'not vertical');
  shape = { seconds: 60, width: 1080, height: 1920 };
  go('spread', K, '--start', '2027-01-10', '--time', '18:00', '--every', '40');
  says('tiktok: a time after the window is a note', go('check', K), 0, '30 days ahead at most', '2027-01-20 18:00');
  ok('tiktok: the first one is private', next(K).uploadAs === 'private' && next(K).caption === 'Caption v1' && !('title' in next(K)), next(K));
  go('start', K, 'v1');
  says('tiktok: the link of another account is refused', go('done', K, 'v1', '--url', 'https://www.tiktok.com/@other/video/7512345678901234567', '--visibility', 'private'), 2, '@My.Name');
  says('tiktok: done', go('done', K, 'v1', '--url', 'https://www.tiktok.com/@my.name/video/7512345678901234567?lang=en', '--visibility', 'private'), 0, 'https://www.tiktok.com/@My.Name/video/7512345678901234567');
  go('channel-ok', K, '--words', 'fine');
  ok('tiktok: the yes covers the second upload of the first video', next(K).action === 'ask' && next(K).deleteAndUploadAgain.join() === 'v1' && next(K).waiting.join() === 'v1,v2', next(K));
  go('approve', K, '--words', 'yes');
  ok('tiktok: a private copy cannot be scheduled, so it is replaced', next(K).action === 'replace' && next(K).id === 'v1', next(K));
  says('tiktok: after the delete', go('removed', K, 'v1'), 0);
  ok('tiktok: it goes up scheduled without a new yes', next(K).action === 'upload' && next(K).id === 'v1' && next(K).uploadAs === 'scheduled', next(K));
  go('start', K, 'v1');
  says('tiktok: scheduled has no link yet', go('done', K, 'v1', '--visibility', 'scheduled', '--publish-at', '2027-01-10T18:00'), 0, 'no public link yet');
  ok('tiktok: the next one waits for the window', next(K).action === 'wait' && next(K).until === '2027-01-20T18:00:00.000Z', next(K));
  const before = now; now = Date.parse('2027-01-10T19:00:00Z');
  ok('tiktok: published videos are looked at first', next(K).action === 'check-public' && next(K).videos[0].id === 'v1', next(K));
  says('tiktok: public needs the link', go('done', K, 'v1', '--visibility', 'public'), 2, '--url');
  says('tiktok: public with its link', go('done', K, 'v1', '--visibility', 'public', '--url', 'https://www.tiktok.com/@my.name/video/7512345678901234999'), 0);
  now = Date.parse('2027-01-21T00:00:00Z');
  ok('tiktok: in the window it goes on', next(K).action === 'upload' && next(K).id === 'v2' && next(K).uploadAs === 'scheduled', next(K));
  now = before;

  // Instagram
  const I = make('i.json', 'instagram', '@my_name');
  edit((p) => p.videos.forEach((v) => { fill(v).visibility = 'public'; }), I);
  says('instagram: a filled plan is ready', go('check', I), 0, 'Ready.');
  one(I, 'instagram: hashtags', (v) => { v.caption = '#a #b #c #d #e #f'; }, 0, '6 hashtags', 'to 5');
  one(I, 'instagram: far too many hashtags', (v) => { v.caption = Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' '); }, 1, '31 hashtags');
  one(I, 'instagram: a long caption', (v) => { v.caption = 'x'.repeat(2201); }, 1, '2201');
  one(I, 'instagram: a file type it does not take', (v) => { v.file = wmv; }, 1, 'MP4 or MOV');
  one(I, 'instagram: the paid label may need the app', (v) => { v.paidPromotion = true; }, 0, 'paid partnership label');
  one(I, 'instagram: there is no private post', (v) => { v.visibility = 'private'; }, 1, 'draft, scheduled, public');
  shape = { seconds: 200, width: 1080, height: 1920 };
  one(I, 'instagram: over 3 minutes', () => {}, 0, 'does not recommend');
  shape = { seconds: 60, width: 1080, height: 1920 };
  ok('instagram: the first one is a draft', next(I).uploadAs === 'draft' && /draft now/.test(next(I).why), next(I));
  says('instagram: approve waits for the draft', go('approve', I, '--words', 'yes'), 2, 'as a draft');
  go('start', I, 'v1');
  says('instagram: public by mistake is caught', go('done', I, 'v1', '--url', 'https://www.instagram.com/reel/DAbc_123-x/', '--visibility', 'public'), 1, 'only "draft" was allowed', 'whether to delete it');
  ok('instagram: and blocks the plan', next(I).action === 'fix', next(I));
  says('instagram: deleted', go('removed', I, 'v1'), 0);
  go('start', I, 'v1');
  says('instagram: a draft needs no link', go('done', I, 'v1', '--visibility', 'draft'), 0, 'no public link yet');
  ok('instagram: the person looks at the draft', next(I).action === 'ask' && /a draft, so nothing is public/.test(next(I).tell) && next(I).title === 'Caption v1', next(I));
  go('channel-ok', I, '--words', 'good'); go('approve', I, 'v1', '--words', 'yes, post it');
  ok('instagram: then the draft goes out', next(I).action === 'change' && next(I).set.visibility === 'public', next(I));
  says('instagram: public needs the link', go('done', I, 'v1', '--visibility', 'public'), 2, '--url');
  says('instagram: a link with the name in it', go('done', I, 'v1', '--visibility', 'public', '--url', 'https://www.instagram.com/my_name/reel/DAbc_123-x/?hl=en'), 0, 'https://www.instagram.com/reel/DAbc_123-x/');
  const I2 = make('i2.json', 'instagram', '@my_name', [a]);
  edit((p) => p.videos.forEach(fill), I2);
  says('instagram: the same file again is refused', go('check', I2), 1, 'already on the channel');

  // Facebook
  const F = make('f.json', 'facebook', '100123456789', [a]);
  edit((p) => p.videos.forEach(fill), F);
  shape = { seconds: 2, width: 1920, height: 1080 };
  one(F, 'facebook: under 3 seconds', () => {}, 1, 'under 3 seconds');
  shape = { seconds: 5000, width: 1920, height: 1080 };
  one(F, 'facebook: any length and shape', () => {}, 0, 'Ready.');
  shape = { seconds: 60, width: 1080, height: 1920 };
  edit((p) => { Object.assign(p.videos[0], { visibility: 'scheduled', publishAt: '2027-01-08T18:00' }); }, F);
  go('start', F, 'v1'); go('done', F, 'v1', '--visibility', 'draft'); go('channel-ok', F, '--words', 'ok'); go('approve', F, '--words', 'ok');
  ok('facebook: a draft can be scheduled', next(F).action === 'change' && next(F).set.publishAt === '2027-01-08T18:00', next(F));
  says('facebook: a wrong time is caught', go('done', F, 'v1', '--visibility', 'scheduled', '--publish-at', '2027-01-08T06:00'), 1, 'WRONG TIME');
  says('facebook: scheduled', go('done', F, 'v1', '--visibility', 'scheduled', '--publish-at', '2027-01-08T18:00'), 0);
  ok('facebook: finished for now', next(F).action === 'finished', next(F));
  for (const [label, link, good] of [['a reel link', 'https://www.facebook.com/reel/1234567890123', true], ['a video link', 'https://www.facebook.com/my.page/videos/1234567890123/', true], ['a watch link', 'https://www.facebook.com/watch/?v=1234567890123', true], ['a look-alike site', 'https://facebook.com.evil.example/reel/1234567890123', false], ['a share link without a number', 'https://www.facebook.com/share/r/AbC123/', false]]) {
    const keep = [mem.get(F), mem.get(path.join(home, 'history.json'))];
    now = Date.parse('2027-01-08T19:00:00Z');
    says(`facebook: ${label}`, go('done', F, 'v1', '--visibility', 'public', '--url', link), good ? 0 : 2, good ? 'https://www.facebook.com/reel/1234567890123' : '--url');
    now = before; mem.set(F, keep[0]); mem.set(path.join(home, 'history.json'), keep[1]);
  }

  // the same videos on another platform
  const Y = path.join(T, 'y.json'), C = path.join(T, 'copy.json');
  go('new', Y, a, b, '--channel', '@me_y', '--timezone', 'UTC');
  edit((p) => { ready(p.videos[0]); ready(p.videos[1]).aiContent = false; Object.assign(p.videos[0], { visibility: 'scheduled', publishAt: '2027-01-09T18:00' }); p.videos[1].visibility = 'unlisted'; }, Y);
  says('copy to another platform', go('copy', Y, C, '--platform', 'tiktok', '--channel', '@me_y'), 0, 'Nothing is approved');
  const [c1, c2] = plan(C).videos;
  ok('copy keeps the text, the time and a yes', c1.caption === 'Video v1\n\nText' && c1.publishAt === '2027-01-09T18:00' && c1.aiContent === true && !!c1.aiReason, c1);
  ok('copy asks a no again, and starts safe', c2.aiContent === null && c2.visibility === 'private' && c2.ownBrand === null, c2);
  says('copy never overwrites', go('copy', Y, C, '--platform', 'tiktok', '--channel', '@me_y'), 2, 'already there');
  says('status of several plans', go('status', Y, C), 0, '@me_y (youtube)', '@me_y (tiktok)', 'own brand: ?', 'kids: no');
}

// the real command line once, then the real ffprobe when ffmpeg is there
function realTools() {
  const a = file('real.mp4', 'aaa'), L = path.join(T, 'line.json');
  const cli = (...x) => { try { return { code: 0, out: execFileSync(process.execPath, [fileURLToPath(new URL('./plan.mjs', import.meta.url)), ...x], { encoding: 'utf8', env: { ...process.env, AUTOPOST_HOME: home } }) }; } catch (e) { return { code: e.status, out: String(e.stdout) }; } };
  says('the command line works', cli('new', L, a, '--channel', '@line', '--timezone', 'UTC'), 0, '1 video(s)');
  const real = (...x) => run(x, { home });
  const file2 = { read: (f) => fs.readFileSync(f, 'utf8'), write: (f, text) => fs.writeFileSync(f, text) };
  says('a plan and its history are saved to disk', real('spread', L, '--start', '2099-01-05', '--time', '18:00'), 0, '2099-01-05T18:00');
  ok('and can be read back', JSON.parse(file2.read(L)).videos[0].publishAt === '2099-01-05T18:00' && !!JSON.parse(file2.read(path.join(home, 'history.json'))).channels['youtube:@line'] && !fs.existsSync(`${L}.tmp`));
  says('a missing plan is a plain message', real('status', path.join(T, 'no.json')), 2, 'there is no file');
  let ffmpeg = true;
  const clip = path.join(T, 'clip.mp4'), pic = path.join(T, 'small.png'), C = path.join(T, 'clip.json');
  try { execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=teal:s=180x320:d=1:r=5', '-f', 'lavfi', '-i', 'color=c=teal:s=320x180', '-map', '0', clip, '-map', '1', '-frames:v', '1', pic], { stdio: 'ignore', timeout: 60000 }); } catch { ffmpeg = false; }
  if (ffmpeg) {
    real('new', C, clip, '--channel', '@other', '--timezone', 'UTC');
    edit((p) => { ready(p.videos[0]).thumbnail = pic; }, C, file2);
    says('ffprobe reads a real Short and a small thumbnail', real('check', C), 1, 'as a Short', '320x180');
    fs.writeFileSync(clip, fs.readFileSync(clip).subarray(0, 700));
    says('ffprobe finds a cut-off export', real('check', C), 1, 'unfinished export');
  } else console.log('skip  ffmpeg could not make a test clip, so the real ffprobe was not tested');
}

try {
  if (part === 'all' || part === 'plan') planRules();
  now = Date.parse('2027-01-04T15:00:00Z');
  if (part === 'all' || part === 'sites') siteRules();
  if (part === 'all' || part === 'real') realTools();
} finally { fs.rmSync(T, { recursive: true, force: true }); }

console.log(failed ? `${failed} failed, ${passedN} passed` : `All ${passedN} checks passed (${part}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exitCode = failed ? 1 : 0;
