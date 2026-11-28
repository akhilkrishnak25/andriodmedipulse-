# ==============================================================================
# Script 04: Comprehensive Data & Schema Verification
# ==============================================================================
# Runs the deep verification engine (verify_engine.js) to compare table schemas,
# record counts, indexes, foreign keys, unique constraints, sequences, extensions,
# and cryptographic record hashes between source and destination databases.
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 4: COMPREHENSIVE DATA & SCHEMA VERIFICATION"

try {
    Find-PostgreSqlTools
    $envConfig = Load-MigrationEnv

    $sourceConn = if ($envConfig.OldDirectUrl) { $envConfig.OldDirectUrl } else { $envConfig.OldDatabaseUrl }
    $destConn = if ($envConfig.NewDirectUrl) { $envConfig.NewDirectUrl } else { $envConfig.NewDatabaseUrl }

    if ([string]::IsNullOrEmpty($sourceConn) -or [string]::IsNullOrEmpty($destConn)) {
        Write-Failure "Source or Destination connection string is missing!"
        exit 1
    }

    $verifyEngineScript = Join-Path $PSScriptRoot "verify_engine.js"
    if (-not (Test-Path $verifyEngineScript)) {
        Write-Failure "Cannot locate verification engine script at: $verifyEngineScript"
        exit 1
    }

    Write-Info "Executing verification engine via Node.js runtime..."
    $process = Start-Process -FilePath "node" `
        -ArgumentList @("$verifyEngineScript") `
        -NoNewWindow `
        -Wait `
        -PassThru

    if ($process.ExitCode -ne 0) {
        Write-Failure "Data verification identified mismatches or encountered an error (exit code $($process.ExitCode))!"
        Write-Info "Please inspect the generated report in: migration/reports/"
        exit 1
    }

    Write-Success "All data verification checks passed successfully!"
    Write-Info "Report generated in migration/reports/MIGRATION_REPORT_LATEST.md"

} catch {
    Write-Failure "Data verification process failed: $_"
    exit 1
}
