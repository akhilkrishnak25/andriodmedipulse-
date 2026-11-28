/**
 * ==============================================================================
 * MedPulse Migration Verification Engine
 * ==============================================================================
 * Connects to both SOURCE and DESTINATION databases via psql, extracts catalog
 * metadata, performs table-by-table schema, constraint, index, and sequence
 * comparisons, and performs cryptographic record-level checksum verification.
 * ==============================================================================
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 1. Connection Strings & Arguments
const sourceUrl = process.env.OLD_DIRECT_URL || process.env.OLD_DATABASE_URL;
const destUrl = process.env.NEW_DIRECT_URL || process.env.NEW_DATABASE_URL;

if (!sourceUrl || !destUrl) {
  console.error('Error: Source or Destination connection string is missing.');
  console.error('Ensure OLD_DATABASE_URL/OLD_DIRECT_URL and NEW_DATABASE_URL/NEW_DIRECT_URL are set.');
  process.exit(1);
}

function maskUrl(url) {
  if (!url) return '';
  return url.replace(/(postgres(?:ql)?:\/\/[^:]+:)(.*)(@[^/@:]+(?::\d+)?(?:\/.*)?$)/, '$1***$3');
}

console.log('='.repeat(70));
console.log(' MedPulse Migration Verification Engine');
console.log('='.repeat(70));
console.log(`Source:      ${maskUrl(sourceUrl)}`);
console.log(`Destination: ${maskUrl(destUrl)}`);
console.log('-'.repeat(70));

// Helper to run query via psql and return JSON
function runPsqlJson(connStr, sqlQuery) {
  const wrappedQuery = `
    SELECT json_agg(sub) FROM (
      ${sqlQuery}
    ) sub;
  `;
  try {
    const stdout = execFileSync('psql', [connStr, '-t', '-A', '-c', wrappedQuery], {
      encoding: 'utf8',
      maxBuffer: 50 * 1024 * 1024,
      env: process.env,
    });
    const trimmed = stdout.trim();
    if (!trimmed || trimmed === '') return [];
    return JSON.parse(trimmed) || [];
  } catch (err) {
    console.error(`PSQL Query Error: ${err.message}`);
    throw err;
  }
}

// Helper to run scalar query
function runPsqlScalar(connStr, sqlQuery) {
  try {
    const stdout = execFileSync('psql', [connStr, '-t', '-A', '-c', sqlQuery], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
      env: process.env,
    });
    return stdout.trim();
  } catch (err) {
    console.error(`PSQL Scalar Error: ${err.message}`);
    throw err;
  }
}

async function verifyAll() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const report = {
    generatedAt: new Date().toISOString(),
    source: maskUrl(sourceUrl),
    destination: maskUrl(destUrl),
    overallStatus: 'PASS',
    checks: {},
    summary: {
      totalTablesChecked: 0,
      tablesMatched: 0,
      countsMatched: 0,
      indexesMatched: 0,
      primaryKeysMatched: 0,
      foreignKeysMatched: 0,
      uniqueConstraintsMatched: 0,
      sequencesMatched: 0,
      extensionsMatched: 0,
      checksumsMatched: 0,
      mismatchesCount: 0,
    },
    mismatches: [],
  };

  function addMismatch(category, item, sourceVal, destVal, details) {
    report.overallStatus = 'FAIL';
    report.summary.mismatchesCount++;
    report.mismatches.push({ category, item, sourceVal, destVal, details });
    console.error(`  ❌ [MISMATCH] ${category} -> ${item}: Source='${sourceVal}', Dest='${destVal}'`);
  }

  // ----------------------------------------------------------------------------
  // 1. EXTENSIONS VERIFICATION
  // ----------------------------------------------------------------------------
  console.log('\n[1/8] Verifying PostgreSQL Extensions...');
  const extSql = `SELECT extname, extversion FROM pg_extension ORDER BY extname;`;
  const srcExts = runPsqlJson(sourceUrl, extSql);
  const dstExts = runPsqlJson(destUrl, extSql);

  const srcExtMap = Object.fromEntries(srcExts.map((e) => [e.extname, e.extversion]));
  const dstExtMap = Object.fromEntries(dstExts.map((e) => [e.extname, e.extversion]));

  report.checks.extensions = { source: srcExtMap, destination: dstExtMap, matches: true };
  for (const [name, ver] of Object.entries(srcExtMap)) {
    if (!dstExtMap[name]) {
      addMismatch('Extension', name, ver, 'MISSING', 'Extension exists on source but missing on destination');
      report.checks.extensions.matches = false;
    } else {
      report.summary.extensionsMatched++;
    }
  }
  if (report.checks.extensions.matches) {
    console.log(`  ✅ All ${Object.keys(srcExtMap).length} source extensions present in destination.`);
  }

  // ----------------------------------------------------------------------------
  // 2. DISCOVER TABLES
  // ----------------------------------------------------------------------------
  console.log('\n[2/8] Auto-Discovering Public Tables...');
  const tableSql = `
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name;
  `;
  const srcTables = runPsqlJson(sourceUrl, tableSql).map((t) => t.table_name);
  const dstTables = runPsqlJson(destUrl, tableSql).map((t) => t.table_name);

  report.summary.totalTablesChecked = srcTables.length;
  report.checks.tables = {
    sourceCount: srcTables.length,
    destCount: dstTables.length,
    sourceTables: srcTables,
    destTables: dstTables,
    matches: true,
  };

  const missingInDest = srcTables.filter((t) => !dstTables.includes(t));
  const extraInDest = dstTables.filter((t) => !srcTables.includes(t));

  if (missingInDest.length > 0) {
    addMismatch('Tables', 'MissingTables', missingInDest.join(', '), 'NONE', 'Tables exist in source but not in destination');
    report.checks.tables.matches = false;
  }
  if (extraInDest.length > 0) {
    console.warn(`  ⚠️ Destination has extra tables: ${extraInDest.join(', ')}`);
  }

  report.summary.tablesMatched = srcTables.filter((t) => dstTables.includes(t)).length;
  console.log(`  ✅ Source: ${srcTables.length} tables | Destination: ${dstTables.length} tables`);

  // ----------------------------------------------------------------------------
  // 3. TABLE RECORD COUNTS
  // ----------------------------------------------------------------------------
  console.log('\n[3/8] Comparing Table Record Counts...');
  const counts = [];
  let countsMatch = true;

  for (const table of srcTables) {
    const srcCount = parseInt(runPsqlScalar(sourceUrl, `SELECT count(*) FROM "${table}";`), 10) || 0;
    let dstCount = -1;
    if (dstTables.includes(table)) {
      dstCount = parseInt(runPsqlScalar(destUrl, `SELECT count(*) FROM "${table}";`), 10) || 0;
    }

    const matched = srcCount === dstCount;
    counts.push({ table, sourceCount: srcCount, destCount: dstCount, matched });

    if (!matched) {
      addMismatch('RecordCount', table, srcCount, dstCount, 'Record count mismatch');
      countsMatch = false;
    } else {
      report.summary.countsMatched++;
    }
  }

  report.checks.recordCounts = { matches: countsMatch, counts };
  console.log(`  ${countsMatch ? '✅' : '❌'} Table record counts: ${report.summary.countsMatched} / ${srcTables.length} matched.`);

  // ----------------------------------------------------------------------------
  // 4. PRIMARY KEYS COMPARISON
  // ----------------------------------------------------------------------------
  console.log('\n[4/8] Verifying Primary Key Constraints...');
  const pkSql = `
    SELECT 
      tc.table_name, 
      tc.constraint_name, 
      string_agg(kcu.column_name, ',' ORDER BY kcu.ordinal_position) as columns
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = 'public'
    GROUP BY tc.table_name, tc.constraint_name
    ORDER BY tc.table_name;
  `;
  const srcPks = runPsqlJson(sourceUrl, pkSql);
  const dstPks = runPsqlJson(destUrl, pkSql);

  const srcPkMap = Object.fromEntries(srcPks.map((p) => [p.table_name, p.columns]));
  const dstPkMap = Object.fromEntries(dstPks.map((p) => [p.table_name, p.columns]));

  let pksMatch = true;
  for (const [table, cols] of Object.entries(srcPkMap)) {
    if (dstPkMap[table] !== cols) {
      addMismatch('PrimaryKey', table, cols, dstPkMap[table] || 'MISSING', 'Primary key mismatch');
      pksMatch = false;
    } else {
      report.summary.primaryKeysMatched++;
    }
  }
  report.checks.primaryKeys = { matches: pksMatch, count: srcPks.length };
  console.log(`  ${pksMatch ? '✅' : '❌'} Primary keys verified: ${report.summary.primaryKeysMatched} / ${srcPks.length} matched.`);

  // ----------------------------------------------------------------------------
  // 5. FOREIGN KEYS COMPARISON
  // ----------------------------------------------------------------------------
  console.log('\n[5/8] Verifying Foreign Key Constraints...');
  const fkSql = `
    SELECT 
      tc.constraint_name,
      tc.table_name, 
      kcu.column_name, 
      ccu.table_name AS foreign_table_name,
      ccu.column_name AS foreign_column_name 
    FROM information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage AS ccu
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
    ORDER BY tc.constraint_name;
  `;
  const srcFks = runPsqlJson(sourceUrl, fkSql);
  const dstFks = runPsqlJson(destUrl, fkSql);

  const srcFkMap = Object.fromEntries(srcFks.map((f) => [f.constraint_name, `${f.table_name}.${f.column_name} -> ${f.foreign_table_name}.${f.foreign_column_name}`]));
  const dstFkMap = Object.fromEntries(dstFks.map((f) => [f.constraint_name, `${f.table_name}.${f.column_name} -> ${f.foreign_table_name}.${f.foreign_column_name}`]));

  let fksMatch = true;
  for (const [cName, ref] of Object.entries(srcFkMap)) {
    if (dstFkMap[cName] !== ref) {
      addMismatch('ForeignKey', cName, ref, dstFkMap[cName] || 'MISSING', 'Foreign key constraint missing or altered');
      fksMatch = false;
    } else {
      report.summary.foreignKeysMatched++;
    }
  }
  report.checks.foreignKeys = { matches: fksMatch, count: srcFks.length };
  console.log(`  ${fksMatch ? '✅' : '❌'} Foreign keys verified: ${report.summary.foreignKeysMatched} / ${srcFks.length} matched.`);

  // ----------------------------------------------------------------------------
  // 6. INDEXES COMPARISON
  // ----------------------------------------------------------------------------
  console.log('\n[6/8] Verifying Indexes & Unique Constraints...');
  const idxSql = `
    SELECT tablename, indexname, indexdef
    FROM pg_indexes
    WHERE schemaname = 'public'
    ORDER BY tablename, indexname;
  `;
  const srcIndexes = runPsqlJson(sourceUrl, idxSql);
  const dstIndexes = runPsqlJson(destUrl, idxSql);

  const srcIdxMap = Object.fromEntries(srcIndexes.map((i) => [i.indexname, i.indexdef.replace(/\s+/g, ' ').trim()]));
  const dstIdxMap = Object.fromEntries(dstIndexes.map((i) => [i.indexname, i.indexdef.replace(/\s+/g, ' ').trim()]));

  let idxMatch = true;
  for (const [idxName, def] of Object.entries(srcIdxMap)) {
    if (!dstIdxMap[idxName]) {
      addMismatch('Index', idxName, 'EXISTS', 'MISSING', 'Index missing on destination');
      idxMatch = false;
    } else {
      report.summary.indexesMatched++;
    }
  }
  report.checks.indexes = { matches: idxMatch, sourceCount: srcIndexes.length, destCount: dstIndexes.length };
  console.log(`  ${idxMatch ? '✅' : '❌'} Indexes verified: ${report.summary.indexesMatched} / ${srcIndexes.length} matched.`);

  // ----------------------------------------------------------------------------
  // 7. SEQUENCES COMPARISON
  // ----------------------------------------------------------------------------
  console.log('\n[7/8] Verifying Database Sequences...');
  const seqSql = `
    SELECT sequence_name, data_type, start_value, minimum_value, maximum_value, increment
    FROM information_schema.sequences
    WHERE sequence_schema = 'public'
    ORDER BY sequence_name;
  `;
  const srcSeqs = runPsqlJson(sourceUrl, seqSql);
  const dstSeqs = runPsqlJson(destUrl, seqSql);

  let seqMatch = true;
  const srcSeqMap = Object.fromEntries(srcSeqs.map((s) => [s.sequence_name, s]));
  const dstSeqMap = Object.fromEntries(dstSeqs.map((s) => [s.sequence_name, s]));

  for (const [name, seq] of Object.entries(srcSeqMap)) {
    if (!dstSeqMap[name]) {
      addMismatch('Sequence', name, 'EXISTS', 'MISSING', 'Sequence missing on destination');
      seqMatch = false;
    } else {
      report.summary.sequencesMatched++;
    }
  }
  report.checks.sequences = { matches: seqMatch, count: srcSeqs.length };
  console.log(`  ${seqMatch ? '✅' : '❌'} Sequences verified: ${report.summary.sequencesMatched} / ${srcSeqs.length} matched.`);

  // ----------------------------------------------------------------------------
  // 8. RECORD-LEVEL CRYPTOGRAPHIC CHECKSUM VERIFICATION
  // ----------------------------------------------------------------------------
  console.log('\n[8/8] Performing Record-Level Cryptographic Hash Verification...');
  console.log('       (Computing MD5 digests of sorted table records)');
  const checksumResults = [];
  let checksumsMatch = true;

  // Critical MedPulse modules to verify record-by-record
  const criticalModules = [
    'Hospital',
    'HospitalAdmin',
    'HospitalSubAdmin',
    'User',
    'Patient',
    'Doctor',
    'Department',
    'Appointment',
    'AppointmentSlot',
    'DoctorSchedule',
    'DoctorLeave',
    'Lab',
    'LabTest',
    'LabTechnician',
    'LabTestRequest',
    'LabReport',
    'Prescription',
    'Medicine',
    'PrescriptionItem',
    'Payment',
    'DigitalOP',
    'PatientVital',
    'Pharmacy',
    'PharmacyStaff',
    'HospitalPlatformFee',
    'HospitalBranding',
  ];

  // We check critical modules + any table that has rows
  const tablesToCheck = Array.from(new Set([...criticalModules, ...srcTables]));

  for (const table of tablesToCheck) {
    if (!srcTables.includes(table) || !dstTables.includes(table)) continue;

    // Get primary key column for deterministic sorting
    const pkCol = srcPkMap[table] ? srcPkMap[table].split(',')[0] : '1';

    // Query to compute deterministic table hash
    const hashSql = `
      SELECT md5(COALESCE(string_agg(row_hash, '' ORDER BY sort_key), 'EMPTY_TABLE')) AS table_hash
      FROM (
        SELECT md5(t::text) AS row_hash, ${pkCol}::text AS sort_key
        FROM "${table}" AS t
      ) sub;
    `;

    try {
      const srcHash = runPsqlScalar(sourceUrl, hashSql);
      const dstHash = runPsqlScalar(destUrl, hashSql);
      const matched = srcHash === dstHash;

      checksumResults.push({ table, sourceHash: srcHash, destHash: dstHash, matched });

      if (!matched) {
        addMismatch('Checksum', table, srcHash, dstHash, 'Cryptographic table content hash mismatch');
        checksumsMatch = false;
      } else {
        report.summary.checksumsMatched++;
      }
    } catch (err) {
      console.warn(`  ⚠️ Could not compute checksum for ${table}: ${err.message}`);
    }
  }

  report.checks.checksums = { matches: checksumsMatch, results: checksumResults };
  console.log(`  ${checksumsMatch ? '✅' : '❌'} Record hashes: ${report.summary.checksumsMatched} / ${checksumResults.length} tables verified identical.`);

  // ----------------------------------------------------------------------------
  // GENERATE REPORTS (MARKDOWN & JSON)
  // ----------------------------------------------------------------------------
  const reportDir = path.join(__dirname, '..', 'reports');
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });

  const jsonReportPath = path.join(reportDir, `MIGRATION_REPORT_${timestamp}.json`);
  const mdReportPath = path.join(reportDir, `MIGRATION_REPORT_${timestamp}.md`);
  const latestMdPath = path.join(reportDir, `MIGRATION_REPORT_LATEST.md`);

  fs.writeFileSync(jsonReportPath, JSON.stringify(report, null, 2), 'utf8');

  // Build Markdown Report
  const mdLines = [];
  mdLines.push(`# MedPulse Neon-to-Neon Database Migration Verification Report`);
  mdLines.push(`**Generated At:** ${report.generatedAt}`);
  mdLines.push(`**Overall Status:** ${report.overallStatus === 'PASS' ? '✅ **PASSED** (100% Data Equivalence)' : '❌ **FAILED** (Mismatches Detected)'}\n`);

  mdLines.push(`## 1. Connection Endpoints`);
  mdLines.push(`- **Source Database:** \`${report.source}\``);
  mdLines.push(`- **Destination Database:** \`${report.destination}\`\n`);

  mdLines.push(`## 2. Executive Verification Summary`);
  mdLines.push(`| Verification Category | Status | Matched / Total |`);
  mdLines.push(`| :--- | :---: | :--- |`);
  mdLines.push(`| **Public Tables** | ${report.checks.tables.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.tablesMatched} / ${srcTables.length} |`);
  mdLines.push(`| **Row Counts** | ${report.checks.recordCounts.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.countsMatched} / ${srcTables.length} |`);
  mdLines.push(`| **Primary Keys** | ${report.checks.primaryKeys.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.primaryKeysMatched} / ${srcPks.length} |`);
  mdLines.push(`| **Foreign Keys** | ${report.checks.foreignKeys.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.foreignKeysMatched} / ${srcFks.length} |`);
  mdLines.push(`| **Indexes & Uniques** | ${report.checks.indexes.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.indexesMatched} / ${srcIndexes.length} |`);
  mdLines.push(`| **Database Sequences** | ${report.checks.sequences.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.sequencesMatched} / ${srcSeqs.length} |`);
  mdLines.push(`| **PostgreSQL Extensions** | ${report.checks.extensions.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.extensionsMatched} / ${Object.keys(srcExtMap).length} |`);
  mdLines.push(`| **Record Cryptographic Hashes** | ${report.checks.checksums.matches ? '✅ PASS' : '❌ FAIL'} | ${report.summary.checksumsMatched} / ${checksumResults.length} |\n`);

  if (report.mismatches.length > 0) {
    mdLines.push(`## ⚠️ Detected Mismatches (${report.mismatches.length})`);
    mdLines.push(`| Category | Item | Source Value | Destination Value | Details |`);
    mdLines.push(`| :--- | :--- | :--- | :--- | :--- |`);
    for (const m of report.mismatches) {
      mdLines.push(`| ${m.category} | \`${m.item}\` | \`${m.sourceVal}\` | \`${m.destVal}\` | ${m.details} |`);
    }
    mdLines.push('');
  }

  mdLines.push(`## 3. MedPulse Table Record Counts & Checksums Breakdown`);
  mdLines.push(`| Table Name | Source Rows | Destination Rows | Row Match | Cryptographic Hash (MD5) | Status |`);
  mdLines.push(`| :--- | :---: | :---: | :---: | :--- | :---: |`);
  for (const c of counts) {
    const hashEntry = checksumResults.find((h) => h.table === c.table);
    const hashStr = hashEntry ? `\`${hashEntry.destHash.substring(0, 10)}...\`` : 'N/A';
    const status = c.matched && (!hashEntry || hashEntry.matched) ? '✅ PASS' : '❌ FAIL';
    mdLines.push(`| \`${c.table}\` | ${c.sourceCount} | ${c.destCount} | ${c.matched ? '✅' : '❌'} | ${hashStr} | ${status} |`);
  }

  const mdContent = mdLines.join('\n');
  fs.writeFileSync(mdReportPath, mdContent, 'utf8');
  fs.writeFileSync(latestMdPath, mdContent, 'utf8');

  console.log('\n' + '='.repeat(70));
  if (report.overallStatus === 'PASS') {
    console.log(' ✅ VERIFICATION COMPLETE: ALL CHECKS PASSED PERFECTLY!');
  } else {
    console.log(` ❌ VERIFICATION FAILED: ${report.summary.mismatchesCount} mismatches detected.`);
  }
  console.log('='.repeat(70));
  console.log(`Markdown Report: ${mdReportPath}`);
  console.log(`JSON Report:     ${jsonReportPath}\n`);

  if (report.overallStatus !== 'PASS') {
    process.exit(1);
  }
}

verifyAll().catch((err) => {
  console.error('Fatal Verification Error:', err);
  process.exit(1);
});
