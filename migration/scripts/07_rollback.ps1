# ==============================================================================
# Script 07: Emergency Rollback Runbook & Execution
# ==============================================================================
# In the unlikely event that production verification fails after cutover, this
# script provides immediate, safe rollback instructions and automation to switch
# Render back to the original (OLD) Neon PostgreSQL project with zero data loss.
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$CommonModule = Join-Path $PSScriptRoot "common.ps1"
if (-not (Test-Path $CommonModule)) { throw "Cannot locate common.ps1" }
. $CommonModule

Write-StepHeader "STEP 7: EMERGENCY PRODUCTION ROLLBACK RUNBOOK"

try {
    $envConfig = Load-MigrationEnv

    $oldPooledUrl = $envConfig.OldDatabaseUrl
    $oldDirectUrl = $envConfig.OldDirectUrl

    if ([string]::IsNullOrEmpty($oldPooledUrl)) {
        Write-Failure "OLD_DATABASE_URL is not set!"
        exit 1
    }

    if ([string]::IsNullOrEmpty($oldDirectUrl)) {
        if ($oldPooledUrl -match '-pooler\.') {
            $oldDirectUrl = $oldPooledUrl -replace '-pooler\.', '.'
        } else {
            $oldDirectUrl = $oldPooledUrl
        }
    }

    $renderServiceId = [System.Environment]::GetEnvironmentVariable("RENDER_SERVICE_ID", "Process")
    $renderApiKey = [System.Environment]::GetEnvironmentVariable("RENDER_API_KEY", "Process")
    $renderBackendUrl = "https://medipulse-backend-veca.onrender.com"

    Write-Warning "EMERGENCY ROLLBACK PROCEDURE ACTIVATED"
    Write-Info "Source database was preserved untouched throughout the migration."
    Write-Info "Reverting Render environment variables back to original database endpoints:"
    Write-Info "Original DATABASE_URL: $(Mask-ConnectionString $oldPooledUrl)"
    Write-Info "Original DIRECT_URL:   $(Mask-ConnectionString $oldDirectUrl)"

    # --------------------------------------------------------------------------
    # 1. Manual Dashboard Rollback Steps
    # --------------------------------------------------------------------------
    Write-Host "`n========================================================" -ForegroundColor Yellow
    Write-Host " MANUAL ROLLBACK INSTRUCTIONS (RENDER DASHBOARD)" -ForegroundColor Yellow
    Write-Host "========================================================" -ForegroundColor Yellow
    Write-Host " 1. Navigate to: https://dashboard.render.com"
    Write-Host " 2. Select service 'medipulse-backend'"
    Write-Host " 3. Click 'Environment' on the left navigation menu."
    Write-Host " 4. Revert DATABASE_URL to your original (OLD) pooled connection string."
    Write-Host " 5. Revert DIRECT_URL to your original (OLD) direct connection string."
    Write-Host " 6. Click 'Save Changes'."
    Write-Host " 7. Render triggers an instant zero-downtime rolling redeployment."
    Write-Host "========================================================`n" -ForegroundColor Yellow

    # --------------------------------------------------------------------------
    # 2. Automated Render API Rollback (Optional)
    # --------------------------------------------------------------------------
    if (-not [string]::IsNullOrEmpty($renderServiceId) -and -not [string]::IsNullOrEmpty($renderApiKey)) {
        $confirmed = Confirm-Action `
            -PromptMessage "You are about to ROLL BACK Render production environment variables to the OLD Neon database!" `
            -ExpectedConfirmation "CONFIRM ROLLBACK"

        if ($confirmed) {
            Write-Info "Sending rollback payload to Render REST API..."
            $headers = @{
                "Authorization" = "Bearer $renderApiKey"
                "Accept"        = "application/json"
                "Content-Type"  = "application/json"
            }

            $envBody = @(
                @{ key = "DATABASE_URL"; value = $oldPooledUrl },
                @{ key = "DIRECT_URL"; value = $oldDirectUrl }
            ) | ConvertTo-Json

            $apiUrl = "https://api.render.com/v1/services/$renderServiceId/env-vars"

            try {
                $response = Invoke-RestMethod -Uri $apiUrl -Method Put -Headers $headers -Body $envBody
                Write-Success "Rollback completed via Render API! Backend redeployment initiated."
            } catch {
                Write-Failure "Render API rollback failed: $_"
                Write-Warning "Please complete rollback manually in Render Dashboard."
            }
        } else {
            Write-Info "Rollback was cancelled. Production remained unchanged."
        }
    }

    # --------------------------------------------------------------------------
    # 3. Post-Rollback Smoke Test
    # --------------------------------------------------------------------------
    Write-Host "`n--- Post-Rollback Health Check ---" -ForegroundColor Cyan
    Write-Host "Once Render redeploys, verify service status:"
    Write-Host "  curl -i $renderBackendUrl/api/health" -ForegroundColor White
    Write-Host "  curl -i $renderBackendUrl/api/hospitals" -ForegroundColor White

} catch {
    Write-Failure "Rollback script error: $_"
    exit 1
}
