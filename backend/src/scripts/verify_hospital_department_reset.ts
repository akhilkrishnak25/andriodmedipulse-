import 'dotenv/config';
import prisma from '../config/prisma';
import { AdminService } from '../services/admin.service';
import { HospitalService } from '../services/hospital.service';

async function verifyHospitalDepartmentReset() {
  console.log('================================================================');
  console.log('   MEDPULSE: HOSPITAL DEPARTMENT RESET END-TO-END VERIFICATION');
  console.log('================================================================\n');

  let passedAll = true;

  try {
    // 1. Check Database Counts & Initial Zero State
    console.log('--- 1. VERIFYING ZERO ASSIGNED DEPARTMENTS ACROSS ALL HOSPITALS ---');
    const totalHospitalDepts = await prisma.department.count();
    const totalMasterDepts = await prisma.departmentMaster.count();
    const totalHospitals = await prisma.hospital.count();
    const totalDoctors = await prisma.doctor.count();
    const totalPatients = await prisma.patient.count();
    const totalAppointments = await prisma.appointment.count();

    console.log(`Total Hospital Assigned Departments: ${totalHospitalDepts}`);
    console.log(`Total Global Department Master List: ${totalMasterDepts}`);
    console.log(`Total Preserved Hospitals:           ${totalHospitals}`);
    console.log(`Total Preserved Doctors:             ${totalDoctors}`);
    console.log(`Total Preserved Patients:            ${totalPatients}`);
    console.log(`Total Preserved Appointments:        ${totalAppointments}`);

    if (totalHospitalDepts !== 0) {
      console.error(`❌ FAIL: Expected 0 hospital departments, but found ${totalHospitalDepts}`);
      passedAll = false;
    } else {
      console.log('✅ PASS: All hospitals start with zero assigned departments.');
    }

    if (totalMasterDepts !== 23) {
      console.error(`❌ FAIL: Expected 23 global master departments, but found ${totalMasterDepts}`);
      passedAll = false;
    } else {
      console.log('✅ PASS: Global department master list is intact with 23 standard clinical disciplines.');
    }

    if (totalHospitals < 1 || totalDoctors < 1 || totalAppointments < 1) {
      console.error('❌ FAIL: Core hospital/doctor/appointment records were lost!');
      passedAll = false;
    } else {
      console.log('✅ PASS: All hospital details, doctor profiles, and appointment records are preserved.');
    }

    // 2. Verify Appointment History & Preserved Department Names
    console.log('\n--- 2. VERIFYING APPOINTMENT CLINICAL HISTORY PRESERVATION ---');
    const appointmentsWithDeptName = await prisma.appointment.count({
      where: {
        departmentName: { not: null },
      },
    });
    console.log(`Appointments with preserved departmentName: ${appointmentsWithDeptName}/${totalAppointments}`);
    if (appointmentsWithDeptName === totalAppointments) {
      console.log('✅ PASS: 100% of existing appointments retain their clinical department name for receipts & history.');
    } else {
      console.warn(`⚠️ NOTE: ${totalAppointments - appointmentsWithDeptName} appointments have null departmentName.`);
    }

    // 3. Verify Patient-Facing Visibility When Hospitals Have Zero Departments
    console.log('\n--- 3. VERIFYING PATIENT-FACING POPULAR DEPARTMENTS WITH ZERO DEPARTMENTS ---');
    const patientFacingDepts = await HospitalService.getPopularDepartments();
    console.log(`Patient-facing active departments returned: ${patientFacingDepts.length}`);
    if (patientFacingDepts.length === 0) {
      console.log('✅ PASS: Patient-facing listings show 0 departments because no active doctors are assigned yet.');
    } else {
      console.error(`❌ FAIL: Expected 0 patient-facing departments, but found ${patientFacingDepts.length}`);
      passedAll = false;
    }

    // 4. Test Hospital Admin: Master List Retrieval & Adding a Department
    console.log('\n--- 4. TESTING HOSPITAL ADMIN WORKFLOW: ADDING A DEPARTMENT ---');
    const testHospital = await prisma.hospital.findFirst({
      where: { status: 'ACTIVE' },
      include: { doctors: true },
    });

    if (!testHospital) {
      throw new Error('No active hospital found for testing.');
    }

    console.log(`Using active hospital: "${testHospital.name}" (${testHospital.id})`);

    // Verify hospital departments is empty
    const initialDepts = await AdminService.getDepartments(testHospital.id);
    console.log(`Hospital's current departments: ${initialDepts.length}`);

    // Verify master departments API
    const masterDepts = await AdminService.getMasterDepartments();
    console.log(`Master departments available to Hospital Admin: ${masterDepts.length}`);
    if (masterDepts.length === 23) {
      console.log('✅ PASS: Hospital Admin can browse the complete global master list (23 disciplines).');
    }

    // Hospital Admin adds Cardiology from master list
    const cardiologyMaster = masterDepts.find((m) => m.slug === 'cardiology' || m.name.toLowerCase().includes('cardio'));
    if (!cardiologyMaster) {
      throw new Error('Cardiology master department not found.');
    }

    console.log(`Hospital Admin adding department "${cardiologyMaster.name}"...`);
    const createdDept = await AdminService.addDepartment(testHospital.id, {
      name: cardiologyMaster.name,
      code: cardiologyMaster.code || 'CARD',
      description: cardiologyMaster.description || 'Specialized Cardiology care',
    });

    console.log(`Created department ID: ${createdDept.id}, Name: ${createdDept.name}, Code: ${createdDept.code}`);

    // Verify patient-facing list STILL shows 0 departments because no doctor is assigned yet
    const patientDeptsAfterAdd = await HospitalService.getPopularDepartments();
    console.log(`Patient-facing departments after adding department (without doctor): ${patientDeptsAfterAdd.length}`);
    if (patientDeptsAfterAdd.length === 0) {
      console.log('✅ PASS: Department remains hidden on patient dashboard until active doctors are assigned.');
    } else {
      console.error('❌ FAIL: Empty department should not appear on patient dashboard!');
      passedAll = false;
    }

    // 5. Test Assigning an Active Doctor to the Newly Added Department
    console.log('\n--- 5. TESTING DOCTOR ASSIGNMENT & DYNAMIC PATIENT VISIBILITY ---');
    const testDoctor = testHospital.doctors[0];
    if (!testDoctor) {
      throw new Error('No doctor found in test hospital to assign.');
    }

    console.log(`Assigning Doctor "${testDoctor.name}" (${testDoctor.id}) to "${createdDept.name}"...`);
    await AdminService.updateDoctor(testHospital.id, testDoctor.id, {
      departmentId: createdDept.id,
      isActive: true,
    });

    // Check doctor record
    const updatedDoctor = await prisma.doctor.findUnique({
      where: { id: testDoctor.id },
      include: { department: true },
    });
    console.log(`Doctor updated department: ${updatedDoctor?.department?.name}`);

    // Check patient-facing popular departments NOW
    const patientDeptsAfterDoctorAssign = await HospitalService.getPopularDepartments();
    console.log(`Patient-facing departments after assigning active doctor: ${patientDeptsAfterDoctorAssign.length}`);
    const foundCardiology = patientDeptsAfterDoctorAssign.find((d) => d.slug === createdDept.slug || d.name === createdDept.name);

    if (foundCardiology) {
      console.log(`✅ PASS: Department "${foundCardiology.name}" is now visible to patients with doctorCount: ${foundCardiology.doctorCount}!`);
    } else {
      console.error('❌ FAIL: Department with active doctor was not found in patient-facing listings!');
      passedAll = false;
    }

    // 6. Test Doctor Deactivation or Reassignment (Dynamic Hiding)
    console.log('\n--- 6. TESTING DYNAMIC HIDING ON DOCTOR REASSIGNMENT ---');
    console.log(`De-assigning doctor from "${createdDept.name}"...`);
    await prisma.doctor.update({
      where: { id: testDoctor.id },
      data: { departmentId: null },
    });

    const patientDeptsAfterUnassign = await HospitalService.getPopularDepartments();
    console.log(`Patient-facing departments after unassigning doctor: ${patientDeptsAfterUnassign.length}`);
    const foundCardiologyAfterUnassign = patientDeptsAfterUnassign.find((d) => d.slug === createdDept.slug || d.name === createdDept.name);

    if (!foundCardiologyAfterUnassign) {
      console.log('✅ PASS: Department automatically disappeared from patient listings when doctor was unassigned.');
    } else {
      console.error('❌ FAIL: Department still visible even with 0 active doctors!');
      passedAll = false;
    }

    // 7. Cleanup Test Department to leave all hospitals with zero departments
    console.log('\n--- 7. CLEANING UP TEST DEPARTMENT ---');
    await AdminService.deleteDepartment(testHospital.id, createdDept.id);
    const finalHospitalDepts = await prisma.department.count();
    console.log(`Final Hospital Assigned Departments in Database: ${finalHospitalDepts}`);

    if (finalHospitalDepts === 0) {
      console.log('✅ PASS: Database returned to clean zero assigned departments state for all hospitals.');
    } else {
      console.error(`❌ FAIL: Expected 0 departments after cleanup, got ${finalHospitalDepts}`);
      passedAll = false;
    }

    console.log('\n================================================================');
    if (passedAll) {
      console.log('🎉 ALL 7 END-TO-END VERIFICATION CHECKS PASSED SUCCESSFULLY!');
    } else {
      console.log('❌ SOME VERIFICATION CHECKS FAILED. PLEASE REVIEW LOGS ABOVE.');
    }
    console.log('================================================================\n');
  } catch (err) {
    console.error('Unexpected error during verification:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifyHospitalDepartmentReset();
