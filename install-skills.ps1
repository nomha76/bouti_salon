# Teosaimdang skill pack installer (Windows PowerShell)
# Usage: irm <this file's raw URL> | iex
# Downloads every skill in .claude/skills of this repository branch
# and copies it into %USERPROFILE%\.claude\skills for all Claude Code sessions on this PC.
# Your own learning files in %USERPROFILE%\.claude\teosaimdang are never touched.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$url  = "https://github.com/nomha76/bouti_salon/archive/refs/heads/claude/claude-code-global-install-ie2g9z.zip"
$zip  = Join-Path $env:TEMP "imdang-skills.zip"
$tmp  = Join-Path $env:TEMP "imdang-skills"
$dest = Join-Path $HOME ".claude\skills"

Write-Host "Downloading..."
Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive $zip $tmp -Force

$root = Get-ChildItem $tmp -Directory | Select-Object -First 1
$src  = Join-Path $root.FullName ".claude\skills"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

foreach ($skill in Get-ChildItem $src -Directory) {
    $target = Join-Path $dest $skill.Name
    if (Test-Path $target) { Remove-Item $target -Recurse -Force }
    Copy-Item $skill.FullName $target -Recurse
    Write-Host "OK  $($skill.Name)"
}

New-Item -ItemType Directory -Force -Path (Join-Path $HOME ".claude\teosaimdang") | Out-Null
Remove-Item $zip -Force
Remove-Item $tmp -Recurse -Force

Write-Host ""
Write-Host "Done. Close Claude Code and open it again."
