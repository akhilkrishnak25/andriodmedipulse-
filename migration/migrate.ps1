# ==============================================================================
# MedPulse Neon-to-Neon Database Migration Master Automation Toolkit
# ==============================================================================
# Master PowerShell orchestrator for migrating MedPulse multi-hospital SaaS
# from an old Neon PostgreSQL project to a newly created Neon PostgreSQL project.
# ==============================================================================

param(
    [string]$Step = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = $PSScriptRoot
$scriptsDir = Join-Path $scriptDir "scripts"
$commonModule = Join-Path $scriptsDir "common.ps1"

if (-not (Test-Path $commonModule)) {
    Write-Error "Cannot locate common.ps1 in $scriptsDir"
    exit 1
}
. $commonModule

function Show-Banner {
    Write-Host @"
==============================================================================
   __  ___         ______       __          
  /  |/  /__ ___  / _  /_ _____/ /__ ___    
 / /|_/ / -_) _ \/ ___/ // / _  (_-</ -_)   
/_/  /_/\__/\_,_/_/   \_,_/\_,_/___/\__/    
                                            
 Neon-to-Neon Database Migration Automation Toolkit
 Multi-Hospital SaaS Application (MedPulse)
==============================================================================
"@ -ForegroundColor Cyan
}

function Show-Menu {
    Write-Host "`nSelect an operation to execute:" -ForegroundColor Yellow
    Write-Host "  [1] Pre-Flight Checks & Version Discovery       (01_preflight_check.ps1)"
    Write-Host "  [2] Database Export via pg_dump (-Fc)           (02_export_database.ps1)"
    Write-Host "  [3] Database Restoration via pg_restore         (03_restore_database.ps1)"
    Write-Host "  [4] Comprehensive Data & Schema Verification    (04_verify_data.ps1)"
    Write-Host "  [5] Backend Integration & Booking Tests         (05_backend_test.ps1)"
    Write-Host "  [6] Render Production Cutover (Manual / API)    (06_render_cutover_prep.ps1)"
    Write-Host "  [7] Emergency Production Rollback Runbook       (07_rollback.ps1)"
    Write-Host "  ------------------------------------------------------------"
    Write-Host "  [A] Run Full Safe Pre-Cutover Pipeline (Steps 1 -> 5)" -ForegroundColor Green
    Write-Host "  [Q] Exit Toolkit" -ForegroundColor Gray
    Write-Host "=============================================================================="
}

function Run-Step1 { & (Join-Path $scriptsDir "01_preflight_check.ps1") }
function Run-Step2 { & (Join-Path $scriptsDir "02_export_database.ps1") }
function Run-Step3 { & (Join-Path $scriptsDir "03_restore_database.ps1") }
function Run-Step4 { & (Join-Path $scriptsDir "04_verify_data.ps1") }
function Run-Step5 { & (Join-Path $scriptsDir "05_backend_test.ps1") }
function Run-Step6 { & (Join-Path $scriptsDir "06_render_cutover_prep.ps1") }
function Run-Step7 { & (Join-Path $scriptsDir "07_rollback.ps1") }

function Run-AllPreCutover {
    Write-Host "`n🚀 EXECUTING COMPLETE PRE-CUTOVER PIPELINE (STEPS 1 -> 5)`n" -ForegroundColor Green
    $pipelineStopwatch = [System.Diagnostics.Stopwatch]::StartNew()

    Write-Info "Executing Step 1: Pre-Flight Checks..."
    Run-Step1
    if ($LASTEXITCODE -ne 0) { throw "Pipeline stopped: Step 1 failed." }

    Write-Info "Executing Step 2: Database Export..."
    Run-Step2
    if ($LASTEXITCODE -ne 0) { throw "Pipeline stopped: Step 2 failed." }

    Write-Info "Executing Step 3: Database Restore..."
    Run-Step3
    if ($LASTEXITCODE -ne 0) { throw "Pipeline stopped: Step 3 failed." }

    Write-Info "Executing Step 4: Comprehensive Data Verification..."
    Run-Step4
    if ($LASTEXITCODE -ne 0) { throw "Pipeline stopped: Step 4 failed." }

    Write-Info "Executing Step 5: Backend Integration Tests..."
    Run-Step5
    if ($LASTEXITCODE -ne 0) { throw "Pipeline stopped: Step 5 failed." }

    $pipelineStopwatch.Stop()
    Write-Host "`n==============================================================================" -ForegroundColor Green
    Write-Host " 🎉 ALL PRE-CUTOVER STEPS COMPLETED IN $($pipelineStopwatch.Elapsed.TotalMinutes.ToString('F1')) MINUTES!" -ForegroundColor Green
    Write-Host " The target Neon database is 100% verified and operational." -ForegroundColor Green
    Write-Host " Proceed to Step 6 when you are ready to authorize the production cutover." -ForegroundColor Green
    Write-Host "==============================================================================`n" -ForegroundColor Green
}

# ------------------------------------------------------------------------------
# Main Dispatcher
# ------------------------------------------------------------------------------
Show-Banner

# If Step parameter was passed via command line
if ($Step) {
    switch ($Step.ToUpper()) {
        "1"   { Run-Step1; exit $LASTEXITCODE }
        "2"   { Run-Step2; exit $LASTEXITCODE }
        "3"   { Run-Step3; exit $LASTEXITCODE }
        "4"   { Run-Step4; exit $LASTEXITCODE }
        "5"   { Run-Step5; exit $LASTEXITCODE }
        "6"   { Run-Step6; exit $LASTEXITCODE }
        "7"   { Run-Step7; exit $LASTEXITCODE }
        "A"   { Run-AllPreCutover; exit $LASTEXITCODE }
        "ALL" { Run-AllPreCutover; exit $LASTEXITCODE }
        Default {
            Write-Failure "Unknown Step parameter '$Step'. Valid values: 1, 2, 3, 4, 5, 6, 7, All"
            exit 1
        }
    }
}

# Interactive loop
while ($true) {
    Show-Menu
    $choice = (Read-Host "Enter your choice").Trim().ToUpper()

    try {
        switch ($choice) {
            "1" { Run-Step1 }
            "2" { Run-Step2 }
            "3" { Run-Step3 }
            "4" { Run-Step4 }
            "5" { Run-Step5 }
            "6" { Run-Step6 }
            "7" { Run-Step7 }
            "A" { Run-AllPreCutover }
            "Q" {
                Write-Host "`nExiting MedPulse Migration Toolkit. Goodbye!`n" -ForegroundColor Cyan
                exit 0
            }
            Default {
                Write-Warning "Invalid selection. Please choose an option from the menu."
            }
        }
    } catch {
        Write-Failure "An error occurred: $_"
    }

    Write-Host "`nPress Enter to return to menu..." -ForegroundColor Gray
    Read-Host | Out-Null
}
