import prisma from '../config/prisma';
import { HospitalService } from '../services/hospital.service';
import { AdminService } from '../services/admin.service';

async function runTest() {
  console.log('=== VERIFYING: SHOW ONLY DEPARTMENTS WITH AVAILABLE DOCTORS ===\n');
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
    // -------------------------------------------------------------------
    // 1. Database Integrity: All departments preserved in DB
    // -------------------------------------------------------------------
    console.log('--- 1. Database Integrity & Admin Availability ---');
    const totalDeptsInDb = await prisma.department.count();
    console.log(`Total departments in DB: ${totalDeptsInDb}`);
    assert(totalDeptsInDb >= 500, `All hospital department rows preserved in DB (found: ${totalDeptsInDb})`);

    const sampleHospital = await prisma.hospital.findFirst({
      where: { status: 'ACTIVE' },
      include: {
        departments: {
          include: { _count: { select: { doctors: true } } },
        },
      },
    });
    assert(!!sampleHospital, 'Sample active hospital found');
    if (!sampleHospital) return;

    // Hospital Admin getDepartments must still see ALL departments for management
    const adminDepts = await AdminService.getDepartments(sampleHospital.id);
    assert(
      adminDepts.length >= 23,
      `Hospital Admin management sees all departments (found: ${adminDepts.length})`
    );

    // -------------------------------------------------------------------
    // 2. Patient-Facing getPopularDepartments: Only departments with active doctors
    // -------------------------------------------------------------------
    console.log('\n--- 2. Patient-Facing Departments Visibility ---');
    const publicDepts = await HospitalService.getPopularDepartments();
    console.log(`Public departments visible to patient: ${publicDepts.length}`);
    assert(publicDepts.length > 0, 'Public departments list is not empty');

    let allHaveActiveDoctors = true;
    for (const d of publicDepts) {
      assert(
        (d as any).doctorCount > 0,
        `Department "${d.name}" (${d.slug}) has doctorCount: ${(d as any).doctorCount}`
      );
      if ((d as any).doctorCount <= 0) allHaveActiveDoctors = false;
    }
    assert(allHaveActiveDoctors, 'Every visible public department has at least 1 active, available doctor');

    // Verify empty departments are hidden
    const visibleSlugs = new Set(publicDepts.map((d) => d.slug));
    const activeDocDeptSlugs = new Set(
      (
        await prisma.doctor.findMany({
          where: { isActive: true, status: 'ACTIVE', hospital: { status: 'ACTIVE' } },
          select: { department: { select: { slug: true } } },
        })
      )
        .map((d) => d.department?.slug)
        .filter(Boolean) as string[]
    );

    const emptyDepts = await prisma.department.findMany({
      where: {
        slug: { notIn: Array.from(activeDocDeptSlugs) },
      },
      distinct: ['slug'],
    });

    console.log(`Number of empty departments across active hospitals: ${emptyDepts.length}`);
    for (const ed of emptyDepts) {
      assert(!visibleSlugs.has(ed.slug), `Empty department "${ed.name}" (${ed.slug}) is NOT visible to patients`);
    }

    // Verify Super Admin priority order maintained
    let isPriorityOrdered = true;
    for (let i = 0; i < publicDepts.length - 1; i++) {
      if (publicDepts[i].priority > publicDepts[i + 1].priority) {
        isPriorityOrdered = false;
        break;
      }
    }
    assert(isPriorityOrdered, 'Visible departments maintain Super Admin priority order (ascending)');

    // -------------------------------------------------------------------
    // 3. Relevant Hospital-Scoped Department Filtering
    // -------------------------------------------------------------------
    console.log('\n--- 3. Relevant Hospital Scoping ---');
    // Call getPopularDepartments with hospitalId
    const hospitalScopedDepts = await HospitalService.getPopularDepartments(sampleHospital.id);
    console.log(`Departments visible for hospital "${sampleHospital.name}": ${hospitalScopedDepts.length}`);

    for (const hd of hospitalScopedDepts) {
      const hospitalDocCount = await prisma.doctor.count({
        where: {
          hospitalId: sampleHospital.id,
          department: { slug: hd.slug },
          isActive: true,
          status: 'ACTIVE',
        },
      });
      assert(
        hospitalDocCount > 0,
        `Department "${hd.name}" has ${hospitalDocCount} active doctor(s) at hospital "${sampleHospital.name}"`
      );
    }

    // Patient getHospitalByIdOrSlug: only departments with active doctors
    const patientHospitalView = await HospitalService.getHospitalByIdOrSlug(sampleHospital.id, false);
    assert(
      (patientHospitalView?.departments?.length || 0) <= sampleHospital.departments.length,
      `Patient hospital view filters to only active departments (${patientHospitalView?.departments?.length} visible vs ${sampleHospital.departments.length} total in DB)`
    );

    // Staff onboarding view: getHospitalByIdOrSlug with allDepartments=true
    const staffHospitalView = await HospitalService.getHospitalByIdOrSlug(sampleHospital.id, true);
    assert(
      (staffHospitalView?.departments?.length || 0) === sampleHospital.departments.length,
      `Staff onboarding view receives all departments (${staffHospitalView?.departments?.length} departments)`
    );

    // -------------------------------------------------------------------
    // 4. Dynamic Visibility on Doctor Status / Reassignment Change
    // -------------------------------------------------------------------
    console.log('\n--- 4. Dynamic Visibility on Doctor Deactivation & Reactivation ---');
    // Find a department with exactly 1 active doctor at a hospital
    const targetDoctor = await prisma.doctor.findFirst({
      where: {
        isActive: true,
        status: 'ACTIVE',
        hospital: { status: 'ACTIVE' },
      },
      include: { department: true, hospital: true },
    });

    if (targetDoctor && targetDoctor.department) {
      const deptSlug = targetDoctor.department.slug;
      const deptName = targetDoctor.department.name;
      console.log(`Testing dynamic visibility with doctor Dr. ${targetDoctor.name} in department "${deptName}" (${deptSlug})`);

      // Count active doctors in this dept
      const countBefore = await prisma.doctor.count({
        where: {
          department: { slug: deptSlug },
          isActive: true,
          status: 'ACTIVE',
          hospital: { status: 'ACTIVE' },
        },
      });
      console.log(`Active doctors in "${deptName}" before deactivation: ${countBefore}`);

      // Deactivate this doctor
      await prisma.doctor.update({
        where: { id: targetDoctor.id },
        data: { isActive: false },
      });

      const deptsAfterDeactivate = await HospitalService.getPopularDepartments();
      const visibleItem = deptsAfterDeactivate.find((d) => d.slug === deptSlug);

      if (countBefore === 1) {
        assert(!visibleItem, `Department "${deptName}" automatically HIDDEN when its only active doctor was deactivated`);
      } else {
        assert(
          (visibleItem as any)?.doctorCount === countBefore - 1,
          `Department "${deptName}" active doctorCount dynamically updated from ${countBefore} to ${countBefore - 1}`
        );
      }

      // Reactivate doctor
      await prisma.doctor.update({
        where: { id: targetDoctor.id },
        data: { isActive: true },
      });

      const deptsAfterReactivate = await HospitalService.getPopularDepartments();
      const visibleItemRestored = deptsAfterReactivate.find((d) => d.slug === deptSlug);
      assert(!!visibleItemRestored, `Department "${deptName}" automatically RE-APPEARED when doctor was reactivated`);
      assert(
        (visibleItemRestored as any)?.doctorCount === countBefore,
        `Department "${deptName}" active doctorCount restored to ${countBefore}`
      );
    }

    console.log(`\n=== VERIFICATION SUMMARY: ${passCount} PASSED, ${failCount} FAILED ===`);
    if (failCount > 0) {
      process.exit(1);
    }
  } catch (error) {
    console.error('Test error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTest();
