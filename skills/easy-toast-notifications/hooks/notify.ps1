# Claude Code Stop hook for Windows. It names the notification and hands it to a hidden worker, so
# the hook itself ends at once and the toast and sound do not depend on how long Claude Code waits.
# Title: the project folder. Text: the Claude tab's name. It never fails the hook.
$ErrorActionPreference = 'SilentlyContinue'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

# The tab's name is in the session transcript: a renamed tab writes customTitle, otherwise Claude
# Code writes aiTitle. The newest one wins, so read the end of the file first.
function Get-TabName([string]$file) {
  if (-not $file -or -not (Test-Path -LiteralPath $file)) { return $null }
  $keys = 'customTitle', 'aiTitle', 'summary'
  foreach ($size in 2MB, 0) {
    try {
      $fs = [IO.File]::Open($file, 'Open', 'Read', 'ReadWrite')
      $length = $fs.Length
      try {
        $take = if ($size -gt 0 -and $length -gt $size) { $size } else { $length }
        $fs.Seek(-$take, 'End') | Out-Null
        $buf = New-Object byte[] $take
        $read = $fs.Read($buf, 0, $take)
        $text = [Text.Encoding]::UTF8.GetString($buf, 0, $read)
      } finally { $fs.Close() }
    } catch { return $null }
    foreach ($k in $keys) {
      $found = [regex]::Matches($text, '"' + $k + '":"((?:[^"\\]|\\.)*)"')
      if ($found.Count) { return ('"' + $found[$found.Count - 1].Groups[1].Value + '"' | ConvertFrom-Json) }
    }
    if ($take -eq $length) { break }
  }
  return $null
}

$title = 'Claude Code'
$body = 'Claude finished. Your turn.'
try {
  $hook = [Console]::In.ReadToEnd() | ConvertFrom-Json
  if ($hook.cwd) { $title = Split-Path $hook.cwd -Leaf }
  $name = Get-TabName $hook.transcript_path
  if ($name) { $body = $name }
} catch {}

$data = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((@{ title = $title; body = $body } | ConvertTo-Json -Compress)))
Start-Process -FilePath 'powershell.exe' -WindowStyle Hidden -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$here\worker.ps1`"", $data)
exit 0
