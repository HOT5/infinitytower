#!/usr/bin/env pwsh
# commit-push.ps1 — git extension `after_implement` hook.
#
# Stages all changes, commits them, and (optionally) pushes the current branch to its
# remote, setting upstream on first push. Reusable on demand via /speckit.git.commit-push.
#
# Non-fatal by design: if git is unavailable, this is not a repository, there is nothing to
# commit, or the push fails, the hook warns and exits 0 so the workflow still completes.
# Secrets-safe: pushes by remote NAME only and never prints the remote URL (which may carry
# an embedded credential/token).
#
# Usage:
#   commit-push.ps1 [-Json] [-Message <subject>] [-Trailer <line>] [-Remote <name>] [-NoPush]

[CmdletBinding()]
param(
    [switch]$Json,
    [string]$Message,
    [string]$Trailer,
    [string]$Remote,
    [switch]$NoPush,
    [switch]$StagedOnly,
    [switch]$Help,
    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$Rest
)

$ErrorActionPreference = 'Stop'

if ($Help) {
    Write-Host "Usage: ./commit-push.ps1 [-Json] [-Message <subject>] [-Trailer <line>] [-Remote <name>] [-NoPush] [-StagedOnly] [message words]"
    exit 0
}

function Find-RepoRoot {
    $current = (Get-Location).Path
    while ($true) {
        if (Test-Path -LiteralPath (Join-Path $current '.specify') -PathType Container) { return $current }
        $parent = Split-Path $current -Parent
        if ([string]::IsNullOrEmpty($parent) -or $parent -eq $current) { return (Get-Location).Path }
        $current = $parent
    }
}

# Minimal flat-YAML scalar reader (only top-level `key: value` lines).
function Get-GitConfigValue {
    param([string]$ConfigPath, [string]$Key, [string]$Default = '')
    if (-not (Test-Path -LiteralPath $ConfigPath -PathType Leaf)) { return $Default }
    foreach ($line in Get-Content -LiteralPath $ConfigPath) {
        if ($line -match "^\s*$([regex]::Escape($Key))\s*:\s*(.*)$") {
            $val = $matches[1].Trim()
            $val = ($val -replace '\s+#.*$', '').Trim()
            $val = $val -replace '^["'']', '' -replace '["'']$', ''
            if ([string]::IsNullOrWhiteSpace($val)) { return $Default }
            return $val
        }
    }
    return $Default
}

$repoRoot = Find-RepoRoot
Set-Location $repoRoot

$configPath  = Join-Path $repoRoot '.specify/extensions/git/git-config.yml'
$prefix      = Get-GitConfigValue -ConfigPath $configPath -Key 'commit_message_prefix' -Default 'feat'
$cfgRemote   = Get-GitConfigValue -ConfigPath $configPath -Key 'push_remote' -Default 'origin'
$autoPushRaw = Get-GitConfigValue -ConfigPath $configPath -Key 'auto_push' -Default 'true'
$autoPush    = $autoPushRaw -notmatch '^(?i:false|no|0)$'
$addAllRaw   = Get-GitConfigValue -ConfigPath $configPath -Key 'commit_add_all' -Default 'true'
$addAll      = $addAllRaw -notmatch '^(?i:false|no|0)$'

if ($NoPush) { $autoPush = $false }
if ($StagedOnly) { $addAll = $false }
if (-not $Remote) { $Remote = $cfgRemote }

# --- ensure git available + inside a work tree -----------------------------

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Warning "[git] git is not installed or not on PATH; skipping commit/push."
    exit 0
}

$insideWorkTree = ("$(& git rev-parse --is-inside-work-tree 2>$null)").Trim()
if ($LASTEXITCODE -ne 0 -or $insideWorkTree -ne 'true') {
    Write-Warning "[git] Not inside a git repository; skipping commit/push."
    exit 0
}

$branch = ("$(& git rev-parse --abbrev-ref HEAD 2>$null)").Trim()

# --- compose commit message ------------------------------------------------

if (-not $Message -and $Rest -and $Rest.Count -gt 0) { $Message = ($Rest -join ' ').Trim() }
if (-not $Message) {
    $featureName = $branch
    $fjPath = Join-Path $repoRoot '.specify/feature.json'
    if (Test-Path -LiteralPath $fjPath -PathType Leaf) {
        try {
            $fj = Get-Content -LiteralPath $fjPath -Raw | ConvertFrom-Json
            if ($fj.feature_directory) { $featureName = Split-Path $fj.feature_directory -Leaf }
        } catch { }
    }
    $Message = "${prefix}: $featureName"
}

# --- stage -----------------------------------------------------------------

if ($addAll) { & git add -A 2>&1 | Out-Null }

# --- commit (only if something is staged) ----------------------------------

& git diff --cached --quiet 2>$null
$hasStaged = ($LASTEXITCODE -ne 0)

$committed = $false
if ($hasStaged) {
    if ($Trailer) {
        & git commit -m $Message -m $Trailer 2>&1 | Out-Null
    } else {
        & git commit -m $Message 2>&1 | Out-Null
    }
    if ($LASTEXITCODE -eq 0) {
        $committed = $true
    } else {
        Write-Warning "[git] Commit failed; nothing committed."
    }
} else {
    Write-Warning "[git] Nothing to commit (working tree clean)."
}
$commit = ("$(& git rev-parse --short HEAD 2>$null)").Trim()

# --- push (secrets-safe: by remote name, output suppressed) ----------------

$pushed = $false
if ($autoPush) {
    & git remote get-url $Remote *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "[git] Remote '$Remote' not configured; committed locally but did not push."
    } else {
        & git rev-parse --abbrev-ref --symbolic-full-name '@{u}' *> $null
        $hasUpstream = ($LASTEXITCODE -eq 0)
        if ($hasUpstream) {
            & git push 2>&1 | Out-Null
        } else {
            & git push -u $Remote $branch 2>&1 | Out-Null
        }
        if ($LASTEXITCODE -eq 0) {
            $pushed = $true
        } else {
            Write-Warning "[git] Push to '$Remote' failed; commit is saved locally. Push manually when ready."
        }
    }
}

# --- output ----------------------------------------------------------------

if ($Json) {
    [PSCustomObject]@{
        BRANCH    = $branch
        COMMIT    = $commit
        COMMITTED = $committed
        PUSHED    = $pushed
        REMOTE    = $Remote
    } | ConvertTo-Json -Compress
} else {
    Write-Output "BRANCH: $branch"
    Write-Output "COMMIT: $commit"
    Write-Output "COMMITTED: $committed"
    Write-Output "PUSHED: $pushed"
}
