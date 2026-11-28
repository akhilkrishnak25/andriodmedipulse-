import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import prisma from '../config/prisma';
import { HospitalService } from '../services/hospital.service';

interface BackupDepartment {
  id: string;
  hospitalId: string;
  name: string;
  slug: string;
  code: string;
  description: string | null;
  icon: string | null;
  imageUrl: string | null;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

interface BackupDoctorMapping {
  id: string;
  name: string;
  hospitalId: string;
  departmentId: string;
  department: {
    id: string;
    name: string;
    slug: string;
    code: string;
  };
}

interface BackupAppointmentMapping {
  id: string;
  appointmentNumber: string;
  hospitalId: string;
  doctorId: string;
  departmentId: string;
  department: {
    id: string;
    name: string;
    slug: string;
    code: string;
  } | null;
}

async function restoreDoctors() {
  console.log('================================================================');
  console.log('       MEDPULSE: RESTORING DOCTORS AND DEPARTMENT MAPPINGS');
  console.log('================================================================\n');

  try {
    const cwdBackupPath = path.resolve(process.cwd(), 'prisma', 'backups', 'department_mappings_backup_latest.json');
    const rootBackupPath = path.resolve(process.cwd(), '..', 'prisma', 'backups', 'department_mappings_backup_latest.json');
    const backupPath = fs.existsSync(cwdBackupPath) ? cwdBackupPath : rootBackupPath;
    if (!fs.existsSync(backupPath)) {
      throw new Error(`Backup file not found at ${backupPath}`);
    }

    const backupRaw = fs.readFileSync(backupPath, 'utf8');
    const backupData = JSON.parse(backupRaw);

    const departments: BackupDepartment[] = backupData.departments || [];
    const doctorMappings: BackupDoctorMapping[] = backupData.doctorMappings || [];
    const appointmentMappings: BackupAppointmentMapping[] = backupData.appointmentMappings || [];

    console.log(`Loaded backup from: ${backupPath}`);
    console.log(`Total backed-up departments:    ${departments.length}`);
    console.log(`Total backed-up doctor mappings: ${doctorMappings.length}`);
    console.log(`Total backed-up appointment mappings: ${appointmentMappings.length}\n`);

    // 1. Identify all departments needed for doctors and appointments
    const allDeptsMap = new Map<string, BackupDepartment>(departments.map((d) => [d.id, d]));
    const requiredDeptIds = new Set<string>();

    for (const doc of doctorMappings) {
      if (doc.departmentId) requiredDeptIds.add(doc.departmentId);
    }
    for (const apt of appointmentMappings) {
      if (apt.departmentId) requiredDeptIds.add(apt.departmentId);
    }

    console.log(`Identified ${requiredDeptIds.size} unique clinical departments associated with doctors and appointments.`);

    // 2. Restore Department records into database
    console.log('\n--- Step 1: Restoring Department records ---');
    let restoredDeptsCount = 0;
    for (const deptId of requiredDeptIds) {
      const deptData = allDeptsMap.get(deptId);
      if (!deptData) {
        console.warn(`⚠️ Warning: Department ${deptId} not found in backup departments list.`);
        continue;
      }

      await prisma.department.upsert({
        where: { id: deptData.id },
        update: {
          name: deptData.name,
          slug: deptData.slug,
          code: deptData.code,
          description: deptData.description,
          icon: deptData.icon,
          imageUrl: deptData.imageUrl,
          priority: deptData.priority ?? 100,
        },
        create: {
          id: deptData.id,
          hospitalId: deptData.hospitalId,
          name: deptData.name,
          slug: deptData.slug,
          code: deptData.code,
          description: deptData.description,
          icon: deptData.icon,
          imageUrl: deptData.imageUrl,
          priority: deptData.priority ?? 100,
          createdAt: deptData.createdAt ? new Date(deptData.createdAt) : new Date(),
          updatedAt: deptData.updatedAt ? new Date(deptData.updatedAt) : new Date(),
        },
      });
      restoredDeptsCount++;
    }
    console.log(`✅ Restored ${restoredDeptsCount} departments in relevant hospitals.`);

    // 3. Restore Doctor Department Mappings
    console.log('\n--- Step 2: Restoring Doctor Department associations ---');
    let restoredDocsCount = 0;
    for (const doc of doctorMappings) {
      if (!doc.departmentId) continue;

      const updated = await prisma.doctor.update({
        where: { id: doc.id },
        data: { departmentId: doc.departmentId },
        select: { id: true, name: true, department: { select: { name: true, code: true } } },
      });
      restoredDocsCount++;
      console.log(`  ✓ Restored doctor: ${updated.name} -> ${updated.department?.name} (${updated.department?.code})`);
    }
    console.log(`✅ Successfully restored department assignments for ${restoredDocsCount}/${doctorMappings.length} doctors.`);

    // 4. Restore Appointment Department Mappings
    console.log('\n--- Step 3: Restoring Appointment Department associations ---');
    let restoredAptsCount = 0;
    for (const apt of appointmentMappings) {
      if (!apt.departmentId) continue;

      await prisma.appointment.update({
        where: { id: apt.id },
        data: {
          departmentId: apt.departmentId,
          departmentName: apt.department?.name || undefined,
        },
      });
      restoredAptsCount++;
    }
    console.log(`✅ Successfully restored department assignments for ${restoredAptsCount}/${appointmentMappings.length} appointments.`);

    // 5. Verification Checks
    console.log('\n--- Step 4: Verification of Restored Doctors & Visibility ---');
    const totalDoctorsInDb = await prisma.doctor.count();
    const doctorsWithDept = await prisma.doctor.count({
      where: { departmentId: { not: null } },
    });
    const activeDoctorsWithDept = await prisma.doctor.count({
      where: { departmentId: { not: null }, isActive: true, status: 'ACTIVE' },
    });
    console.log(`Total Doctors in DB:               ${totalDoctorsInDb}`);
    console.log(`Doctors with Assigned Department:  ${doctorsWithDept}`);
    console.log(`Active Practicing Doctors:         ${activeDoctorsWithDept}`);

    // Check patient-facing popular departments
    const popularDepts = await HospitalService.getPopularDepartments();
    console.log(`\nPatient-Facing Popular Departments Available: ${popularDepts.length}`);
    popularDepts.forEach((d, idx) => {
      console.log(`  ${idx + 1}. ${d.name} (${d.slug}) - ${d.doctorCount} doctors, priority: ${d.priority}`);
    });

    console.log('\n================================================================');
    console.log('🎉 DOCTORS AND THEIR CLINICAL DEPARTMENTS RESTORED SUCCESSFULLY!');
    console.log('================================================================\n');
  } catch (err) {
    console.error('Error restoring doctors:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

restoreDoctors();
