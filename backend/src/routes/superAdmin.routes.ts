import { Router } from 'express';
import { SuperAdminController } from '../controllers/superAdmin.controller';
import { CouponController } from '../controllers/coupon.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

// Protect all Super Admin routes
router.use(authenticate, requireRole(['SUPER_ADMIN']));

// Analytics & Overview
router.get('/metrics', SuperAdminController.getMetrics);
router.get('/audit-logs', SuperAdminController.getAuditLogs);
router.get('/users', SuperAdminController.getAllUsers);

// Hospital Management & Approvals
router.get('/pending-hospitals', SuperAdminController.getPendingHospitals);
router.get('/hospitals', SuperAdminController.getHospitals);
router.post('/hospitals', SuperAdminController.createHospital);
router.get('/hospitals/:id', SuperAdminController.getHospitalById);
router.patch('/hospitals/:id', SuperAdminController.updateHospital);
router.delete('/hospitals/:id', SuperAdminController.deleteHospital);
router.post('/hospitals/:id/approve', SuperAdminController.approveHospital);
router.post('/hospitals/:id/reject', SuperAdminController.rejectHospital);
router.patch('/hospitals/:id/status', SuperAdminController.toggleHospitalStatus);
router.post('/hospitals/:id/admin', SuperAdminController.createHospitalAdmin);

// Platform Doctor & Appointment Oversight
router.get('/doctors', SuperAdminController.getAllDoctors);
router.get('/appointments', SuperAdminController.getAllAppointments);

// Lab Accreditation & Approvals
router.get('/labs', SuperAdminController.getAllLabs);
router.get('/pending-labs', SuperAdminController.getPendingLabs);
router.patch('/labs/:id/approve', SuperAdminController.approveLab);
router.patch('/labs/:id/reject', SuperAdminController.rejectLab);

// Detailed Hierarchical OP Analytics & Excel Export
router.get('/analytics/op', SuperAdminController.getOpAnalytics);
router.get('/export/excel', SuperAdminController.exportBookingsExcel);

// Hospital Platform Fee Configuration & Revenue Oversight
router.get('/platform-fees/hospitals', SuperAdminController.getHospitalPlatformFees);
router.get('/platform-fees/hospitals/:hospitalId', SuperAdminController.getHospitalPlatformFee);
router.patch('/platform-fees/hospitals/:hospitalId', SuperAdminController.updateHospitalPlatformFee);
router.get('/platform-fees/reports', SuperAdminController.getPlatformFeeReports);
router.get('/platform-fees/export/excel', SuperAdminController.exportPlatformFeeExcel);

// Department Management & Image Oversight
router.get('/departments', SuperAdminController.getDepartments);
router.post('/departments/upload-image', SuperAdminController.uploadDepartmentImage);
router.delete('/departments/:id/image', SuperAdminController.removeDepartmentImage);
router.delete('/departments/slug/:slug/image', SuperAdminController.removeDepartmentImageBySlug);

// Priority Management (Departments, Hospitals, Labs)
router.get('/priorities/:category', SuperAdminController.getPriorities);
router.put('/priorities/:category', SuperAdminController.updatePriorities);

// Coupon Management & Redemption History (Super Admin Only)
router.get('/coupons/analytics', CouponController.getAnalytics);
router.get('/coupons/generate-code', CouponController.generateCode);
router.get('/coupons/customers', CouponController.searchCustomers);
router.get('/coupons/redemptions', CouponController.getRedemptionHistory);
router.get('/coupons', CouponController.listCoupons);
router.get('/coupons/:id', CouponController.getCouponById);
router.post('/coupons', CouponController.createCoupon);
router.patch('/coupons/:id', CouponController.updateCoupon);
router.patch('/coupons/:id/status', CouponController.toggleStatus);
router.delete('/coupons/:id', CouponController.deleteCoupon);

export default router;
