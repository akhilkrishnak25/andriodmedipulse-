import { prisma } from '../config/prisma';
import { HospitalService } from '../services/hospital.service';
import { DoctorService } from '../services/doctor.service';
import { LabService } from '../services/lab.service';
import { DoctorDashboardService } from '../services/doctorDashboard.service';
import { SuperAdminService } from '../services/superAdmin.service';
import { AppointmentService } from '../services/appointment.service';

async function runVerification() {
  console.log('====================================================');
  console.log('VERIFYING CASE-INSENSITIVE SEARCH ACROSS MEDPULSE');
  console.log('====================================================\n');

  let allPassed = true;

  // 1. HOSPITAL SEARCH (HospitalService.getAllHospitals)
  console.log('--- 1. HOSPITAL SEARCH ---');
  const hospitalTests = [
    ['Sunrise', 'sunrise', 'SUNRISE'],
    ['Maruthi', 'maruthi', 'MARUTHI'],
    ['Apollo', 'apollo', 'APOLLO'],
  ];

  for (const group of hospitalTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await HospitalService.getAllHospitals({ search: q });
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} hospital(s) [${results.map((h: any) => h.name).join(', ')}]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Hospital search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Hospital search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 2. DOCTOR SEARCH (DoctorService.listDoctors)
  console.log('--- 2. DOCTOR SEARCH ---');
  const doctorTests = [
    ['Rajesh', 'rajesh', 'RAJESH'],
    ['Pradeep', 'pradeep', 'PRADEEP'],
    ['Hanumantha', 'hanumantha', 'HANUMANTHA'],
  ];

  for (const group of doctorTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await DoctorService.listDoctors({ search: q });
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} doctor(s) [${results.map((d: any) => d.name).join(', ')}]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Doctor search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Doctor search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 3. DEPARTMENT SEARCH (SuperAdminService.getAllDepartments)
  console.log('--- 3. DEPARTMENT SEARCH ---');
  const deptTests = [
    ['Cardiology', 'cardiology', 'CARDIOLOGY'],
    ['Orthopedics', 'orthopedics', 'ORTHOPEDICS'],
    ['General Medicine', 'general medicine', 'GENERAL MEDICINE'],
  ];

  for (const group of deptTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await SuperAdminService.getAllDepartments({ search: q });
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} department(s) [${results.map((d: any) => d.name).join(', ')}]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Department search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Department search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 4. DOCTOR SEARCH BY SPECIALTY / DEPARTMENT (DoctorService.listDoctors)
  console.log('--- 4. DOCTOR SEARCH BY SPECIALTY / DEPARTMENT ---');
  const specialtyTests = [
    ['Orthopedics', 'orthopedics', 'ORTHOPEDICS'],
    ['General Medicine', 'general medicine', 'GENERAL MEDICINE'],
    ['Gynaecology', 'gynaecology', 'GYNAECOLOGY'],
  ];

  for (const group of specialtyTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await DoctorService.listDoctors({ search: q });
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} doctor(s) [${results.map((d: any) => `${d.name} (${d.specialization})`).join(', ')}]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Doctor specialty search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Doctor specialty search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 5. LAB SEARCH (LabService.getActiveLabs)
  console.log('--- 5. LAB SEARCH ---');
  const labTests = [
    ['Apollo', 'apollo', 'APOLLO'],
    ['Maruthi', 'maruthi', 'MARUTHI'],
    ['Test', 'test', 'TEST'],
  ];

  for (const group of labTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await LabService.getActiveLabs(undefined, false, undefined, q);
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} lab(s) [${results.map((l: any) => l.name).join(', ')}]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Lab search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Lab search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 6. MEDICINE SEARCH (DoctorDashboardService.searchMedicines)
  console.log('--- 6. MEDICINE SEARCH ---');
  const medTests = [
    ['Paracetamol', 'paracetamol', 'PARACETAMOL'],
    ['Amoxicillin', 'amoxicillin', 'AMOXICILLIN'],
  ];

  for (const group of medTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await DoctorDashboardService.searchMedicines(q);
      counts.push(results.length);
      console.log(`Query "${q}": found ${results.length} medicine(s) [${results.slice(0, 3).map((m: any) => m.name).join(', ')}...]`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Medicine search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Medicine search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  // 7. APPOINTMENT NUMBER & DIGITAL OP LOOKUP (AppointmentService.getAppointmentById)
  console.log('--- 7. APPOINTMENT NUMBER & DIGITAL OP LOOKUP ---');
  const aptNumTests = ['APT-20261109-5658', 'apt-20261109-5658', 'Apt-20261109-5658'];
  const aptFound: boolean[] = [];

  for (const q of aptNumTests) {
    try {
      const apt = await AppointmentService.getAppointmentById(q);
      aptFound.push(Boolean(apt));
      console.log(`Lookup "${q}": Found Appointment #${apt?.appointmentNumber}`);
    } catch {
      aptFound.push(false);
      console.log(`Lookup "${q}": Not found`);
    }
  }

  if (aptFound.every(Boolean)) {
    console.log('✓ PASS: Appointment lookup returned appointment regardless of casing.\n');
  } else {
    console.log('✗ FAIL: Appointment lookup failed for some casing.\n');
    allPassed = false;
  }

  const opNumTests = ['OP-2026-1109-606003', 'op-2026-1109-606003', 'Op-2026-1109-606003'];
  const opFound: boolean[] = [];

  for (const q of opNumTests) {
    try {
      const apt = await AppointmentService.getAppointmentById(q);
      opFound.push(Boolean(apt));
      console.log(`Lookup "${q}": Found OP #${apt?.digitalOp?.opNumber}`);
    } catch {
      opFound.push(false);
      console.log(`Lookup "${q}": Not found`);
    }
  }

  if (opFound.every(Boolean)) {
    console.log('✓ PASS: Digital OP lookup returned appointment regardless of casing.\n');
  } else {
    console.log('✗ FAIL: Digital OP lookup failed for some casing.\n');
    allPassed = false;
  }

  // 8. SUPER ADMIN SEARCH ACROSS ALL NETWORK
  console.log('--- 8. SUPER ADMIN SEARCH ACROSS ALL NETWORK ---');
  const superAdminHospTests = [
    ['Apollo Hospitals', 'apollo hospitals', 'APOLLO HOSPITALS'],
    ['Fortis', 'fortis', 'FORTIS'],
    ['Max', 'max', 'MAX'],
  ];

  for (const group of superAdminHospTests) {
    const counts: number[] = [];
    for (const q of group) {
      const results = await SuperAdminService.getAllHospitals(q);
      counts.push(results.length);
      console.log(`SuperAdmin Hospital "${q}": found ${results.length} hospital(s)`);
    }
    const match = counts.every((c) => c === counts[0]);
    if (match && counts[0] > 0) {
      console.log(`✓ PASS: Super Admin hospital search for "${group[0]}" returned identical results (${counts[0]}).\n`);
    } else {
      console.log(`✗ FAIL: Super Admin hospital search counts differed or found zero for "${group[0]}".\n`);
      allPassed = false;
    }
  }

  console.log('====================================================');
  if (allPassed) {
    console.log('ALL CASE-INSENSITIVE SEARCH TESTS PASSED SUCCESSFULLY! ✓');
  } else {
    console.log('SOME SEARCH TESTS FAILED. PLEASE REVIEW OUTPUT ABOVE.');
  }
  console.log('====================================================');
}

runVerification()
  .catch((e) => {
    console.error('Verification failed with error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
