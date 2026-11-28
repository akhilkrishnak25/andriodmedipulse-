import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authenticate, hospitalAdminGuard } from '../middleware/auth';

const router = Router();

router.use(authenticate, hospitalAdminGuard);

// Hospital Metrics & Appointments
router.get('/metrics', AdminController.getMetrics);
router.get('/appointments', AdminController.getAppointments);
router.get('/appointments/export/excel', AdminController.exportAppointmentsExcel);
router.patch('/appointments/:id/status', AdminController.updateAppointmentStatus);

// Doctor Management & Onboarding
router.get('/doctors', AdminController.getDoctors);
router.post('/doctors', AdminController.addDoctor);
router.post('/doctors/bulk-import', AdminController.bulkImportDoctors);
router.patch('/doctors/:doctorId', AdminController.updateDoctor);
router.patch('/doctors/:doctorId/approve', AdminController.approveDoctor);
router.patch('/doctors/:doctorId/reject', AdminController.rejectDoctor);
router.patch('/doctors/:doctorId/status', AdminController.toggleDoctorStatus);
router.delete('/doctors/:doctorId', AdminController.deleteDoctor);

// Doctor Schedules & Leaves
router.get('/doctors/:doctorId/schedules', AdminController.getDoctorSchedules);
router.put('/doctors/:doctorId/schedules', AdminController.updateDoctorSchedules);
router.get('/doctors/:doctorId/leaves', AdminController.getDoctorLeaves);
router.post('/doctors/:doctorId/leaves', AdminController.addDoctorLeave);
router.delete('/doctors/:doctorId/leaves/:leaveId', AdminController.deleteDoctorLeave);

// Department Management
router.get('/departments', AdminController.getDepartments);
router.get('/departments/master', AdminController.getMasterDepartments);
router.post('/departments', AdminController.addDepartment);
router.patch('/departments/:departmentId', AdminController.updateDepartment);
router.delete('/departments/:departmentId', AdminController.deleteDepartment);

// Hospital Profile Management
router.get('/profile', AdminController.getHospitalProfile);
router.patch('/profile', AdminController.updateHospitalProfile);

// Hospital Administrator Personal Profile & Security Management
router.get('/admin-profile', AdminController.getAdminProfile);
router.patch('/admin-profile', AdminController.updateAdminProfile);
router.post('/admin-profile/change-email/request-otp', AdminController.requestEmailChangeOtp);
router.post('/admin-profile/change-email/verify-otp', AdminController.verifyEmailChangeOtp);
router.post('/admin-profile/change-password', AdminController.changeAdminPassword);

// Hospital PDF Branding Settings
router.get('/branding', AdminController.getHospitalBranding);
router.put('/branding', AdminController.updateHospitalBranding);

// Offline OP Bookings
router.post('/appointments/offline', AdminController.createOfflineAppointment);

// Doctor Associations & Approvals
router.get('/doctors/pending', AdminController.getPendingDoctors);

// Hospital Patient Records Management
router.get('/patients', AdminController.getPatients);
router.get('/patients/export/excel', AdminController.exportPatientsExcel);
router.get('/patients/:patientId', AdminController.getPatientDetails);

// Support Staff Management
router.get('/support-staff', AdminController.getSupportStaff);
router.patch('/support-staff/:id/approve', AdminController.approveSupportStaff);
router.patch('/support-staff/:id/reject', AdminController.rejectSupportStaff);

// Hospital Sub-Admin Management
router.get('/sub-admins', AdminController.getSubAdmins);
router.post('/sub-admins', AdminController.createSubAdmin);
router.patch('/sub-admins/:id/permissions', AdminController.updateSubAdminPermissions);
router.delete('/sub-admins/:id', AdminController.deleteSubAdmin);

// System Notifications
router.get('/notifications', AdminController.getNotifications);
router.patch('/notifications/:id/read', AdminController.markNotificationRead);

// Hospital Diagnostic Laboratories & Visibility
router.get('/labs', AdminController.getLabs);
router.patch('/labs/:labId/approve', AdminController.approveLab);
router.patch('/labs/:labId/reject', AdminController.rejectLab);
router.patch('/labs/:labId/visibility', AdminController.updateLabVisibility);
router.patch('/labs/:labId', AdminController.updateLab);
router.delete('/labs/:labId', AdminController.deleteLab);
router.get('/lab-requests', AdminController.getHospitalLabRequests);

// Hospital Pharmacies Management
router.get('/pharmacies', AdminController.getPharmacies);
router.patch('/pharmacies/:id/approve', AdminController.approvePharmacy);
router.patch('/pharmacies/:id/reject', AdminController.rejectPharmacy);
router.patch('/pharmacies/:id/status', AdminController.togglePharmacyStatus);

// Full Hospital Data Excel Export
router.get('/export/excel', AdminController.exportAllDataToExcel);

export default router;
