# ==============================================================================
# Script 01: Pre-Flight Connectivity & Environment Verification
# ==============================================================================
# Validates PostgreSQL tools, verifies source and destination database
# connections without exposing secrets, and inspects versions & extensions.
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 1: PRE-FLIGHT CONNECTIVITY & EXTENSION VERIFICATION"

try {
    # 1. Discover PostgreSQL CLI Tools
    Find-PostgreSqlTools

    # 2. Load Environment Variables
    $envConfig = Load-MigrationEnv

    if ([string]::IsNullOrEmpty($envConfig.OldDirectUrl) -and [string]::IsNullOrEmpty($envConfig.OldDatabaseUrl)) {
        Write-Failure "OLD_DATABASE_URL or OLD_DIRECT_URL is not set!"
        Write-Info "Please define OLD_DATABASE_URL in migration/.env.migration or your environment."
        exit 1
    }

    if ([string]::IsNullOrEmpty($envConfig.NewDirectUrl) -and [string]::IsNullOrEmpty($envConfig.NewDatabaseUrl)) {
        Write-Failure "NEW_DATABASE_URL or NEW_DIRECT_URL is not set!"
        Write-Info "Please define NEW_DATABASE_URL in migration/.env.migration or your environment."
        exit 1
    }

    $sourceConn = if ($envConfig.OldDirectUrl) { $envConfig.OldDirectUrl } else { $envConfig.OldDatabaseUrl }
    $destConn = if ($envConfig.NewDirectUrl) { $envConfig.NewDirectUrl } else { $envConfig.NewDatabaseUrl }

    Write-Info "Source Endpoint:      $(Mask-ConnectionString $sourceConn)"
    Write-Info "Destination Endpoint: $(Mask-ConnectionString $destConn)"

    # --------------------------------------------------------------------------
    # 3. Test Source Database Connectivity
    # --------------------------------------------------------------------------
    Write-Host "`n--- Testing Source Database ---" -ForegroundColor Cyan
    $sourceQuery = "SELECT version(), current_database(), current_user, pg_size_pretty(pg_database_size(current_database())) as size;"
    
    try {
        $sourceResult = (& psql "$sourceConn" -t -A -F "|" -c "$sourceQuery" 2>&1)
        if ($LASTEXITCODE -ne 0) {
            Write-Failure "Failed to connect to Source Database: $sourceResult"
            exit 1
        }
        $parts = $sourceResult.Trim().Split('|')
        $sourcePgVersion = $parts[0]
        $sourceDbName = $parts[1]
        $sourceUser = $parts[2]
        $sourceDbSize = $parts[3]

        Write-Success "Source Connected! Database: $sourceDbName | User: $sourceUser | Size: $sourceDbSize"
        Write-Info "Source Engine: $sourcePgVersion"

        # Check existing source tables
        $sourceTableCount = (& psql "$sourceConn" -t -A -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")
        Write-Info "Source Public Table Count: $sourceTableCount"

        # Check source extensions
        $sourceExtensions = (& psql "$sourceConn" -t -A -F "|" -c "SELECT extname, extversion FROM pg_extension ORDER BY extname;")
        Write-Info "Source Installed Extensions: $(($sourceExtensions -split "`n" | ForEach-Object { ($_ -split '\|')[0] }) -join ', ')"

    } catch {
        Write-Failure "Exception connecting to source database: $_"
        exit 1
    }

    # --------------------------------------------------------------------------
    # 4. Test Destination Database Connectivity
    # --------------------------------------------------------------------------
    Write-Host "`n--- Testing Destination Database ---" -ForegroundColor Cyan
    $destQuery = "SELECT version(), current_database(), current_user, pg_size_pretty(pg_database_size(current_database())) as size;"
    
    try {
        $destResult = (& psql "$destConn" -t -A -F "|" -c "$destQuery" 2>&1)
        if ($LASTEXITCODE -ne 0) {
            Write-Failure "Failed to connect to Destination Database: $destResult"
            exit 1
        }
        $dParts = $destResult.Trim().Split('|')
        $destPgVersion = $dParts[0]
        $destDbName = $dParts[1]
        $destUser = $dParts[2]
        $destDbSize = $dParts[3]

        Write-Success "Destination Connected! Database: $destDbName | User: $destUser | Size: $destDbSize"
        Write-Info "Destination Engine: $destPgVersion"

        # Check destination tables
        $destTableCount = (& psql "$destConn" -t -A -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")
        if ([int]$destTableCount -gt 0) {
            Write-Warning "Destination database already contains $destTableCount public tables."
            Write-Warning "Restoration will use '--clean --if-exists' to replace them safely if needed."
        } else {
            Write-Success "Destination database is clean (0 public tables)."
        }

        # Check destination extensions
        $destExtensions = (& psql "$destConn" -t -A -F "|" -c "SELECT extname, extversion FROM pg_extension ORDER BY extname;")
        Write-Info "Destination Active Extensions: $(($destExtensions -split "`n" | ForEach-Object { ($_ -split '\|')[0] }) -join ', ')"

    } catch {
        Write-Failure "Exception connecting to destination database: $_"
        exit 1
    }

    # --------------------------------------------------------------------------
    # 5. Extension & Compatibility Summary
    # --------------------------------------------------------------------------
    Write-Host "`n========================================================" -ForegroundColor Green
    Write-Host " PRE-FLIGHT CHECK COMPLETED: ALL PREREQUISITES VERIFIED" -ForegroundColor Green
    Write-Host "========================================================`n" -ForegroundColor Green
    Write-Success "Ready to proceed to Step 2: Database Export (pg_dump)."

} catch {
    Write-Failure "Pre-flight verification failed: $_"
    exit 1
}
