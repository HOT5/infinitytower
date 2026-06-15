#!/usr/bin/env pwsh
# create-branch.ps1 — git extension `before_specify` hook.
#
# Creates (or switches to) a git branch for a new Spec Kit feature and prints
# JSON { "BRANCH_NAME": ..., "FEATURE_NUM": ... } so the specify command can
# reference the branch. Branch naming mirrors create-new-feature.ps1 so the
# branch prefix matches the upcoming spec directory.
#
# Non-fatal by design: if git is unavailable or this is not a repository, the
# hook warns and exits 0 so `/speckit.specify` still proceeds.
#
# Usage:
#   create-branch.ps1 [-Json] [-ShortName <name>] [-BranchName <full-name>]
#                     [-Number N] [-Timestamp] [-Sequential] <feature description>

[CmdletBinding()]
param(
    [switch]$Json,
    [string]$ShortName,
    [string]$BranchName,
    [long]$Number = 0,
    [switch]$Timestamp,
    [switch]$Sequential,
    [switch]$Help,
    [Parameter(Position = 0, ValueFromRemainingArguments = $true)]
    [string[]]$FeatureDescription
)

$ErrorActionPreference = 'Stop'

if ($Help) {
    Write-Host "Usage: ./create-branch.ps1 [-Json] [-ShortName <name>] [-BranchName <full-name>] [-Number N] [-Timestamp] [-Sequential] <feature description>"
    Write-Host ""
    Write-Host "Creates or switches to a git branch for a new Spec Kit feature."
    Write-Host "Outputs BRANCH_NAME and FEATURE_NUM (use -Json for machine-readable output)."
    exit 0
}

# --- helpers ---------------------------------------------------------------

function Find-RepoRoot {
    $current = (Get-Location).Path
    while ($true) {
        if (Test-Path -LiteralPath (Join-Path $current '.specify') -PathType Container) { return $current }
        $parent = Split-Path $current -Parent
        if ([string]::IsNullOrEmpty($parent) -or $parent -eq $current) { return (Get-Location).Path }
        $current = $parent
    }
}

function ConvertTo-CleanBranchName {
    param([string]$Name)
    return $Name.ToLower() -replace '[^a-z0-9]', '-' -replace '-{2,}', '-' -replace '^-', '' -replace '-$', ''
}

# Branch suffix generation — kept in sync with create-new-feature.ps1.
function Get-BranchSuffix {
    param([string]$Description)

    $stopWords = @(
        'i', 'a', 'an', 'the', 'to', 'for', 'of', 'in', 'on', 'at', 'by', 'with', 'from',
        'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
        'do', 'does', 'did', 'will', 'would', 'should', 'could', 'can', 'may', 'might', 'must', 'shall',
        'this', 'that', 'these', 'those', 'my', 'your', 'our', 'their',
        'want', 'need', 'add', 'get', 'set'
    )

    $cleanName = $Description.ToLower() -replace '[^a-z0-9\s]', ' '
    $words = $cleanName -split '\s+' | Where-Object { $_ }

    $meaningfulWords = @()
    foreach ($word in $words) {
        if ($stopWords -contains $word) { continue }
        if ($word.Length -ge 3) {
            $meaningfulWords += $word
        } elseif ($Description -match "\b$($word.ToUpper())\b") {
            $meaningfulWords += $word
        }
    }

    if ($meaningfulWords.Count -gt 0) {
        $maxWords = if ($meaningfulWords.Count -eq 4) { 4 } else { 3 }
        return (($meaningfulWords | Select-Object -First $maxWords) -join '-')
    }

    $result = ConvertTo-CleanBranchName -Name $Description
    $fallbackWords = ($result -split '-') | Where-Object { $_ } | Select-Object -First 3
    return [string]::Join('-', $fallbackWords)
}

function Get-HighestNumberFromSpecs {
    param([string]$SpecsDir)
    [long]$highest = 0
    if (Test-Path $SpecsDir) {
        Get-ChildItem -Path $SpecsDir -Directory | ForEach-Object {
            if ($_.Name -match '^(\d{3,})-' -and $_.Name -notmatch '^\d{8}-\d{6}-') {
                [long]$num = 0
                if ([long]::TryParse($matches[1], [ref]$num) -and $num -gt $highest) { $highest = $num }
            }
        }
    }
    return $highest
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

# --- resolve repo + config -------------------------------------------------

$repoRoot = Find-RepoRoot
Set-Location $repoRoot

$desc = ''
if ($FeatureDescription -and $FeatureDescription.Count -gt 0) {
    $desc = ($FeatureDescription -join ' ').Trim()
}

$configPath = Join-Path $repoRoot '.specify/extensions/git/git-config.yml'
$branchPrefix    = Get-GitConfigValue -ConfigPath $configPath -Key 'branch_prefix' -Default ''
$branchNumbering = Get-GitConfigValue -ConfigPath $configPath -Key 'branch_numbering' -Default 'inherit'
$branchBase      = Get-GitConfigValue -ConfigPath $configPath -Key 'branch_base' -Default ''
$allowExistingRaw = Get-GitConfigValue -ConfigPath $configPath -Key 'allow_existing' -Default 'true'
$allowExisting   = $allowExistingRaw -notmatch '^(?i:false|no|0)$'

# Numbering precedence: switch flags > config > init-options.json default.
if ($Timestamp) { $branchNumbering = 'timestamp' }
elseif ($Sequential) { $branchNumbering = 'sequential' }

if ([string]::IsNullOrWhiteSpace($branchNumbering) -or $branchNumbering -eq 'inherit') {
    $branchNumbering = 'sequential'
    $initOptions = Join-Path $repoRoot '.specify/init-options.json'
    if (Test-Path -LiteralPath $initOptions -PathType Leaf) {
        try {
            $io = Get-Content -LiteralPath $initOptions -Raw | ConvertFrom-Json
            if ($io.feature_numbering) { $branchNumbering = [string]$io.feature_numbering }
            elseif ($io.branch_numbering) { $branchNumbering = [string]$io.branch_numbering }
        } catch { }
    }
}

# --- ensure git available + inside a work tree -----------------------------

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Warning "[git] git is not installed or not on PATH; skipping branch creation."
    exit 0
}

$insideWorkTree = ("$(& git rev-parse --is-inside-work-tree 2>$null)").Trim()
if ($LASTEXITCODE -ne 0 -or $insideWorkTree -ne 'true') {
    Write-Warning "[git] Not inside a git repository; skipping branch creation. Run 'git init' to enable this hook."
    exit 0
}

# --- compute branch name ---------------------------------------------------

if ($BranchName) {
    # Explicit override (GIT_BRANCH_NAME) — use verbatim, bypass generation.
    $finalBranch = $BranchName
    if ($finalBranch -match '^(\d{3,})-') { $featureNum = $matches[1] }
    elseif ($finalBranch -match '^(\d{8}-\d{6})') { $featureNum = $matches[1] }
    else { $featureNum = '' }
} else {
    if ($ShortName) {
        $suffix = ConvertTo-CleanBranchName -Name $ShortName
    } elseif ($desc) {
        $suffix = Get-BranchSuffix -Description $desc
    } else {
        Write-Warning "[git] No feature description, -ShortName, or -BranchName provided; skipping branch creation."
        exit 0
    }

    $specsDir = Join-Path $repoRoot 'specs'
    if ($branchNumbering -eq 'timestamp') {
        $featureNum = Get-Date -Format 'yyyyMMdd-HHmmss'
    } else {
        if ($Number -eq 0) { $Number = (Get-HighestNumberFromSpecs -SpecsDir $specsDir) + 1 }
        $featureNum = ('{0:000}' -f $Number)
    }
    $finalBranch = "$branchPrefix$featureNum-$suffix"
}

# GitHub enforces a 244-byte branch-name limit.
$maxLen = 244
if ($finalBranch.Length -gt $maxLen) {
    $finalBranch = ($finalBranch.Substring(0, $maxLen)) -replace '-$', ''
    Write-Warning "[git] Branch name exceeded 244 bytes; truncated to: $finalBranch"
}

# --- create or switch ------------------------------------------------------

$currentBranch = ("$(& git rev-parse --abbrev-ref HEAD 2>$null)").Trim()

& git show-ref --verify --quiet "refs/heads/$finalBranch" 2>$null
$branchExists = ($LASTEXITCODE -eq 0)

$action = ''
if ($currentBranch -eq $finalBranch) {
    $action = 'already-on'
} elseif ($branchExists) {
    if (-not $allowExisting) {
        Write-Warning "[git] Branch '$finalBranch' already exists and allow_existing is false; staying on '$currentBranch'."
        exit 0
    }
    & git checkout "$finalBranch" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "[git] Could not switch to existing branch '$finalBranch'; staying on '$currentBranch'."
        exit 0
    }
    $action = 'switched'
} else {
    if ($branchBase) {
        & git checkout -b "$finalBranch" "$branchBase" 2>&1 | Out-Null
    } else {
        & git checkout -b "$finalBranch" 2>&1 | Out-Null
    }
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "[git] Could not create branch '$finalBranch'; staying on '$currentBranch'."
        exit 0
    }
    $action = 'created'
}

# --- output ----------------------------------------------------------------

if ($Json) {
    [PSCustomObject]@{
        BRANCH_NAME = $finalBranch
        FEATURE_NUM = $featureNum
        ACTION      = $action
    } | ConvertTo-Json -Compress
} else {
    Write-Output "BRANCH_NAME: $finalBranch"
    Write-Output "FEATURE_NUM: $featureNum"
    Write-Output "ACTION: $action"
}
