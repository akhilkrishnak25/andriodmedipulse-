import { Request, Response } from 'express';
import { CouponService } from '../services/coupon.service';
import { successResponse, errorResponse } from '../utils/response';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from '../validators/schemas';

export class CouponController {
  // ------------------------------------------------------------------
  // SUPER ADMIN ENDPOINTS
  // ------------------------------------------------------------------
  static async getAnalytics(req: Request, res: Response) {
    try {
      const analytics = await CouponService.getDashboardAnalytics();
      return successResponse(res, analytics, 'Coupon analytics retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch coupon analytics', 500);
    }
  }

  static async generateCode(req: Request, res: Response) {
    try {
      const prefix = (req.query.prefix as string) || 'MED';
      const code = await CouponService.generateUniqueCode(prefix);
      return successResponse(res, { code }, 'Unique coupon code generated');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to generate unique coupon code', 500);
    }
  }

  static async searchCustomers(req: Request, res: Response) {
    try {
      const search = (req.query.search as string) || '';
      const customers = await CouponService.searchEligibleCustomers(search);
      return successResponse(res, customers, 'Customers retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to search customers', 500);
    }
  }

  static async listCoupons(req: Request, res: Response) {
    try {
      const { search, status, targetType, applicableTo } = req.query;
      const coupons = await CouponService.listCoupons({
        search: search as string,
        status: status as string,
        targetType: targetType as string,
        applicableTo: applicableTo as string,
      });
      return successResponse(res, coupons, 'Coupons retrieved successfully');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch coupons', 500);
    }
  }

  static async getCouponById(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const coupon = await CouponService.getCouponById(id);
      return successResponse(res, coupon, 'Coupon details retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Coupon not found', 404);
    }
  }

  static async createCoupon(req: Request, res: Response) {
    try {
      const validated = createCouponSchema.parse(req.body);
      const created = await CouponService.createCoupon(validated, req.user?.id);
      return successResponse(res, created, `Coupon "${created.code}" created successfully`, 201);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to create coupon', 400, error.errors);
    }
  }

  static async updateCoupon(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const validated = updateCouponSchema.parse(req.body);
      const updated = await CouponService.updateCoupon(id, validated, req.user?.id);
      return successResponse(res, updated, `Coupon "${updated.code}" updated successfully`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to update coupon', 400, error.errors);
    }
  }

  static async toggleStatus(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { isActive } = req.body || {};
      const updated = await CouponService.toggleCouponStatus(id, isActive, req.user?.id);
      return successResponse(
        res,
        updated,
        `Coupon "${updated.code}" ${updated.isActive ? 'activated' : 'deactivated'} successfully`
      );
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to toggle coupon status', 400);
    }
  }

  static async deleteCoupon(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const result = await CouponService.deleteCoupon(id, req.user?.id);
      return successResponse(res, result, `Coupon "${result.code}" deleted successfully`);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to delete coupon', 400);
    }
  }

  static async getRedemptionHistory(req: Request, res: Response) {
    try {
      const { couponId, couponCode, bookingType, status, search, startDate, endDate } = req.query;
      const history = await CouponService.getRedemptionHistory({
        couponId: couponId as string,
        couponCode: couponCode as string,
        bookingType: bookingType as string,
        status: status as string,
        search: search as string,
        startDate: startDate as string,
        endDate: endDate as string,
      });
      return successResponse(res, history, 'Coupon redemption history retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch redemption history', 500);
    }
  }

  // ------------------------------------------------------------------
  // PUBLIC CUSTOMER ENDPOINTS
  // ------------------------------------------------------------------
  static async getAvailableCoupons(req: Request, res: Response) {
    try {
      const bookingType = ((req.query.bookingType as string) || 'APPOINTMENT').toUpperCase() as
        | 'APPOINTMENT'
        | 'LAB_TEST';
      const hospitalId = (req.query.hospitalId as string) || undefined;
      const labId = (req.query.labId as string) || undefined;
      const serviceAmount = req.query.serviceAmount ? Number(req.query.serviceAmount) : 0;
      const customerMobile = (req.query.mobileNumber as string) || (req.query.customerMobile as string) || undefined;
      const customerEmail = (req.query.email as string) || (req.query.customerEmail as string) || undefined;

      const coupons = await CouponService.getAvailableCouponsForBooking({
        bookingType,
        hospitalId,
        labId,
        serviceAmount,
        customerMobile,
        customerEmail,
      });

      return successResponse(res, coupons, 'Available coupons retrieved');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Failed to fetch available coupons', 500);
    }
  }

  static async validateCoupon(req: Request, res: Response) {
    try {
      // Allow re-evaluating an existing list of codes OR validating a newly added single code
      if (Array.isArray(req.body?.codes) && !req.body?.code) {
        const result = await CouponService.validateAndCalculateCoupons({
          codes: req.body.codes,
          bookingType: req.body.bookingType || 'APPOINTMENT',
          hospitalId: req.body.hospitalId,
          labId: req.body.labId,
          serviceAmount: Number(req.body.serviceAmount) || 0,
          customerMobile: req.body.customerMobile,
          customerEmail: req.body.customerEmail,
        });
        return successResponse(res, result, 'Coupon calculation updated');
      }

      const validated = validateCouponSchema.parse(req.body);
      const codesToValidate = [
        ...(validated.alreadyAppliedCodes || []),
        validated.code,
      ];

      const result = await CouponService.validateAndCalculateCoupons({
        codes: codesToValidate,
        bookingType: validated.bookingType,
        hospitalId: validated.hospitalId,
        labId: validated.labId,
        serviceAmount: validated.serviceAmount,
        customerMobile: validated.customerMobile,
        customerEmail: validated.customerEmail,
      });

      return successResponse(
        res,
        result,
        `Coupon "${CouponService.normalizeCode(validated.code)}" applied successfully`
      );
    } catch (error: any) {
      return errorResponse(res, error.message || 'Invalid or ineligible coupon', 400);
    }
  }
}
