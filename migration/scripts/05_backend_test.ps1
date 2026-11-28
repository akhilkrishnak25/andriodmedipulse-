# ==============================================================================
# Script 05: Backend & Database Integration Verification
# ==============================================================================
# Executes Prisma integration tests against the newly restored database:
# - Connectivity & Query Latency
# - Multi-Hospital Tenant Isolation
# - Authentication & Bcrypt Password Hash Verification
# - Database ACID Transactions & Rollback Atomicity
# - OP Booking & Slot Conflict Prevention
# - Relational Foreign Key Graph Validation
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 5: BACKEND INTEGRATION & OPERATIONAL VALIDATION"

try {
    Find-PostgreSqlTools
    $envConfig = Load-MigrationEnv

    $destConn = if ($envConfig.NewDatabaseUrl) { $envConfig.NewDatabaseUrl } else { $envConfig.NewDirectUrl }

    if ([string]::IsNullOrEmpty($destConn)) {
        Write-Failure "NEW_DATABASE_URL or NEW_DIRECT_URL is not set!"
        exit 1
    }

    $backendTestScript = Join-Path $PSScriptRoot "test_backend_integration.js"
    if (-not (Test-Path $backendTestScript)) {
        Write-Failure "Cannot locate backend integration test script at: $backendTestScript"
        exit 1
    }

    Write-Info "Executing backend operational tests against target database..."
    Write-Info "Target Endpoint: $(Mask-ConnectionString $destConn)"

    $process = Start-Process -FilePath "node" `
        -ArgumentList @("$backendTestScript") `
        -NoNewWindow `
        -Wait `
        -PassThru

    if ($process.ExitCode -ne 0) {
        Write-Failure "Backend operational tests failed (exit code $($process.ExitCode))!"
        Write-Failure "Review output above for failed assertions."
        exit 1
    }

    Write-Success "All backend operational and integration tests PASSED!"
    Write-Host "`n========================================================" -ForegroundColor Green
    Write-Host " BACKEND VERIFICATION COMPLETE: DATABASE READY FOR PRODUCTION" -ForegroundColor Green
    Write-Host "========================================================`n" -ForegroundColor Green
    Write-Success "Ready to proceed to Step 6: Render Deployment Preparation (06_render_cutover_prep.ps1)."

} catch {
    Write-Failure "Backend integration verification failed: $_"
    exit 1
}
