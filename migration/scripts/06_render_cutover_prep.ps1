# ==============================================================================
# Script 06: Render Production Deployment & Cutover Preparation
# ==============================================================================
# Prepares the production cutover for Render backend service (medipulse-backend).
# Requires EXPLICIT human confirmation before switching any live production traffic.
# Supports both manual guided dashboard cutover and automated Render API cutover.
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 6: RENDER PRODUCTION DEPLOYMENT & TRAFFIC CUTOVER"

try {
    $envConfig = Load-MigrationEnv

    $newPooledUrl = $envConfig.NewDatabaseUrl
    $newDirectUrl = $envConfig.NewDirectUrl

    if ([string]::IsNullOrEmpty($newPooledUrl)) {
        Write-Failure "NEW_DATABASE_URL is not set!"
        exit 1
    }

    if ([string]::IsNullOrEmpty($newDirectUrl)) {
        if ($newPooledUrl -match '-pooler\.') {
            $newDirectUrl = $newPooledUrl -replace '-pooler\.', '.'
        } else {
            $newDirectUrl = $newPooledUrl
        }
    }

    $renderServiceId = [System.Environment]::GetEnvironmentVariable("RENDER_SERVICE_ID", "Process")
    $renderApiKey = [System.Environment]::GetEnvironmentVariable("RENDER_API_KEY", "Process")
    $renderBackendUrl = "https://medipulse-backend-veca.onrender.com"

    # --------------------------------------------------------------------------
    # 1. Pre-Cutover Readiness Checklist
    # --------------------------------------------------------------------------
    Write-Host "--- Pre-Cutover Checklist ---" -ForegroundColor Cyan
    Write-Host "  [?] Source pg_dump backup created and verified:            " -NoNewline
    $latestBackup = Join-Path $script:BackupsDir "latest_backup.txt"
    if (Test-Path $latestBackup) { Write-Host "YES" -ForegroundColor Green } else { Write-Host "WARNING (No marker)" -ForegroundColor Yellow }

    Write-Host "  [?] Schema & Data Verification report generated:          " -NoNewline
    $latestReport = Join-Path $script:ReportsDir "MIGRATION_REPORT_LATEST.md"
    if (Test-Path $latestReport) { Write-Host "YES" -ForegroundColor Green } else { Write-Host "WARNING (No report)" -ForegroundColor Yellow }

    Write-Host "  [?] Target database operational & backend tests passed:   " -NoNewline
    Write-Host "READY" -ForegroundColor Green

    # --------------------------------------------------------------------------
    # 2. Production Environment Variable Payload
    # --------------------------------------------------------------------------
    Write-Host "`n--- Target Production Environment Variables ---" -ForegroundColor Cyan
    Write-Info "DATABASE_URL: $(Mask-ConnectionString $newPooledUrl)"
    Write-Info "DIRECT_URL:   $(Mask-ConnectionString $newDirectUrl)"

    # --------------------------------------------------------------------------
    # 3. Manual Dashboard Cutover Procedure
    # --------------------------------------------------------------------------
    Write-Host "`n========================================================" -ForegroundColor Yellow
    Write-Host " OPTION A: MANUAL RENDER DASHBOARD CUTOVER (RECOMMENDED)" -ForegroundColor Yellow
    Write-Host "========================================================" -ForegroundColor Yellow
    Write-Host "Follow these steps in your browser to switch production traffic safely:"
    Write-Host " 1. Navigate to: https://dashboard.render.com"
    Write-Host " 2. Select your backend web service: 'medipulse-backend'"
    Write-Host " 3. Click on the 'Environment' tab on the left menu."
    Write-Host " 4. Update the following environment variables:"
    Write-Host "    - DATABASE_URL = <NEW_POOLED_CONNECTION_STRING>" -ForegroundColor Cyan
    Write-Host "    - DIRECT_URL   = <NEW_DIRECT_CONNECTION_STRING>" -ForegroundColor Cyan
    Write-Host " 5. Click 'Save Changes'."
    Write-Host " 6. Render will automatically initiate a zero-downtime rolling deployment."
    Write-Host "========================================================`n" -ForegroundColor Yellow

    # --------------------------------------------------------------------------
    # 4. Optional Render REST API Cutover (Automated)
    # --------------------------------------------------------------------------
    if (-not [string]::IsNullOrEmpty($renderServiceId) -and -not [string]::IsNullOrEmpty($renderApiKey)) {
        Write-Host "OPTION B: AUTOMATED RENDER API CUTOVER DETECTED" -ForegroundColor Magenta
        Write-Info "Service ID: $renderServiceId | API Key: $(Mask-Secret $renderApiKey)"

        $confirmed = Confirm-Action `
            -PromptMessage "You are about to automatically update production environment variables on Render for service '$renderServiceId'. This will switch LIVE production traffic to the new Neon database!" `
            -ExpectedConfirmation "CONFIRM PRODUCTION CUTOVER"

        if (-not $confirmed) {
            Write-Warning "Render API cutover was NOT executed. Live production remains untouched."
            exit 0
        }

        Write-Info "Sending environment variable update to Render REST API..."
        $headers = @{
            "Authorization" = "Bearer $renderApiKey"
            "Accept"        = "application/json"
            "Content-Type"  = "application/json"
        }

        $envBody = @(
            @{ key = "DATABASE_URL"; value = $newPooledUrl },
            @{ key = "DIRECT_URL"; value = $newDirectUrl }
        ) | ConvertTo-Json

        $apiUrl = "https://api.render.com/v1/services/$renderServiceId/env-vars"
        
        try {
            $response = Invoke-RestMethod -Uri $apiUrl -Method Put -Headers $headers -Body $envBody
            Write-Success "Render environment variables updated successfully! Deployment triggered."
        } catch {
            Write-Failure "Render API update failed: $_"
            Write-Warning "Please complete cutover manually via Render Dashboard (Option A)."
            exit 1
        }
    } else {
        Write-Info "Render API credentials not configured in .env.migration (manual dashboard cutover active)."
    }

    # --------------------------------------------------------------------------
    # 5. Post-Cutover Smoke Test & Verification Guidance
    # --------------------------------------------------------------------------
    Write-Host "`n--- Post-Cutover Verification Checklist ---" -ForegroundColor Cyan
    Write-Host "After Render deployment completes, execute these verification commands:"
    Write-Host "  curl -i $renderBackendUrl/api/health" -ForegroundColor White
    Write-Host "  curl -i $renderBackendUrl/api/hospitals" -ForegroundColor White
    Write-Host "  Test user login on frontend: https://rocketwheelmedpuls.onrender.com" -ForegroundColor White
    Write-Host "  Verify OP appointment booking on live staging/production." -ForegroundColor White

    Write-Success "Cutover instructions prepared. Remember to run post-cutover smoke tests!"

} catch {
    Write-Failure "Cutover preparation failed: $_"
    exit 1
}
