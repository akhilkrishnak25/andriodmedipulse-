# ==============================================================================
# Script 03: Full Database Restoration (pg_restore)
# ==============================================================================
# Restores a custom-format pg_dump archive into the NEW_DATABASE_URL.
# Uses --no-owner --no-acl and --clean --if-exists for idempotent, safe execution.
# ==============================================================================

param(
    [string]$BackupFile = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 3: RESTORE DATABASE INTO DESTINATION NEON PROJECT (pg_restore)"

try {
    Find-PostgreSqlTools
    $envConfig = Load-MigrationEnv

    $destConn = if ($envConfig.NewDirectUrl) { $envConfig.NewDirectUrl } else { $envConfig.NewDatabaseUrl }
    $sourceConn = if ($envConfig.OldDirectUrl) { $envConfig.OldDirectUrl } else { $envConfig.OldDatabaseUrl }

    if ([string]::IsNullOrEmpty($destConn)) {
        Write-Failure "NEW_DIRECT_URL or NEW_DATABASE_URL is not set!"
        exit 1
    }

    # SAFETY CHECK: Source and Destination must not be identical
    if ($sourceConn -eq $destConn) {
        Write-Failure "FATAL SAFETY VIOLATION: Source and Destination connection strings are IDENTICAL!"
        Write-Failure "Aborting to prevent overwriting source database."
        exit 1
    }

    # 1. Resolve Backup File
    if ([string]::IsNullOrEmpty($BackupFile)) {
        $latestMarker = Join-Path $script:BackupsDir "latest_backup.txt"
        if (Test-Path $latestMarker) {
            $BackupFile = (Get-Content $latestMarker).Trim()
        }
    }

    if ([string]::IsNullOrEmpty($BackupFile) -or (-not (Test-Path $BackupFile))) {
        # Search for newest dump file
        $dumps = Get-ChildItem -Path $script:BackupsDir -Filter "*.dump" | Sort-Object LastWriteTime -Descending
        if ($dumps.Count -gt 0) {
            $BackupFile = $dumps[0].FullName
        }
    }

    if ([string]::IsNullOrEmpty($BackupFile) -or (-not (Test-Path $BackupFile))) {
        Write-Failure "No valid backup file found to restore!"
        Write-Info "Please run Step 2 (02_export_database.ps1) first or supply -BackupFile path."
        exit 1
    }

    $backupInfo = Get-Item $BackupFile
    Write-Info "Restoring Backup File: $($backupInfo.FullName)"
    Write-Info "Backup Size:           $([math]::Round($backupInfo.Length / 1MB, 2)) MB"
    Write-Info "Destination Database:  $(Mask-ConnectionString $destConn)"

    # 2. Pre-Restore Extensions Preparation in Destination
    Write-Info "Ensuring base PostgreSQL extensions exist in destination..."
    try {
        & psql "$destConn" -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;" 2>&1 | Out-Null
    } catch {
        Write-Warning "Extension pre-init notice: $_"
    }

    # 3. Execute pg_restore
    Write-Info "Executing pg_restore with flags: --clean --if-exists --no-owner --no-acl..."
    $stopwatch = [System.Diagnostics.Stopwatch]::StartNew()

    $pgRestoreArgs = @(
        "--clean",
        "--if-exists",
        "--no-owner",
        "--no-acl",
        "--verbose",
        "--dbname=$destConn",
        "$BackupFile"
    )

    $restoreLogFile = Join-Path $script:LogDir ("restore_" + (Get-Date -Format "yyyyMMdd_HHmmss") + ".log")
    
    $process = Start-Process -FilePath "pg_restore" `
        -ArgumentList $pgRestoreArgs `
        -NoNewWindow `
        -RedirectStandardError $restoreLogFile `
        -Wait `
        -PassThru

    $stopwatch.Stop()

    # pg_restore exit codes:
    # 0 = clean success
    # 1 = non-fatal warnings (e.g. notices about dropping objects that did not yet exist)
    # >1 = fatal error
    if ($process.ExitCode -gt 1) {
        Write-Failure "pg_restore failed with critical error code $($process.ExitCode)!"
        Write-Failure "Review restore logs at: $restoreLogFile"
        exit 1
    } elseif ($process.ExitCode -eq 1) {
        Write-Warning "pg_restore completed with non-fatal warnings (exit code 1 - normal when cleaning non-existent tables)."
    } else {
        Write-Success "pg_restore completed with exit code 0!"
    }

    # 4. Verify Target Public Tables Count
    Write-Info "Validating restored tables in destination database..."
    $destTableCount = (& psql "$destConn" -t -A -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")
    
    if ([int]$destTableCount -eq 0) {
        Write-Failure "Verification failed: Destination database has 0 public tables after restore!"
        exit 1
    }

    Write-Success "Restoration verified! Destination database now contains $destTableCount public tables."
    Write-Success "Database restored in $($stopwatch.Elapsed.TotalSeconds.ToString('F1')) seconds."

    Write-Host "`n========================================================" -ForegroundColor Green
    Write-Host " DATABASE RESTORATION SUCCESSFUL ($destTableCount Tables)" -ForegroundColor Green
    Write-Host "========================================================`n" -ForegroundColor Green
    Write-Success "Ready to proceed to Step 4: Comprehensive Data Verification (04_verify_data.ps1)."

} catch {
    Write-Failure "Database restore failed: $_"
    exit 1
}
