# Teosaimdang Claude Code skills installer (Windows PowerShell)
# Usage: irm <this file's raw URL> | iex
# Copies the skills into %USERPROFILE%\.claude\skills so every Claude Code session on this PC can use them.

$base = "https://raw.githubusercontent.com/nomha76/bouti_salon/claude/claude-code-global-install-ie2g9z/.claude/skills"
$names = @("card-news", "reels", "compliance-check", "one-source", "customer-message", "notion-guide")

foreach ($n in $names) {
    $dir = Join-Path $HOME ".claude\skills\$n"
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$n/SKILL.md" -OutFile (Join-Path $dir "SKILL.md")
    Write-Host "OK  $n"
}

Write-Host ""
Write-Host "Done. Close Claude Code and open it again."
