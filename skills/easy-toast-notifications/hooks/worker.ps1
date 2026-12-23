# Shows the end-of-turn toast for a set time and plays the sound. Started hidden by notify.ps1.
# Settings come from config.json beside it; each step is written to notify.log.
param([string]$Data)
$ErrorActionPreference = 'SilentlyContinue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$logFile = Join-Path $here 'notify.log'
function Write-Log([string]$text) {
  try {
    Add-Content -LiteralPath $logFile -Value ('{0:yyyy-MM-dd HH:mm:ss} {1}' -f (Get-Date), $text) -Encoding UTF8
    $lines = Get-Content -LiteralPath $logFile
    if ($lines.Count -gt 300) { $lines | Select-Object -Last 200 | Set-Content -LiteralPath $logFile -Encoding UTF8 }
  } catch {}
}

$note = @{ title = 'Claude Code'; body = 'Claude finished. Your turn.' }
try { $note = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Data)) | ConvertFrom-Json } catch {}
$config = $null
try { $config = Get-Content -LiteralPath (Join-Path $here 'config.json') -Raw | ConvertFrom-Json } catch {}
$seconds = 10
if ($config.seconds) { $seconds = [int]$config.seconds }
$sound = 'C:\Windows\Media\Windows Notify Calendar.wav'
if ($config.sound) { $sound = [string]$config.sound }
$clock = [Diagnostics.Stopwatch]::StartNew()

$notifier = $null
$toast = $null
try {
  [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
  [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null
  $t = [Security.SecurityElement]::Escape([string]$note.title)
  $b = [Security.SecurityElement]::Escape([string]$note.body)
  # A long toast stays about 25 s; the worker hides it once the set time is up. The toast is silent:
  # the sound below plays even when Do Not Disturb mutes toast sounds.
  $xml = New-Object Windows.Data.Xml.Dom.XmlDocument
  $xml.LoadXml("<toast duration='long'><visual><binding template='ToastGeneric'><text>$t</text><text>$b</text></binding></visual><audio silent='true'/></toast>")
  $toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
  # Windows PowerShell's registered app id, so the toast shows without installing anything.
  $notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe')
  $notifier.Show($toast)
  Write-Log "toast shown: $($note.title) / $($note.body)"
} catch { Write-Log "toast failed: $($_.Exception.Message)" }

try {
  if (-not (Test-Path -LiteralPath $sound)) { throw "no sound file at $sound" }
  $player = New-Object Media.SoundPlayer $sound
  $player.Load()
  $started = $clock.ElapsedMilliseconds
  $player.PlaySync()
  Write-Log "sound played: $sound ($($clock.ElapsedMilliseconds - $started) ms)"
} catch { Write-Log "sound failed: $($_.Exception.Message)" }

$left = $seconds * 1000 - $clock.ElapsedMilliseconds
if ($left -gt 0) { Start-Sleep -Milliseconds $left }
try { if ($toast) { $notifier.Hide($toast); Write-Log "toast hidden after $seconds s" } } catch {}
exit 0
