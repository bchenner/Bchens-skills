#!/usr/bin/env node
// Tests the posting plan with made-up files in a temp folder. No browser, no network, no real history.
// node selftest.mjs        everything
// node selftest.mjs plan   the rules only (under a second)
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
  says('an unbuilt platform is refused', go('new', P, a, '--channel', '@me_x', '--platform', 'tiktok'), 2, 'not built');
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
  if (part !== 'real') planRules();
  if (part !== 'plan') realTools();
} finally { fs.rmSync(T, { recursive: true, force: true }); }

console.log(failed ? `${failed} failed, ${passedN} passed` : `All ${passedN} checks passed (${part}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exitCode = failed ? 1 : 0;
