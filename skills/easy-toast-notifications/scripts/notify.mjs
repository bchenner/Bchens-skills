#!/usr/bin/env node
// Turns the end-of-turn notification on or off, and sets it up on a new machine.
//   node notify.mjs on | off | status | test
//   node notify.mjs set seconds=10 "sound=C:\Windows\Media\Windows Notify Calendar.wav"
// "on" copies the hook scripts to ~/.claude/hooks/turn-notify and adds one Stop hook to
// ~/.claude/settings.json; "off" removes that hook and leaves the scripts. Nothing else in the
// settings file changes, and a copy of it is kept as settings.json.turn-notify.bak before each write.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLAUDE = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')
const SETTINGS = path.join(CLAUDE, 'settings.json')
const DIR = path.join(CLAUDE, 'hooks', 'turn-notify')
const CONFIG = path.join(DIR, 'config.json')
const LOG = path.join(DIR, 'notify.log')
const WINDOWS = process.platform === 'win32'
// Every command this skill writes contains MARK. LEGACY is the first, hand-made version.
const MARK = 'turn-notify'
const LEGACY = 'stop-toast.ps1'
const DEFAULTS = {
  seconds: 10,
  sound: WINDOWS ? 'C:\\Windows\\Media\\Windows Notify Calendar.wav'
    : process.platform === 'darwin' ? '/System/Library/Sounds/Glass.aiff' : '/usr/share/sounds/freedesktop/stereo/complete.oga',
}

const fail = (msg) => { console.error(msg); process.exit(1) }
const slash = (p) => p.replace(/\\/g, '/')
// Claude Code runs hooks in bash, Git Bash on Windows.
const command = () => (WINDOWS
  ? `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "${slash(DIR)}/notify.ps1" 2>/dev/null || true`
  : `bash "${DIR}/notify.sh" 2>/dev/null || true`)
const ours = (h) => typeof h?.command === 'string' && (h.command.includes(MARK) || h.command.includes(LEGACY))

function readSettings() {
  if (!fs.existsSync(SETTINGS)) return {}
  try { return JSON.parse(fs.readFileSync(SETTINGS, 'utf8')) } catch (e) { fail(`${SETTINGS} is not valid JSON (${e.message}). Fix it first; nothing changed.`) }
}
function writeSettings(settings) {
  fs.mkdirSync(CLAUDE, { recursive: true })
  if (fs.existsSync(SETTINGS)) fs.copyFileSync(SETTINGS, `${SETTINGS}.turn-notify.bak`)
  fs.writeFileSync(SETTINGS, `${JSON.stringify(settings, null, 2)}\n`)
}
// Removes this skill's Stop hook and drops groups and keys it leaves empty.
function withoutOurs(settings) {
  const stop = (settings.hooks?.Stop || []).map((g) => ({ ...g, hooks: (g.hooks || []).filter((h) => !ours(h)) })).filter((g) => g.hooks.length)
  const hooks = { ...settings.hooks }
  if (stop.length) hooks.Stop = stop
  else delete hooks.Stop
  const out = { ...settings, hooks }
  if (!Object.keys(hooks).length) delete out.hooks
  return out
}
const isOn = (settings) => (settings.hooks?.Stop || []).some((g) => (g.hooks || []).some((h) => typeof h.command === 'string' && h.command.includes(MARK)))
const readConfig = () => { try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CONFIG, 'utf8')) } } catch { return { ...DEFAULTS } } }

function install() {
  fs.mkdirSync(DIR, { recursive: true })
  for (const f of WINDOWS ? ['notify.ps1', 'worker.ps1'] : ['notify.sh']) fs.copyFileSync(path.join(SKILL, 'hooks', f), path.join(DIR, f))
  if (!WINDOWS) fs.chmodSync(path.join(DIR, 'notify.sh'), 0o755)
  if (!fs.existsSync(CONFIG)) fs.writeFileSync(CONFIG, `${JSON.stringify(DEFAULTS, null, 2)}\n`)
  // The first version lived at ~/.claude/hooks/stop-toast.ps1; this replaces it.
  fs.rmSync(path.join(CLAUDE, 'hooks', LEGACY), { force: true })
}

function status() {
  const settings = readSettings()
  const c = readConfig()
  console.log(`Toast notifications: ${isOn(settings) ? 'on' : 'off'}`)
  console.log(`Shows for ${c.seconds} s with ${c.sound}`)
  console.log(`Hook scripts: ${fs.existsSync(DIR) ? DIR : 'not installed'}`)
  if (fs.existsSync(LOG)) console.log(`Last log lines (${LOG}):\n${fs.readFileSync(LOG, 'utf8').trim().split('\n').slice(-6).join('\n')}`)
}

function test() {
  if (!fs.existsSync(DIR)) fail('Not installed yet. Run "on" first.')
  const input = JSON.stringify({ hook_event_name: 'Stop', session_id: 'test', cwd: process.cwd(), transcript_path: '', stop_hook_active: false })
  const r = WINDOWS
    ? spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(DIR, 'notify.ps1')], { input, encoding: 'utf8' })
    : spawnSync('bash', [path.join(DIR, 'notify.sh')], { input, encoding: 'utf8' })
  if (r.status !== 0) fail(`The hook failed: ${r.stderr || r.error?.message || `exit ${r.status}`}`)
  console.log(`Sent a test notification for "${path.basename(process.cwd())}". The log is ${LOG}.`)
}

function set(pairs) {
  const c = readConfig()
  for (const pair of pairs) {
    const [key, ...rest] = pair.split('=')
    const value = rest.join('=')
    if (key === 'seconds') {
      const n = Number(value)
      if (!Number.isInteger(n) || n < 1 || n > 60) fail('seconds is a whole number from 1 to 60.')
      c.seconds = n
    } else if (key === 'sound') {
      if (!fs.existsSync(value)) fail(`No sound file at ${value}.`)
      c.sound = value
    } else fail(`Unknown setting "${key}". Use seconds=<1-60> or sound=<path to a sound file>.`)
  }
  fs.mkdirSync(DIR, { recursive: true })
  fs.writeFileSync(CONFIG, `${JSON.stringify(c, null, 2)}\n`)
  console.log(`Saved: ${c.seconds} s, ${c.sound}`)
}

const [action, ...args] = process.argv.slice(2)
if (action === 'on') {
  install()
  const settings = withoutOurs(readSettings())
  settings.hooks = { ...settings.hooks, Stop: [...(settings.hooks?.Stop || []), { hooks: [{ type: 'command', command: command(), async: true }] }] }
  writeSettings(settings)
  status()
} else if (action === 'off') {
  writeSettings(withoutOurs(readSettings()))
  status()
} else if (action === 'status') status()
else if (action === 'test') test()
else if (action === 'set') set(args)
else fail('Use: on | off | status | test | set seconds=<1-60> sound=<file>')
