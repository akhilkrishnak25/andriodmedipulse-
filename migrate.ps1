# ==============================================================================
# MedPulse Neon-to-Neon Database Migration Runner (Root Proxy)
# ==============================================================================
# Runs the MedPulse migration toolkit located in the migration/ directory.
# ==============================================================================

param(
    [string]$Step = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$targetScript = Join-Path (Join-Path $PSScriptRoot "migration") "migrate.ps1"

if (-not (Test-Path $targetScript)) {
    Write-Error "Cannot locate migration/migrate.ps1"
    exit 1
}

& "$targetScript" -Step $Step
exit $LASTEXITCODE
