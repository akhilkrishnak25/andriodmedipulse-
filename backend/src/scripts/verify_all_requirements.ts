import prisma from '../config/prisma';
import { ALL_HOSPITAL_DEPARTMENTS } from '../constants/departments';
import { HospitalService } from '../services/hospital.service';
import { DoctorService } from '../services/doctor.service';
import { LabService } from '../services/lab.service';
import { AdminService } from '../services/admin.service';
import { SuperAdminService } from '../services/superAdmin.service';

async function runVerification() {
  console.log('=== STARTING E2E VERIFICATION OF ALL 4 REQUIREMENTS ===\n');
  let passCount = 0;
  let failCount = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`[PASS] ${msg}`);
      passCount++;
    } else {
      console.error(`[FAIL] ${msg}`);
      failCount++;
    }
  }

  try {
    // ----------------------------------------------------
    // 1. Departments across hospitals
    // ----------------------------------------------------
    console.log('--- 1. Departments across hospitals ---');
    const hospitalCount = await prisma.hospital.count({ where: { status: 'ACTIVE' } });
    console.log(`Total active hospitals in DB: ${hospitalCount}`);

    const sampleHospital = await prisma.hospital.findFirst({
      where: { status: 'ACTIVE' },
      include: { departments: true },
    });
    assert(!!sampleHospital, 'Sample hospital found');
    if (sampleHospital) {
      console.log(`Hospital ${sampleHospital.name} has ${sampleHospital.departments.length} departments.`);
      assert(sampleHospital.departments.length >= 23, `Hospital has at least 23 departments (actual: ${sampleHospital.departments.length})`);

      const missing = ALL_HOSPITAL_DEPARTMENTS.filter(
        (d) => !sampleHospital.departments.some((shd) => shd.slug === d.slug)
      );
      assert(missing.length === 0, `All 23 standard departments exist in hospital (missing: ${missing.map(m => m.name).join(', ')})`);
    }

    // ----------------------------------------------------
    // 2. Department Management & Validation
    // ----------------------------------------------------
    console.log('\n--- 2. Department Management & Validation ---');
    if (sampleHospital) {
      // Find a department with doctors
      const deptWithDoc = await prisma.department.findFirst({
        where: {
          hospitalId: sampleHospital.id,
          doctors: { some: {} },
        },
        include: { _count: { select: { doctors: true } } },
      });

      if (deptWithDoc) {
        console.log(`Found department '${deptWithDoc.name}' with ${deptWithDoc._count.doctors} doctor(s).`);
        try {
          await AdminService.deleteDepartment(sampleHospital.id, deptWithDoc.id);
          assert(false, 'Should throw error when deleting department with doctors');
        } catch (err: any) {
          assert(
            err.message.includes('Cannot delete department with active doctors') ||
            err.message.includes('doctors'),
            `Blocked deletion of department with active doctors: "${err.message}"`
          );
        }
      }

      // Test updating a department
      const deptToUpdate = await prisma.department.findFirst({
        where: { hospitalId: sampleHospital.id },
      });
      if (deptToUpdate) {
        const originalDesc = deptToUpdate.description;
        const updated = await AdminService.updateDepartment(sampleHospital.id, deptToUpdate.id, {
          description: `${originalDesc || ''} (Verified)`.trim(),
        });
        assert(updated.description?.includes('(Verified)') === true, 'Admin can successfully update a department');
        // Restore
        await AdminService.updateDepartment(sampleHospital.id, deptToUpdate.id, {
          description: originalDesc || undefined,
        });
      }
    }

    // ----------------------------------------------------
    // 3. Case-Insensitive Search
    // ----------------------------------------------------
    console.log('\n--- 3. Case-Insensitive Search ---');
    // A. Department Search via Doctor Service
    const cardioUpper = await DoctorService.listDoctors({ specialization: 'CARDIOLOGY' });
    const cardioLower = await DoctorService.listDoctors({ specialization: 'cardiology' });
    const cardioMixed = await DoctorService.listDoctors({ specialization: 'Cardiology' });
    assert(
      cardioUpper.length === cardioLower.length && cardioLower.length === cardioMixed.length,
      `Doctor specialization search is case-insensitive (CARDIOLOGY: ${cardioUpper.length}, cardiology: ${cardioLower.length}, Cardiology: ${cardioMixed.length})`
    );

    // B. Doctor Name Search
    const anyDoc = await prisma.doctor.findFirst({
      where: {
        isActive: true,
        status: 'ACTIVE',
        hospital: { status: 'ACTIVE' },
      },
      include: { hospital: true },
    });
    if (anyDoc) {
      const docName = anyDoc.name;
      const firstName = docName.replace(/^Dr\.\s*/i, '').trim().split(' ')[0];
      const resUpper = await DoctorService.listDoctors({ search: firstName.toUpperCase() });
      const resLower = await DoctorService.listDoctors({ search: firstName.toLowerCase() });
      const resMixed = await DoctorService.listDoctors({ search: firstName });
      assert(
        resUpper.length === resLower.length && resLower.length === resMixed.length && resUpper.length > 0,
        `Doctor name search "${firstName}" is case-insensitive (UPPER: ${resUpper.length}, lower: ${resLower.length}, Mixed: ${resMixed.length})`
      );
    } else {
      console.log('No active doctor found with active hospital to test doctor name search.');
    }

    // C. Hospital Name Search
    const hospUpper = await HospitalService.getAllHospitals({ search: 'APOLLO' });
    const hospLower = await HospitalService.getAllHospitals({ search: 'apollo' });
    const hospMixed = await HospitalService.getAllHospitals({ search: 'Apollo' });
    assert(
      hospUpper.length === hospLower.length && hospLower.length === hospMixed.length,
      `Hospital search "APOLLO/apollo/Apollo" is case-insensitive (${hospUpper.length} results for each)`
    );

    // D. Lab Test Search
    const labTestUpper = await LabService.getPublicLabTests(undefined, undefined, 'BLOOD');
    const labTestLower = await LabService.getPublicLabTests(undefined, undefined, 'blood');
    const labTestMixed = await LabService.getPublicLabTests(undefined, undefined, 'Blood');
    assert(
      labTestUpper.length === labTestLower.length && labTestLower.length === labTestMixed.length,
      `Lab test search "BLOOD/blood/Blood" is case-insensitive (${labTestUpper.length} results for each)`
    );

    // ----------------------------------------------------
    // 4. Conditional Department Icon Visibility
    // ----------------------------------------------------
    console.log('\n--- 4. Conditional Department Icon Visibility ---');
    const popularDepts = await HospitalService.getPopularDepartments();
    console.log(`Popular departments returned: ${popularDepts.length}`);

    // Verify EVERY department returned has at least one active doctor assigned
    let allHaveDoctors = true;
    for (const d of popularDepts) {
      const docCount = await prisma.doctor.count({
        where: {
          department: { slug: d.slug },
          isActive: true,
          status: 'ACTIVE',
        },
      });
      if (docCount === 0) {
        console.error(`Department ${d.name} (${d.slug}) has 0 doctors but was returned in popular departments!`);
        allHaveDoctors = false;
      }
    }
    assert(allHaveDoctors && popularDepts.length > 0, `All ${popularDepts.length} returned popular departments have at least 1 active doctor.`);

    // Check that genuinely empty department slugs (with zero active doctors across all hospitals) are excluded
    const activeDocDeptSlugs = new Set(
      (
        await prisma.doctor.findMany({
          where: { isActive: true, status: 'ACTIVE' },
          select: { department: { select: { slug: true } } },
        })
      )
        .map((d) => d.department?.slug)
        .filter(Boolean) as string[]
    );

    const emptyDept = await prisma.department.findFirst({
      where: {
        slug: { notIn: Array.from(activeDocDeptSlugs) },
      },
    });

    if (emptyDept) {
      const isIncluded = popularDepts.some(p => p.slug === emptyDept.slug);
      assert(!isIncluded, `Empty department "${emptyDept.name}" (${emptyDept.slug}) is excluded from patient view`);
    } else {
      assert(true, 'No completely empty department slugs exist across all hospitals');
    }

    // ----------------------------------------------------
    // 5. Priority Management (Super Admin)
    // ----------------------------------------------------
    console.log('\n--- 5. Priority Management (Super Admin) ---');
    // Test getPriorities
    const deptPriorities = await SuperAdminService.getPriorities('departments');
    assert(deptPriorities.length > 0, `Super Admin getPriorities('departments') returned ${deptPriorities.length} items`);
    assert(deptPriorities[0].priority <= deptPriorities[deptPriorities.length - 1].priority, 'Department priorities ordered ascending');

    const hospPriorities = await SuperAdminService.getPriorities('hospitals');
    assert(hospPriorities.length > 0, `Super Admin getPriorities('hospitals') returned ${hospPriorities.length} items`);
    assert(hospPriorities[0].priority <= hospPriorities[hospPriorities.length - 1].priority, 'Hospital priorities ordered ascending');

    const labPriorities = await SuperAdminService.getPriorities('labs');
    assert(labPriorities.length > 0, `Super Admin getPriorities('labs') returned ${labPriorities.length} items`);
    assert(labPriorities[0].priority <= labPriorities[labPriorities.length - 1].priority, 'Lab priorities ordered ascending');

    // Test updating hospital priority between active hospitals
    const activeHospPriorities = hospPriorities.filter((h: any) => h.status === 'ACTIVE');
    const firstHosp = activeHospPriorities[0];
    const secondHosp = activeHospPriorities[1];
    if (firstHosp && secondHosp) {
      console.log(`Swapping priority between '${firstHosp.name}' (#${firstHosp.priority}) and '${secondHosp.name}' (#${secondHosp.priority})`);
      const updateResult = await SuperAdminService.updatePriorities('hospitals', [
        { id: firstHosp.id, priority: 2 },
        { id: secondHosp.id, priority: 1 },
      ]);
      assert(updateResult.updatedCount === 2, 'SuperAdminService.updatePriorities executed successfully');

      const recheckedHosp = await HospitalService.getAllHospitals();
      assert(recheckedHosp[0].id === secondHosp.id, `'${secondHosp.name}' now appears first in patient hospital listing after priority update`);

      // Restore original priorities
      await SuperAdminService.updatePriorities('hospitals', [
        { id: firstHosp.id, priority: firstHosp.priority },
        { id: secondHosp.id, priority: secondHosp.priority },
      ]);
      console.log('Restored original hospital priorities.');
    }

    console.log(`\n=== VERIFICATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Verification error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runVerification();
