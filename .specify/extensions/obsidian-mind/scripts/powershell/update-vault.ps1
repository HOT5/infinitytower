#!/usr/bin/env pwsh
# update-vault.ps1
#
# Thin wrapper that runs the shared Node implementation (update-vault.mjs) which
# records Spec Kit SDD lifecycle activity into the bundled obsidian-mind vault.
#
# Usage: update-vault.ps1 -Event <specify|plan|tasks|implement> [-Feature <slug>] [-PlanPath <path>]

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('specify', 'plan', 'tasks', 'implement')]
    [string]$Event,

    [string]$Feature,

    [string]$PlanPath
)

$ErrorActionPreference = 'Stop'

$Here   = Split-Path -Parent $MyInvocation.MyCommand.Path
$Script = Join-Path (Split-Path -Parent $Here) 'update-vault.mjs'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Warning 'obsidian-mind: node not found on PATH; skipping vault update.'
    exit 0
}

$argv = @($Script, '--event', $Event)
if ($Feature)  { $argv += @('--feature', $Feature) }
if ($PlanPath) { $argv += @('--plan', $PlanPath) }

& node @argv
exit $LASTEXITCODE
