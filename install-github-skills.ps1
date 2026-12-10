# Installs selected official Anthropic skills (https://github.com/anthropics/skills)
# into %USERPROFILE%\.claude\skills for Claude Code on Windows.
# Usage: irm <this file's raw URL> | iex
# Pinned to a reviewed version of the repository.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$sha   = "c82f95bc9d46711013adb11f692bcd915f559ce0"
$names = @(
    "pptx",            # lecture slides
    "pdf",             # e-books, guide PDFs
    "xlsx",            # household budget / challenge sheets
    "docx",            # Word documents
    "canvas-design",   # posters, card images
    "theme-factory",   # consistent colors and fonts
    "frontend-design", # web app design
    "webapp-testing",  # check the budget web app in a browser
    "skill-creator",   # make and improve your own skills
    "academy-guide"    # Claude learning courses
)

$tmp  = Join-Path $env:TEMP "as"
$zip  = Join-Path $env:TEMP "as.zip"
$dest = Join-Path $HOME ".claude\skills"

Write-Host "Downloading..."
Invoke-WebRequest -UseBasicParsing -Uri "https://github.com/anthropics/skills/archive/$sha.zip" -OutFile $zip
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive $zip $tmp -Force

$src = Join-Path $tmp "skills-$sha\skills"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

foreach ($n in $names) {
    $target = Join-Path $dest $n
    if (Test-Path $target) { Remove-Item $target -Recurse -Force }
    Copy-Item (Join-Path $src $n) $target -Recurse
    Write-Host "OK  $n"
}

Remove-Item $zip -Force
Remove-Item $tmp -Recurse -Force

Write-Host ""
Write-Host "Done. Close Claude Code and open it again."
