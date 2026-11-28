import { Request, Response } from 'express';
import { SuperAdminService } from '../services/superAdmin.service';
import { PlatformFeeService } from '../services/platformFee.service';
import { successResponse, errorResponse } from '../utils/response';
import {
  createHospitalSchema,
  updateHospitalSchema,
  createHospitalAdminSchema,
} from '../validators/schemas';

export class SuperAdminController {
  static async getMetrics(req: Request, res: Response) {
    try {
      const metrics = await SuperAdminService.getPlatformMetrics();
      return successResponse(res, metrics, 'Platform-wide metrics retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch platform metrics', 500);
    }
  }

  static async getHospitals(req: Request, res: Response) {
    try {
      const search = (req.query.search as string) || undefined;
      const hospitals = await SuperAdminService.getAllHospitals(search);
      return successResponse(res, hospitals, 'All registered hospitals retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch hospitals', 500);
    }
  }

  static async getHospitalById(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const hospital = await SuperAdminService.getHospitalById(id);
      if (!hospital) {
        return errorResponse(res, 'Hospital not found', 404);
      }
      return successResponse(res, hospital, 'Hospital details retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch hospital', 500);
    }
  }

  static async createHospital(req: Request, res: Response) {
    try {
      const validated = createHospitalSchema.parse(req.body);
      const result = await SuperAdminService.createHospital(validated, req.user?.id);
      return successResponse(res, result, 'Hospital onboarded successfully into the network', 201);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to onboard hospital', 400, error.errors);
    }
  }

  static async updateHospital(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const validated = updateHospitalSchema.parse(req.body);
      const updated = await SuperAdminService.updateHospital(id, validated, req.user?.id);
      return successResponse(res, updated, 'Hospital details updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to update hospital', 400, error.errors);
    }
  }

  static async deleteHospital(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const result = await SuperAdminService.deleteHospital(id, req.user?.id);
      return successResponse(res, result, 'Hospital removed from network');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to delete hospital', 400);
    }
  }

  static async getPendingHospitals(req: Request, res: Response) {
    try {
      const pending = await SuperAdminService.getPendingHospitals();
      return successResponse(res, pending, 'Pending hospitals retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch pending hospitals', 500);
    }
  }

  static async approveHospital(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const approved = await SuperAdminService.approveHospital(id, req.user?.userId);
      return successResponse(res, approved, 'Hospital approved and activated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to approve hospital', 400);
    }
  }

  static async rejectHospital(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { reason = 'Application does not meet platform accreditation standards.' } = req.body;
      const rejected = await SuperAdminService.rejectHospital(id, reason, req.user?.userId);
      return successResponse(res, rejected, 'Hospital registration rejected');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to reject hospital', 400);
    }
  }

  static async toggleHospitalStatus(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const updated = await SuperAdminService.toggleHospitalStatus(id, req.user?.userId);
      return successResponse(res, updated, `Hospital status updated to ${updated.status}`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to toggle hospital status', 400);
    }
  }

  static async createHospitalAdmin(req: Request, res: Response) {
    try {
      const hospitalId = req.params.id as string;
      const validated = createHospitalAdminSchema.parse(req.body);
      const admin = await SuperAdminService.createHospitalAdmin(hospitalId, validated, req.user?.id);
      return successResponse(res, admin, 'Hospital Administrator provisioned successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to provision admin', 400, error.errors);
    }
  }

  static async getAllDoctors(req: Request, res: Response) {
    try {
      const { search, hospitalId, departmentId } = req.query;
      const doctors = await SuperAdminService.getAllDoctors({
        search: search as string,
        hospitalId: hospitalId as string,
        departmentId: departmentId as string,
      });
      return successResponse(res, doctors, 'Network-wide doctors retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch doctors', 500);
    }
  }

  static async getAllAppointments(req: Request, res: Response) {
    try {
      const { date, status, hospitalId, limit } = req.query;
      const appointments = await SuperAdminService.getAllAppointments({
        date: date as string,
        status: status as string,
        hospitalId: hospitalId as string,
        limit: limit ? Number(limit) : undefined,
      });
      return successResponse(res, appointments, 'Platform appointments retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch appointments', 500);
    }
  }

  static async getAllUsers(req: Request, res: Response) {
    try {
      const users = await SuperAdminService.getAllUsers();
      return successResponse(res, users, 'System users retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch users', 500);
    }
  }

  static async getAuditLogs(req: Request, res: Response) {
    try {
      const { limit } = req.query;
      const logs = await SuperAdminService.getAuditLogs(limit ? Number(limit) : 50);
      return successResponse(res, logs, 'System audit logs retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch audit logs', 500);
    }
  }

  // -------------------------------------------------------------
  // LAB ACCREDITATIONS & APPROVALS
  // -------------------------------------------------------------
  static async getAllLabs(req: Request, res: Response) {
    try {
      const { status, type } = req.query;
      const labs = await SuperAdminService.getAllLabs(status as string, type as string);
      return successResponse(res, labs, 'All diagnostic laboratories retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch laboratories', 500);
    }
  }

  static async getPendingLabs(req: Request, res: Response) {
    try {
      const labs = await SuperAdminService.getAllLabs('PENDING');
      return successResponse(res, labs, 'Pending diagnostic laboratories retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch pending laboratories', 500);
    }
  }

  static async approveLab(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const approved = await SuperAdminService.approveLab(id, req.user?.id);
      return successResponse(res, approved, 'Laboratory approved and activated for clinical test routing');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to approve laboratory', 400);
    }
  }

  static async rejectLab(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const rejected = await SuperAdminService.rejectLab(id, req.user?.id);
      return successResponse(res, rejected, 'Laboratory application rejected');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to reject laboratory', 400);
    }
  }

  // -------------------------------------------------------------
  // OP / BOOKING ANALYTICS
  // -------------------------------------------------------------
  static async getOpAnalytics(req: Request, res: Response) {
    try {
      const { startDate, endDate, date, hospitalId, doctorId, status, bookingType } = req.query;
      const analytics = await SuperAdminService.getOpAnalytics({
        startDate: startDate as string,
        endDate: endDate as string,
        date: date as string,
        hospitalId: hospitalId as string,
        doctorId: doctorId as string,
        status: status as string,
        bookingType: bookingType as string,
      });

      return successResponse(res, analytics, 'Platform OP booking analytics calculated');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to compute OP analytics', 500);
    }
  }

  // -------------------------------------------------------------
  // PLATFORM FEE CONFIGURATION & REVENUE REPORTS
  // -------------------------------------------------------------
  static async getHospitalPlatformFees(req: Request, res: Response) {
    try {
      const search = req.query.search as string;
      const configs = await PlatformFeeService.getAllHospitalFeeConfigs(search);
      return successResponse(res, configs, 'Hospital platform fee configurations retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch platform fee configurations', 500);
    }
  }

  static async getHospitalPlatformFee(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId as string;
      const config = await PlatformFeeService.getHospitalFeeConfig(hospitalId);
      return successResponse(res, config, 'Hospital platform fee configuration retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch hospital platform fee', 500);
    }
  }

  static async updateHospitalPlatformFee(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId as string;
      const { feeType, feeValue, isEnabled } = req.body;
      const updated = await PlatformFeeService.updateHospitalFeeConfig(
        hospitalId,
        { feeType, feeValue, isEnabled },
        req.user?.id
      );
      return successResponse(res, updated, 'Hospital platform fee configuration updated successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to update platform fee configuration', 400);
    }
  }

  static async getPlatformFeeReports(req: Request, res: Response) {
    try {
      const { startDate, endDate, hospitalId } = req.query;
      const reports = await PlatformFeeService.getPlatformFeeRevenueReport({
        startDate: startDate as string,
        endDate: endDate as string,
        hospitalId: hospitalId as string,
      });
      return successResponse(res, reports, 'Platform fee revenue reports calculated');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to generate platform fee reports', 500);
    }
  }

  static async exportPlatformFeeExcel(req: Request, res: Response) {
    try {
      const { startDate, endDate, hospitalId } = req.query;
      await PlatformFeeService.exportPlatformFeeExcel(res, {
        startDate: startDate as string,
        endDate: endDate as string,
        hospitalId: hospitalId as string,
      });
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to export platform fee report', 500);
    }
  }

  // -------------------------------------------------------------
  // EXCEL EXPORT (OP Bookings)
  // -------------------------------------------------------------
  static async exportBookingsExcel(req: Request, res: Response) {
    try {
      const { startDate, endDate, date, hospitalId, doctorId, status, bookingType } = req.query;
      await SuperAdminService.exportBookingsToExcel(
        {
          startDate: startDate as string,
          endDate: endDate as string,
          date: date as string,
          hospitalId: hospitalId as string,
          doctorId: doctorId as string,
          status: status as string,
          bookingType: bookingType as string,
        },
        res
      );
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to generate Excel export', 500);
    }
  }

  // -------------------------------------------------------------
  // DEPARTMENT IMAGE MANAGEMENT
  // -------------------------------------------------------------
  static async getDepartments(req: Request, res: Response) {
    try {
      const { search, hospitalId, distinct } = req.query;
      const departments = await SuperAdminService.getAllDepartments({
        search: search as string,
        hospitalId: hospitalId as string,
        distinct: distinct === 'true' || distinct === '1',
      });
      return successResponse(res, departments, 'Departments retrieved successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch departments', 500);
    }
  }

  static async uploadDepartmentImage(req: Request, res: Response) {
    try {
      const { departmentId, slug, fileData, applyToAllMatching } = req.body;
      const result = await SuperAdminService.uploadDepartmentImage({
        departmentId,
        slug,
        fileData,
        applyToAllMatching: applyToAllMatching !== false,
        requestingUserId: req.user?.id,
      });
      return successResponse(res, result, 'Department image uploaded and saved successfully', 201);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to upload department image', error.statusCode || 500);
    }
  }

  static async removeDepartmentImage(req: Request, res: Response) {
    try {
      const departmentId = req.params.id as string;
      const { slug, applyToAllMatching } = req.body || {};
      const result = await SuperAdminService.removeDepartmentImage({
        departmentId,
        slug,
        applyToAllMatching: applyToAllMatching !== false,
        requestingUserId: req.user?.id,
      });
      return successResponse(res, result, 'Department image removed successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to remove department image', error.statusCode || 500);
    }
  }

  static async removeDepartmentImageBySlug(req: Request, res: Response) {
    try {
      const slug = req.params.slug as string;
      const result = await SuperAdminService.removeDepartmentImage({
        slug,
        applyToAllMatching: true,
        requestingUserId: req.user?.id,
      });
      return successResponse(res, result, `Image removed for all '${slug}' departments`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to remove department image by slug', error.statusCode || 500);
    }
  }

  static async getPriorities(req: Request, res: Response) {
    try {
      const category = req.params.category as 'departments' | 'hospitals' | 'labs';
      const search = req.query.search as string;
      const data = await SuperAdminService.getPriorities(category, search);
      return successResponse(res, data, `${category} priorities fetched successfully`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch priorities', 500);
    }
  }

  static async updatePriorities(req: Request, res: Response) {
    try {
      const category = req.params.category as 'departments' | 'hospitals' | 'labs';
      const { items } = req.body;
      if (!Array.isArray(items)) {
        return errorResponse(res, 'Items array required with priority specifications', 400);
      }
      const result = await SuperAdminService.updatePriorities(category, items, req.user?.id);
      return successResponse(res, result, `${category} priorities updated successfully`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to update priorities', 400);
    }
  }
}

