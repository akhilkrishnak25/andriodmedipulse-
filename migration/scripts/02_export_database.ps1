# ==============================================================================
# Script 02: Full Database Export (pg_dump)
# ==============================================================================
# Exports the complete PostgreSQL database from OLD_DATABASE_URL using
# PostgreSQL Custom Archive Format (-Fc) with timestamping and integrity checks.
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 2: EXPORT SOURCE NEON DATABASE (pg_dump)"

try {
    Find-PostgreSqlTools
    $envConfig = Load-MigrationEnv

    $sourceConn = if ($envConfig.OldDirectUrl) { $envConfig.OldDirectUrl } else { $envConfig.OldDatabaseUrl }

    if ([string]::IsNullOrEmpty($sourceConn)) {
        Write-Failure "OLD_DIRECT_URL or OLD_DATABASE_URL is not set!"
        exit 1
    }

    Write-Info "Source Database: $(Mask-ConnectionString $sourceConn)"

    # Ensure backups directory exists
    if (-not (Test-Path $script:BackupsDir)) {
        New-Item -ItemType Directory -Path $script:BackupsDir -Force | Out-Null
    }

    # Generate timestamped backup file path
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $backupFileName = "medpulse_backup_${timestamp}.dump"
    $backupFilePath = Join-Path $script:BackupsDir $backupFileName

    Write-Info "Target Backup File: $backupFilePath"
    Write-Info "Format: PostgreSQL Custom Archive (-Fc) with full compression and TOC metadata"
    Write-Info "Starting pg_dump execution..."

    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

    # Execute pg_dump
    # Note: --no-owner and --no-privileges prevent role mismatch issues on restore
    $pgDumpArgs = @(
        "--format=custom",
        "--verbose",
        "--no-owner",
        "--no-privileges",
        "--file=$backupFilePath",
        "$sourceConn"
    )

    $process = Start-Process -FilePath "pg_dump" -ArgumentList $pgDumpArgs -NoNewWindow -Wait -PassThru

    $stopwatch.Stop()

    if ($process.ExitCode -ne 0) {
        Write-Failure "pg_dump failed with exit code $($process.ExitCode)!"
        if (Test-Path $backupFilePath) { Remove-Item $backupFilePath -Force }
        exit 1
    }

    # Verify backup file existence and size
    if (-not (Test-Path $backupFilePath)) {
        Write-Failure "Backup file was not created at expected location: $backupFilePath"
        exit 1
    }

    $backupFileInfo = Get-Item $backupFilePath
    if ($backupFileInfo.Length -le 0) {
        Write-Failure "Backup file was created but has 0 bytes: $backupFilePath"
        Remove-Item $backupFilePath -Force
        exit 1
    }

    $backupSizeMB = [math]::Round($backupFileInfo.Length / 1MB, 2)
    Write-Success "Backup exported successfully in $($stopwatch.Elapsed.TotalSeconds.ToString('F1'))s! Size: $backupSizeMB MB ($($backupFileInfo.Length) bytes)"

    # Verify archive TOC readability with pg_restore --list
    Write-Info "Verifying archive integrity with 'pg_restore --list'..."
    $tocEntries = (& pg_restore --list "$backupFilePath" 2>&1)
    if ($LASTEXITCODE -ne 0) {
        Write-Failure "Archive integrity verification failed! pg_restore cannot read the archive TOC."
        exit 1
    }

    $entryCount = ($tocEntries | Measure-Object).Count
    Write-Success "Archive TOC verified! Found $entryCount catalog entries (tables, data blocks, indexes, constraints, sequences)."

    # Record latest backup path for downstream restore
    $latestMarker = Join-Path $script:BackupsDir "latest_backup.txt"
    Set-Content -Path $latestMarker -Value $backupFilePath -Force
    Write-Info "Saved latest backup pointer to: $latestMarker"

    Write-Host "`n========================================================" -ForegroundColor Green
    Write-Host " DATABASE EXPORT SUCCESSFUL: $backupFileName ($backupSizeMB MB)" -ForegroundColor Green
    Write-Host "========================================================`n" -ForegroundColor Green
    Write-Success "Ready to proceed to Step 3: Database Restore (pg_restore)."

} catch {
    Write-Failure "Database export failed: $_"
    exit 1
}
