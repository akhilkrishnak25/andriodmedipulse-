# MedPulse Neon-to-Neon Database Migration Automation Toolkit

A production-grade, reusable, and safe database migration toolkit engineered for migrating the **MedPulse** multi-hospital doctor appointment and OP booking SaaS platform from an existing Neon PostgreSQL project to a newly created Neon PostgreSQL project, with seamless Render deployment cutover.

---

## 1. System & Architecture Overview

```
                      [ SOURCE NEON PROJECT ]
             (ep-ancient-cherry-azyoxj8v / Quota Limited)
                                │
                        (pg_dump Custom -Fc)
                                ▼
               [ TIMESTAMPED BACKUP ARCHIVE (.dump) ]
                 (migration/backups/medpulse_*.dump)
                                │
                       (pg_restore --clean)
                                ▼
                    [ DESTINATION NEON PROJECT ]
                    (ep-new-project-xxxx / New)
                                │
     ┌──────────────────────────┴──────────────────────────┐
     ▼                                                     ▼
[ Deep Data Verification ]                   [ Backend Operational Tests ]
- 38 MedPulse Tables                         - Prisma Engine Connectivity
- Record Counts                              - Multi-Hospital Tenant Isolation
- Primary & Foreign Keys                     - Bcrypt Password Hash Verification
- Indexes & Unique Constraints               - ACID Transaction Rollback
- Monotonic Sequences                        - OP Booking & Duplicate Prevention
- Cryptographic MD5 Record Hashes            - Foreign Key Graph Validation
     │                                                     │
     └──────────────────────────┬──────────────────────────┘
                                ▼
               [ RENDER PRODUCTION CUTOVER GATE ]
                  (Explicit Human Confirmation)
                                │
                                ▼
                  [ LIVE RENDER BACKEND SERVICE ]
               (medipulse-backend-veca.onrender.com)
```

---

## 2. Directory Structure

```
migration/
├── .env.migration.example       # Template for Neon credentials & Render settings
├── migrate.ps1                  # Master interactive migration orchestrator
├── README.md                    # This complete runbook & engineering manual
├── backups/                     # Storage for timestamped .dump archives (git-ignored)
│   └── .gitkeep
├── logs/                        # Detailed migration execution logs (git-ignored)
│   └── .gitkeep
├── reports/                     # Generated verification markdown & JSON reports
│   └── MIGRATION_REPORT_TEMPLATE.md
└── scripts/
    ├── common.ps1               # Shared utilities: auto-detect tools, URL masking, logging
    ├── 01_preflight_check.ps1   # Validates connections, PostgreSQL versions, extensions
    ├── 02_export_database.ps1   # Exports custom-format (-Fc) dump with TOC validation
    ├── 03_restore_database.ps1  # Restores schema & data into target with --no-owner --no-acl
    ├── 04_verify_data.ps1       # Wrapper for verification engine
    ├── verify_engine.js         # Deep verification: counts, constraints, indexes & MD5 hashes
    ├── 05_backend_test.ps1      # Wrapper for backend operational tests
    ├── test_backend_integration.js # Tests MedPulse Prisma models, isolation, auth & booking
    ├── 06_render_cutover_prep.ps1 # Production Render cutover preparation & approval gate
    └── 07_rollback.ps1          # Emergency rollback runbook & script
```

---

## 3. Prerequisites

| Tool | Version Requirement | Purpose |
| :--- | :--- | :--- |
| **Windows PowerShell** | PowerShell 5.1+ / PS Core 7+ | Automation shell for orchestration scripts |
| **PostgreSQL Client** | PostgreSQL 18+ (`pg_dump`, `pg_restore`, `psql`) | Native database export, import, and catalog queries |
| **Node.js** | Node.js 18+ (Node 24 installed) | Verification engine and Prisma E2E test runner |
| **Source Neon Project** | Neon PostgreSQL (Active / Direct access) | Source database to export |
| **Target Neon Project** | Fresh Neon PostgreSQL Project | Destination database |

> **Note on PostgreSQL Tools:** The toolkit automatically searches `C:\Program Files\PostgreSQL\*\bin` if `pg_dump` is not in your system PATH.

---

## 4. Quick Start Setup

### Step A: Configure Migration Environment
From the repository root or inside `migration/`:

```powershell
Copy-Item migration/.env.migration.example migration/.env.migration
```

Open `migration/.env.migration` in your text editor and fill in your connection strings:

```env
# Source (Old) Neon Database
OLD_DATABASE_URL="postgresql://neondb_owner:YOUR_PASS@ep-ancient-cherry-azyoxj8v-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
OLD_DIRECT_URL="postgresql://neondb_owner:YOUR_PASS@ep-ancient-cherry-azyoxj8v.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# Destination (New) Neon Database
NEW_DATABASE_URL="postgresql://neondb_owner:NEW_PASS@ep-new-project-pooler.region.aws.neon.tech/neondb?sslmode=require"
NEW_DIRECT_URL="postgresql://neondb_owner:NEW_PASS@ep-new-project.region.aws.neon.tech/neondb?sslmode=require"
```

> **CRITICAL NEON CONNECTION NOTE:**
> - **Direct URL (`DIRECT_URL`):** Host does **NOT** contain `-pooler`. Connects directly to the compute node. **Required for `pg_dump` and `pg_restore`**.
> - **Pooled URL (`DATABASE_URL`):** Host contains `-pooler`. Connects through pgBouncer for high-concurrency app requests. **Used by Render backend runtime**.

---

## 5. Migration Execution Workflow

Run the master interactive orchestrator from PowerShell:

```powershell
.\migrate.ps1
```

Or from inside `migration/`:
```powershell
cd migration
.\migrate.ps1
```

You will see the interactive control menu:

```
==============================================================================
   __  ___         ______       __          
  /  |/  /__ ___  / _  /_ _____/ /__ ___    
 / /|_/ / -_) _ \/ ___/ // / _  (_-</ -_)   
/_/  /_/\__/\_,_/_/   \_,_/\_,_/___/\__/    
                                            
 Neon-to-Neon Database Migration Automation Toolkit
 Multi-Hospital SaaS Application (MedPulse)
==============================================================================

Select an operation to execute:
  [1] Pre-Flight Checks & Version Discovery       (01_preflight_check.ps1)
  [2] Database Export via pg_dump (-Fc)           (02_export_database.ps1)
  [3] Database Restoration via pg_restore         (03_restore_database.ps1)
  [4] Comprehensive Data & Schema Verification    (04_verify_data.ps1)
  [5] Backend Integration & Booking Tests         (05_backend_test.ps1)
  [6] Render Production Cutover (Manual / API)    (06_render_cutover_prep.ps1)
  [7] Emergency Production Rollback Runbook       (07_rollback.ps1)
  ------------------------------------------------------------
  [A] Run Full Safe Pre-Cutover Pipeline (Steps 1 -> 5)
  [Q] Exit Toolkit
```

---

## 6. Step-by-Step Execution Guide

### Step 1: Pre-Flight Checks & Version Discovery
```powershell
.\migrate.ps1 -Step 1
```
- Tests connectivity to both Source and Target databases using masked connection strings.
- Discovers PostgreSQL engine versions (`PostgreSQL 18.x`).
- Inspects installed extensions (`uuid-ossp`, `pgcrypto`, `pg_stat_statements`).
- Counts existing tables and confirms destination state.

### Step 2: Full Database Export
```powershell
.\migrate.ps1 -Step 2
```
- Runs `pg_dump` using PostgreSQL Custom Archive Format (`-Fc`).
- Creates timestamped archive in `migration/backups/medpulse_backup_YYYYMMDD_HHMMSS.dump`.
- Flags used: `--no-owner --no-privileges --verbose`.
- Verifies archive integrity using `pg_restore --list`.
- Records latest backup pointer in `latest_backup.txt`.

### Step 3: Database Restoration
```powershell
.\migrate.ps1 -Step 3
```
- Restores backup archive into target Neon database.
- Flags used: `--clean --if-exists --no-owner --no-acl`.
- Enables prerequisite extensions (`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`).
- Automatically handles cloud owner permissions and drop notices.
- Verifies public table count > 0.
- **Source database is completely untouched**.

### Step 4: Comprehensive Data & Schema Verification
```powershell
.\migrate.ps1 -Step 4
```
- Executes `verify_engine.js`.
- Discovers all tables dynamically from PostgreSQL catalog.
- Compares:
  1. All 38 MedPulse tables.
  2. Exact row count for every table.
  3. Primary Key constraints.
  4. Foreign Key constraints and cascade rules.
  5. Unique constraints (slugs, codes, slots, tokens).
  6. Table performance indexes.
  7. Monotonic sequences.
  8. Installed extensions.
  9. **Cryptographic Checksum Verification**: Computes an MD5 hash of all sorted rows for critical MedPulse tables (`Hospital`, `Doctor`, `Patient`, `Appointment`, `Payment`, `DigitalOP`, `Prescription`, `LabTest`, etc.).
- Generates:
  - `migration/reports/MIGRATION_REPORT_YYYYMMDD_HHMMSS.md`
  - `migration/reports/MIGRATION_REPORT_YYYYMMDD_HHMMSS.json`
  - `migration/reports/MIGRATION_REPORT_LATEST.md`

### Step 5: Backend Integration & Booking Transaction Tests
```powershell
.\migrate.ps1 -Step 5
```
- Uses MedPulse's actual `@prisma/client` pointing to `NEW_DATABASE_URL`.
- Executes 7 operational validation suites:
  1. Database Ping & query latency.
  2. Multi-hospital entity discovery (`Hospital`, `Department`, `Doctor`).
  3. **Multi-Hospital Tenant Isolation**: Proves Hospital A doctors and appointments are strictly separated from Hospital B.
  4. **Authentication Compatibility**: Validates Bcrypt `$2a$/$2b$` password hash verification on target database.
  5. **ACID Transaction Rollback**: Inserts test record in `$transaction`, throws exception, and asserts 0 ghost records remain.
  6. **OP Booking Flow & Conflict Prevention**: Creates a slot, verifies unique slot constraint prevents double booking, and cleans up cleanly.
  7. **Digital OP & Payment Graph**: Confirms 1:1 and 1:N relations.

### Step 6: Render Production Cutover Preparation & Execution
```powershell
.\migrate.ps1 -Step 6
```
- Verifies pre-cutover checklist.
- Displays target production environment variables with safe masking.
- **Requires explicit human confirmation before switching production traffic**.
- **Option A (Manual Dashboard - Recommended):** Step-by-step instructions for Render Dashboard.
- **Option B (Automated API):** If `RENDER_API_KEY` and `RENDER_SERVICE_ID` are configured, updates Render environment variables via API after you type:
  `CONFIRM PRODUCTION CUTOVER`
- Executes post-cutover smoke test commands.

### Step 7: Emergency Rollback Runbook
```powershell
.\migrate.ps1 -Step 7
```
- Since the source database was never modified, rollback is instant and risk-free.
- Provides immediate steps to revert Render `DATABASE_URL` and `DIRECT_URL` back to the old database.

---

## 7. MedPulse Application Schema Discovery

The toolkit dynamically discovered and verified all 38 Prisma models in the MedPulse schema:

| Module | Prisma Model Name | Description |
| :--- | :--- | :--- |
| **Hospital Management** | `Hospital` | Hospital master entity, address, contact, facilities |
| | `HospitalBranding` | Letterhead header/footer images, watermarks |
| | `HospitalPlatformFee` | Convenience fee configuration (Fixed / Percentage) |
| **Administration** | `HospitalAdmin` | Hospital administrator accounts |
| | `HospitalSubAdmin` | Hospital sub-administrator role with permissions |
| | `SupportStaff` | Hospital nursing and desk staff |
| **Clinical Staff** | `Doctor` | Doctor profile, consultation fees, header/footer images |
| | `DoctorSchedule` | Weekly working days, hours, and slot durations |
| | `DoctorLeave` | Leave and absence calendar |
| **Departments** | `Department` | Clinical departments per hospital (`unique([hospitalId, slug])`) |
| **Patients** | `Patient` | Patient demographics, MRN number, hospital linkage |
| | `PatientVital` | BP, pulse, temp, SpO2, height, weight recordings |
| | `MedicalRecord` | Clinical consultation history and notes |
| **OP Booking** | `Appointment` | Main OP appointment booking record |
| | `AppointmentSlot` | Slot booking locking and availability |
| | `DigitalOP` | Monotonic OP ticket number, QR code data, PDF token |
| **Financials** | `Payment` | Razorpay order, payment ID, signature, fee breakdown |
| **Pharmacy & Prescriptions**| `Prescription` | Doctor prescriptions and diagnosis |
| | `PrescriptionItem` | Individual prescribed medicines with dosage and frequency |
| | `PrescriptionTemplate`| Doctor quick-entry diagnosis & medicine templates |
| | `Medicine` | Comprehensive medicine master catalog |
| | `Pharmacy` | Hospital and retail pharmacy master |
| | `PharmacyStaff` | Pharmacist credentials and hospital association |
| **Diagnostics & Labs** | `Lab` | Hospital and independent diagnostic lab master |
| | `LabTest` | Test catalog and pricing per lab |
| | `LabTechnician` | Laboratory technician accounts |
| | `LabTestRequest` | Doctor or patient lab investigation orders |
| | `LabReport` | Diagnostic test results and report file links |
| | `LabTestTemplate` | Reusable test order bundles |
| **System & Security** | `User` | Core authentication accounts (Bcrypt passwordHash) |
| | `OtpVerification` | Mobile login and verification codes |
| | `AccountToken` | Account activation and password reset tokens |
| | `AuditLog` | Platform administrative action audit log |
| | `StoredFile` | System attachments and binary storage |
| | `ConsultationDraft` | Doctor work-in-progress consultation autosave |
| | `Advertisement` | Hospital and lab promotion banners |
| | `Review` | Patient doctor reviews and ratings |
| | `Notification` | System notifications and alert triggers |

---

## 8. Safety & Compliance Guarantees

1. **Zero Modification to Source Database:** The migration toolkit only runs read-only commands (`pg_dump`, `SELECT count(*)`, `SELECT md5(...)`) against `OLD_DATABASE_URL`. It will **never** execute `DROP`, `DELETE`, `UPDATE`, `ALTER`, or write queries on the old database.
2. **Never Expose Secrets:** All scripts use `Mask-ConnectionString` and `Mask-Secret`. Passwords are substituted with `***` across terminal outputs and log files.
3. **Git Protection:** Database backups (`*.dump`, `*.sql`, `backups/`) and environment configuration files (`.env.migration*`) are strictly ignored in `.gitignore`.
4. **Idempotent Restoration:** Step 3 uses `--clean --if-exists`, meaning the restore script can be rerun multiple times safely without corrupting or duplicating records.
5. **Human Approval Safeguard:** No live production traffic or Render environment variables can be changed without explicit, typed human confirmation (`CONFIRM PRODUCTION CUTOVER`).

---

## 9. Troubleshooting & FAQ

### Q1: `pg_dump` fails with `connection to server ... failed: FATAL: password authentication failed`
- Confirm that you copied the exact password from the Neon Console.
- Ensure special characters in passwords are URL-encoded if applicable.

### Q2: `pg_dump` fails with error connecting to `-pooler` endpoint
- Neon connection poolers (pgBouncer) do not support the catalog queries and session-level features required by `pg_dump`.
- Always use the **Direct URL** (`ep-xxxx.c-3.ap-southeast-1.aws.neon.tech`) for `OLD_DIRECT_URL`. The toolkit will automatically strip `-pooler.` if detected.

### Q3: Why does `pg_restore` output warnings like `relation "..." does not exist, skipping`?
- This is normal when `--clean --if-exists` drops tables before creating them on a fresh database. The script checks for exit code `<= 1` and validates that all tables are properly created.

### Q4: How long does the migration take?
- For a typical MedPulse database (under 1 GB), export takes ~5-15 seconds, restore takes ~10-25 seconds, and verification takes ~10-20 seconds. Total migration time is typically under 2 minutes.

---

## 10. Support & Operations
For questions or issues during migration execution, review the timestamped logs generated in `migration/logs/` or consult the rollback procedure in `scripts/07_rollback.ps1`.
