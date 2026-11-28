import fs from 'fs';
import path from 'path';
import prisma from '../config/prisma';
import { ALL_HOSPITAL_DEPARTMENTS } from '../constants/departments';

async function resetHospitalDepartments() {
  console.log('=== STARTING DATABASE UPDATE: RESET ALL HOSPITAL DEPARTMENTS ===\n');

  try {
    // -----------------------------------------------------------------------
    // STEP 1: BACK UP ALL EXISTING DEPARTMENT MAPPINGS & ASSOCIATIONS
    // -----------------------------------------------------------------------
    console.log('--- Step 1: Backing up existing department mappings ---');

    const backupDir = path.join(process.cwd(), 'prisma', 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const allDepts = await prisma.department.findMany({
      include: {
        hospital: {
          select: { id: true, name: true, code: true, city: true },
        },
      },
    });

    const doctorsWithDepts = await prisma.doctor.findMany({
      where: { departmentId: { not: null } },
      select: {
        id: true,
        name: true,
        hospitalId: true,
        departmentId: true,
        department: { select: { id: true, name: true, slug: true, code: true } },
      },
    });

    const appointmentsWithDepts = await prisma.appointment.findMany({
      where: { departmentId: { not: null } },
      select: {
        id: true,
        appointmentNumber: true,
        hospitalId: true,
        doctorId: true,
        departmentId: true,
        department: { select: { id: true, name: true, slug: true, code: true } },
      },
    });

    const staffWithDepts = await prisma.supportStaff.findMany({
      where: { departmentId: { not: null } },
      select: {
        id: true,
        hospitalId: true,
        departmentId: true,
        department: { select: { id: true, name: true, slug: true, code: true } },
      },
    });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupData = {
      timestamp: new Date().toISOString(),
      counts: {
        departments: allDepts.length,
        doctorMappings: doctorsWithDepts.length,
        appointmentMappings: appointmentsWithDepts.length,
        staffMappings: staffWithDepts.length,
      },
      departments: allDepts,
      doctorMappings: doctorsWithDepts,
      appointmentMappings: appointmentsWithDepts,
      staffMappings: staffWithDepts,
    };

    const backupFilePath = path.join(backupDir, `department_mappings_backup_${timestamp}.json`);
    const latestBackupPath = path.join(backupDir, 'department_mappings_backup_latest.json');

    fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf-8');
    fs.writeFileSync(latestBackupPath, JSON.stringify(backupData, null, 2), 'utf-8');

    console.log(`[SUCCESS] Backup written to: ${backupFilePath}`);
    console.log(`Backed up: ${allDepts.length} departments, ${doctorsWithDepts.length} doctor mappings, ${appointmentsWithDepts.length} appointment mappings.`);

    // -----------------------------------------------------------------------
    // STEP 2: POPULATE GLOBAL DEPARTMENT MASTER LIST (DepartmentMaster)
    // -----------------------------------------------------------------------
    console.log('\n--- Step 2: Ensuring Global Department Master List in DepartmentMaster ---');

    // Extract any existing department images to preserve custom images
    const existingImages = new Map<string, string>();
    for (const d of allDepts) {
      if (d.imageUrl && !existingImages.has(d.slug)) {
        existingImages.set(d.slug, d.imageUrl);
      }
    }

    let masterCreated = 0;
    let masterUpdated = 0;

    for (const std of ALL_HOSPITAL_DEPARTMENTS) {
      const img = existingImages.get(std.slug) || null;
      const res = await prisma.departmentMaster.upsert({
        where: { slug: std.slug },
        update: {
          name: std.name,
          code: std.code,
          description: std.description,
          icon: std.icon,
          priority: std.priority,
          ...(img ? { imageUrl: img } : {}),
        },
        create: {
          name: std.name,
          slug: std.slug,
          code: std.code,
          description: std.description,
          icon: std.icon,
          priority: std.priority,
          imageUrl: img,
        },
      });
      masterCreated++;
    }

    const masterCount = await prisma.departmentMaster.count();
    console.log(`[SUCCESS] Global Department Master list ready with ${masterCount} standard clinical disciplines.`);

    // -----------------------------------------------------------------------
    // STEP 3: PRESERVE APPOINTMENT HISTORY (Set departmentName on Appointments)
    // -----------------------------------------------------------------------
    console.log('\n--- Step 3: Preserving appointment history with department names ---');

    let preservedAppointments = 0;
    for (const apt of appointmentsWithDepts) {
      if (apt.department?.name) {
        await prisma.appointment.update({
          where: { id: apt.id },
          data: { departmentName: apt.department.name },
        });
        preservedAppointments++;
      }
    }
    console.log(`[SUCCESS] Stored departmentName on ${preservedAppointments} appointment records.`);

    // -----------------------------------------------------------------------
    // STEP 4: CLEAR DEPARTMENT FOREIGN KEYS (Doctors, Appointments, Staff)
    // -----------------------------------------------------------------------
    console.log('\n--- Step 4: Clearing department associations from Doctors, Appointments, and Staff ---');

    const updatedDoctors = await prisma.doctor.updateMany({
      where: { departmentId: { not: null } },
      data: { departmentId: null },
    });
    console.log(`Cleared departmentId from ${updatedDoctors.count} doctor records.`);

    const updatedAppointments = await prisma.appointment.updateMany({
      where: { departmentId: { not: null } },
      data: { departmentId: null },
    });
    console.log(`Cleared departmentId from ${updatedAppointments.count} appointment records.`);

    const updatedStaff = await prisma.supportStaff.updateMany({
      where: { departmentId: { not: null } },
      data: { departmentId: null },
    });
    console.log(`Cleared departmentId from ${updatedStaff.count} support staff records.`);

    // -----------------------------------------------------------------------
    // STEP 5: REMOVE ALL EXISTING HOSPITAL DEPARTMENT ASSIGNMENTS
    // -----------------------------------------------------------------------
    console.log('\n--- Step 5: Removing all hospital department rows from Department table ---');

    const deleteResult = await prisma.department.deleteMany({});
    console.log(`[SUCCESS] Deleted ${deleteResult.count} hospital department rows.`);

    // -----------------------------------------------------------------------
    // STEP 6: VERIFICATION & AUDIT
    // -----------------------------------------------------------------------
    console.log('\n--- Step 6: Verifying final database state ---');

    const finalDeptsCount = await prisma.department.count();
    const finalHospitalsCount = await prisma.hospital.count();
    const finalDoctorsCount = await prisma.doctor.count();
    const finalAppointmentsCount = await prisma.appointment.count();
    const finalPatientsCount = await prisma.patient.count();
    const finalLabsCount = await prisma.lab.count();
    const finalMasterCount = await prisma.departmentMaster.count();

    console.log(`Final Department rows in hospitals: ${finalDeptsCount} (Expected: 0)`);
    console.log(`Final Global Department Master rows: ${finalMasterCount} (Expected: 23)`);
    console.log(`Total Hospitals preserved: ${finalHospitalsCount}`);
    console.log(`Total Doctors preserved: ${finalDoctorsCount}`);
    console.log(`Total Appointments preserved: ${finalAppointmentsCount}`);
    console.log(`Total Patients preserved: ${finalPatientsCount}`);
    console.log(`Total Labs preserved: ${finalLabsCount}`);

    if (finalDeptsCount !== 0) {
      throw new Error(`Expected 0 department rows in hospitals, but found ${finalDeptsCount}`);
    }

    if (finalMasterCount < 23) {
      throw new Error(`Expected at least 23 global master departments, but found ${finalMasterCount}`);
    }

    console.log('\n=== DATABASE UPDATE COMPLETED SUCCESSFULLY WITH ZERO BROKEN RELATIONS ===');
  } catch (err) {
    console.error('Database update failed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

resetHospitalDepartments();
