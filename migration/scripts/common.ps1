# ==============================================================================
# MedPulse Migration Toolkit - Common Utilities (PowerShell)
# ==============================================================================

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Define global paths
$script:MigrationRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$script:LogDir = Join-Path $script:MigrationRoot "logs"
$script:BackupsDir = Join-Path $script:MigrationRoot "backups"
$script:ReportsDir = Join-Path $script:MigrationRoot "reports"

# Ensure directories exist
if (-not (Test-Path $script:LogDir)) { New-Item -ItemType Directory -Path $script:LogDir -Force | Out-Null }
if (-not (Test-Path $script:BackupsDir)) { New-Item -ItemType Directory -Path $script:BackupsDir -Force | Out-Null }
if (-not (Test-Path $script:ReportsDir)) { New-Item -ItemType Directory -Path $script:ReportsDir -Force | Out-Null }

$script:LogFile = Join-Path $script:LogDir ("migration_" + (Get-Date -Format "yyyyMMdd") + ".log")

# ------------------------------------------------------------------------------
# 1. Logging Functions
# ------------------------------------------------------------------------------
function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = (Get-Date -Format "yyyy-MM-dd HH:mm:ss")
    $cleanMessage = Mask-ConnectionString $Message
    $logEntry = "[$timestamp] [$Level] $cleanMessage"
    Add-Content -Path $script:LogFile -Value $logEntry -ErrorAction SilentlyContinue
}

function Write-StepHeader {
    param([string]$Title)
    $border = "=" * 70
    Write-Host "`n$border" -ForegroundColor Cyan
    Write-Host " $Title" -ForegroundColor Cyan -NoNewline
    Write-Host "`n$border`n" -ForegroundColor Cyan
    Write-Log "STEP: $Title" "INFO"
}

function Write-Info {
    param([string]$Message)
    $masked = Mask-ConnectionString $Message
    Write-Host "  [i] $masked" -ForegroundColor Gray
    Write-Log $masked "INFO"
}

function Write-Success {
    param([string]$Message)
    $masked = Mask-ConnectionString $Message
    Write-Host "  [+] $masked" -ForegroundColor Green
    Write-Log $masked "SUCCESS"
}

function Write-Warning {
    param([string]$Message)
    $masked = Mask-ConnectionString $Message
    Write-Host "  [!] $masked" -ForegroundColor Yellow
    Write-Log $masked "WARNING"
}

function Write-Failure {
    param([string]$Message)
    $masked = Mask-ConnectionString $Message
    Write-Host "  [-] $masked" -ForegroundColor Red
    Write-Log $masked "ERROR"
}

# ------------------------------------------------------------------------------
# 2. Credential & String Masking
# ------------------------------------------------------------------------------
function Mask-ConnectionString {
    param([string]$InputString)
    if ([string]::IsNullOrEmpty($InputString)) { return "" }
    # Masks passwords even if they contain '@' or special characters
    return ($InputString -replace '(postgres(?:ql)?://[^:]+:)(.*)(@[^/@:]+(?::\d+)?(?:/.*)?$)', '$1***$3')
}

function Mask-Secret {
    param([string]$Secret)
    if ([string]::IsNullOrEmpty($Secret)) { return "" }
    if ($Secret.Length -le 8) { return "********" }
    return ($Secret.Substring(0, 4) + "..." + $Secret.Substring($Secret.Length - 4))
}

# ------------------------------------------------------------------------------
# 3. PostgreSQL Binary Discovery
# ------------------------------------------------------------------------------
function Find-PostgreSqlTools {
    Write-Info "Searching for PostgreSQL client utilities (pg_dump, pg_restore, psql)..."

    $tools = @("pg_dump", "pg_restore", "psql")
    $missingTools = @()

    foreach ($tool in $tools) {
        $cmd = Get-Command $tool -ErrorAction SilentlyContinue
        if (-not $cmd) {
            $missingTools += $tool
        }
    }

    if ($missingTools.Count -gt 0) {
        Write-Info "Tools not in standard PATH: $($missingTools -join ', '). Searching known directories..."
        $searchRoots = @(
            "C:\Program Files\PostgreSQL",
            "C:\Program Files (x86)\PostgreSQL",
            "$env:LOCALAPPDATA\Programs\PostgreSQL"
        )

        $foundBinDir = $null
        foreach ($root in $searchRoots) {
            if (Test-Path $root) {
                # Find version folders sorted descending (18, 17, 16...)
                $dirs = Get-ChildItem -Path $root -Directory | Sort-Object Name -Descending
                foreach ($dir in $dirs) {
                    $candidateBin = Join-Path $dir.FullName "bin"
                    if ((Test-Path (Join-Path $candidateBin "pg_dump.exe")) -and 
                        (Test-Path (Join-Path $candidateBin "pg_restore.exe")) -and 
                        (Test-Path (Join-Path $candidateBin "psql.exe"))) {
                        $foundBinDir = $candidateBin
                        break
                    }
                }
                if ($foundBinDir) { break }
            }
        }

        if ($foundBinDir) {
            Write-Success "Found PostgreSQL tools at: $foundBinDir"
            $env:PATH = "$foundBinDir;$env:PATH"
        } else {
            Write-Failure "Could not locate pg_dump.exe, pg_restore.exe, or psql.exe."
            Write-Warning "Please install PostgreSQL client tools or add PostgreSQL\bin to PATH."
            throw "PostgreSQL client tools missing."
        }
    }

    $pgDumpVer = (& pg_dump --version)
    $psqlVer = (& psql --version)
    Write-Success "PostgreSQL CLI verified: $pgDumpVer | $psqlVer"
}

# ------------------------------------------------------------------------------
# 4. Environment File Loader
# ------------------------------------------------------------------------------
function Load-MigrationEnv {
    $envCandidates = @(
        (Join-Path $script:MigrationRoot ".env.migration"),
        (Join-Path (Join-Path $script:MigrationRoot "..") ".env.migration"),
        (Join-Path (Join-Path $script:MigrationRoot "..") "backend\.env")
    )

    $envLoaded = $false
    foreach ($cand in $envCandidates) {
        if (Test-Path $cand) {
            Write-Info "Loading environment configuration from: $cand"
            Get-Content $cand | ForEach-Object {
                $line = $_.Trim()
                if ($line -and (-not $line.StartsWith("#"))) {
                    if ($line -match '^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$') {
                        $k = $matches[1]
                        $v = $matches[2].Trim('"').Trim("'")
                        if (-not [string]::IsNullOrEmpty($k)) {
                            [System.Environment]::SetEnvironmentVariable($k, $v, "Process")
                        }
                    }
                }
            }
            $envLoaded = $true
            break
        }
    }

    if (-not $envLoaded) {
        Write-Warning "No .env.migration file found. Using existing process environment variables."
    }

    # Normalize connection strings
    $oldUrl = [System.Environment]::GetEnvironmentVariable("OLD_DATABASE_URL", "Process")
    $oldDirect = [System.Environment]::GetEnvironmentVariable("OLD_DIRECT_URL", "Process")
    $newUrl = [System.Environment]::GetEnvironmentVariable("NEW_DATABASE_URL", "Process")
    $newDirect = [System.Environment]::GetEnvironmentVariable("NEW_DIRECT_URL", "Process")

    # If backend/.env was loaded, it may have DATABASE_URL and DIRECT_URL
    if ([string]::IsNullOrEmpty($oldUrl)) {
        $oldUrl = [System.Environment]::GetEnvironmentVariable("DATABASE_URL", "Process")
        if ($oldUrl) { [System.Environment]::SetEnvironmentVariable("OLD_DATABASE_URL", $oldUrl, "Process") }
    }
    if ([string]::IsNullOrEmpty($oldDirect)) {
        $oldDirect = [System.Environment]::GetEnvironmentVariable("DIRECT_URL", "Process")
        if ($oldDirect) { [System.Environment]::SetEnvironmentVariable("OLD_DIRECT_URL", $oldDirect, "Process") }
    }

    # Auto-derive Direct URL if missing (by removing -pooler from Neon hostname)
    if ([string]::IsNullOrEmpty($oldDirect) -and (-not [string]::IsNullOrEmpty($oldUrl))) {
        if ($oldUrl -match '-pooler\.') {
            $oldDirect = $oldUrl -replace '-pooler\.', '.'
            [System.Environment]::SetEnvironmentVariable("OLD_DIRECT_URL", $oldDirect, "Process")
            Write-Info "Derived OLD_DIRECT_URL by stripping '-pooler' from OLD_DATABASE_URL."
        } else {
            [System.Environment]::SetEnvironmentVariable("OLD_DIRECT_URL", $oldUrl, "Process")
        }
    }

    if ([string]::IsNullOrEmpty($newDirect) -and (-not [string]::IsNullOrEmpty($newUrl))) {
        if ($newUrl -match '-pooler\.') {
            $newDirect = $newUrl -replace '-pooler\.', '.'
            [System.Environment]::SetEnvironmentVariable("NEW_DIRECT_URL", $newDirect, "Process")
            Write-Info "Derived NEW_DIRECT_URL by stripping '-pooler' from NEW_DATABASE_URL."
        } else {
            [System.Environment]::SetEnvironmentVariable("NEW_DIRECT_URL", $newUrl, "Process")
        }
    }

    return @{
        OldDatabaseUrl = [System.Environment]::GetEnvironmentVariable("OLD_DATABASE_URL", "Process")
        OldDirectUrl   = [System.Environment]::GetEnvironmentVariable("OLD_DIRECT_URL", "Process")
        NewDatabaseUrl = [System.Environment]::GetEnvironmentVariable("NEW_DATABASE_URL", "Process")
        NewDirectUrl   = [System.Environment]::GetEnvironmentVariable("NEW_DIRECT_URL", "Process")
    }
}

# ------------------------------------------------------------------------------
# 5. User Confirmation Helper
# ------------------------------------------------------------------------------
function Confirm-Action {
    param(
        [string]$PromptMessage,
        [string]$ExpectedConfirmation = "CONFIRM"
    )

    Write-Host "`n⚠️  ACTION CONFIRMATION REQUIRED" -ForegroundColor Yellow
    Write-Host "   $PromptMessage" -ForegroundColor White
    Write-Host "   To proceed, type '$ExpectedConfirmation' and press Enter: " -ForegroundColor Yellow -NoNewline

    $response = Read-Host
    if ($response -ne $ExpectedConfirmation) {
        Write-Warning "Action aborted by user (input did not match '$ExpectedConfirmation')."
        return $false
    }
    return $true
}
