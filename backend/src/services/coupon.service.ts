import crypto from 'crypto';
import prisma from '../config/prisma';
import { AuditService } from '../utils/audit';
import { PlatformFeeService } from './platformFee.service';

export type CouponDiscountType = 'PERCENTAGE' | 'FIXED';
export type CouponTargetType =
  | 'ALL_CUSTOMERS'
  | 'SPECIFIC_CUSTOMERS'
  | 'SELECTED_HOSPITALS'
  | 'NEW_CUSTOMERS';
export type CouponApplicableTo = 'BOTH' | 'APPOINTMENTS' | 'LAB_TESTS';
export type BookingChannelType = 'APPOINTMENT' | 'LAB_TEST';

export interface CouponCustomerInput {
  mobileNumber?: string | null;
  email?: string | null;
  customerName?: string | null;
}

export interface CreateCouponDTO {
  code: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minBookingAmount?: number;
  maxDiscountAmount?: number | null;
  targetType: CouponTargetType;
  applicableTo?: CouponApplicableTo;
  startDate: string | Date;
  expiryDate: string | Date;
  totalUsageLimit?: number | null;
  perCustomerLimit?: number | null;
  allowMultiple?: boolean;
  isActive?: boolean;
  hospitalIds?: string[];
  customers?: CouponCustomerInput[];
}

export interface AppliedCouponDetail {
  couponId: string;
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  discountAmount: number;
  allowMultiple: boolean;
}

export interface CouponCalculationResult {
  valid: boolean;
  bookingType: BookingChannelType;
  originalServiceAmount: number;
  totalDiscountAmount: number;
  discountedServiceAmount: number;
  platformFee: number;
  platformFeeType: string;
  finalPayableAmount: number;
  appliedCoupons: AppliedCouponDetail[];
}

export class CouponService {
  static normalizeCode(code: string): string {
    return (code || '').trim().toUpperCase();
  }

  static normalizeMobile(mobile?: string | null): string {
    if (!mobile) return '';
    const digits = mobile.replace(/\D/g, '');
    if (digits.length >= 10) {
      return digits.slice(-10);
    }
    return digits;
  }

  static normalizeEmail(email?: string | null): string {
    if (!email) return '';
    return email.trim().toLowerCase();
  }

  /**
   * Generates a unique readable uppercase coupon code (e.g., MED-A7K9P2)
   */
  static async generateUniqueCode(prefix = 'MED'): Promise<string> {
    const cleanPrefix = (prefix || 'MED')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6) || 'MED';
    const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    for (let attempt = 0; attempt < 25; attempt++) {
      let randomPart = '';
      const bytes = crypto.randomBytes(6);
      for (let i = 0; i < 6; i++) {
        randomPart += charset[bytes[i] % charset.length];
      }
      const candidate = `${cleanPrefix}-${randomPart}`;
      const existing = await prisma.coupon.findUnique({ where: { code: candidate } });
      if (!existing) {
        return candidate;
      }
    }

    return `${cleanPrefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  /**
   * Dashboard Analytics for Super Admin:
   * Total coupons, active coupons, total redemptions, total discount provided
   */
  static async getDashboardAnalytics() {
    const now = new Date();

    const [
      totalCoupons,
      activeCoupons,
      inactiveCoupons,
      expiredCoupons,
      appliedAgg,
      appointmentAgg,
      labAgg,
      topCouponsRaw,
    ] = await Promise.all([
      prisma.coupon.count(),
      prisma.coupon.count({
        where: {
          isActive: true,
          startDate: { lte: now },
          expiryDate: { gte: now },
        },
      }),
      prisma.coupon.count({
        where: { isActive: false },
      }),
      prisma.coupon.count({
        where: {
          expiryDate: { lt: now },
        },
      }),
      prisma.couponRedemption.aggregate({
        where: { status: 'APPLIED' },
        _count: { id: true },
        _sum: { discountAmount: true, originalAmount: true, finalPayableAmount: true },
      }),
      prisma.couponRedemption.aggregate({
        where: { status: 'APPLIED', bookingType: 'APPOINTMENT' },
        _count: { id: true },
        _sum: { discountAmount: true },
      }),
      prisma.couponRedemption.aggregate({
        where: { status: 'APPLIED', bookingType: 'LAB_TEST' },
        _count: { id: true },
        _sum: { discountAmount: true },
      }),
      prisma.coupon.findMany({
        orderBy: { usedCount: 'desc' },
        take: 5,
        select: {
          id: true,
          code: true,
          discountType: true,
          discountValue: true,
          usedCount: true,
          totalUsageLimit: true,
          isActive: true,
        },
      }),
    ]);

    return {
      totalCoupons,
      activeCoupons,
      inactiveCoupons,
      expiredCoupons,
      totalRedemptions: appliedAgg._count.id || 0,
      totalDiscountProvided: Math.round((appliedAgg._sum.discountAmount || 0) * 100) / 100,
      totalOriginalVolume: Math.round((appliedAgg._sum.originalAmount || 0) * 100) / 100,
      totalNetPayableVolume: Math.round((appliedAgg._sum.finalPayableAmount || 0) * 100) / 100,
      appointmentRedemptions: appointmentAgg._count.id || 0,
      appointmentDiscountProvided: Math.round((appointmentAgg._sum.discountAmount || 0) * 100) / 100,
      labRedemptions: labAgg._count.id || 0,
      labDiscountProvided: Math.round((labAgg._sum.discountAmount || 0) * 100) / 100,
      topCoupons: topCouponsRaw,
    };
  }

  /**
   * Super Admin: List coupons with optional filtering
   */
  static async listCoupons(filters?: {
    search?: string;
    status?: string; // ALL | ACTIVE | INACTIVE | EXPIRED | UPCOMING
    targetType?: string;
    applicableTo?: string;
  }) {
    const now = new Date();
    const where: any = {};

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { code: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (filters?.targetType && filters.targetType !== 'ALL') {
      where.targetType = filters.targetType;
    }

    if (filters?.applicableTo && filters.applicableTo !== 'ALL') {
      where.applicableTo = filters.applicableTo;
    }

    if (filters?.status && filters.status !== 'ALL') {
      if (filters.status === 'ACTIVE') {
        where.isActive = true;
        where.startDate = { lte: now };
        where.expiryDate = { gte: now };
      } else if (filters.status === 'INACTIVE') {
        where.isActive = false;
      } else if (filters.status === 'EXPIRED') {
        where.expiryDate = { lt: now };
      } else if (filters.status === 'UPCOMING') {
        where.isActive = true;
        where.startDate = { gt: now };
      }
    }

    const coupons = await prisma.coupon.findMany({
      where,
      include: {
        targetHospitals: {
          include: {
            hospital: {
              select: { id: true, name: true, code: true, city: true },
            },
          },
        },
        targetCustomers: true,
        redemptions: {
          where: { status: 'APPLIED' },
          select: { discountAmount: true },
        },
        _count: {
          select: { redemptions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return coupons.map((c) => {
      const appliedRedemptionsCount = c.redemptions.length;
      const totalDiscountGiven =
        Math.round(c.redemptions.reduce((sum, r) => sum + (r.discountAmount || 0), 0) * 100) / 100;

      let computedStatus: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'UPCOMING' | 'EXHAUSTED' = 'ACTIVE';
      if (!c.isActive) {
        computedStatus = 'INACTIVE';
      } else if (c.expiryDate < now) {
        computedStatus = 'EXPIRED';
      } else if (c.startDate > now) {
        computedStatus = 'UPCOMING';
      } else if (c.totalUsageLimit !== null && appliedRedemptionsCount >= c.totalUsageLimit) {
        computedStatus = 'EXHAUSTED';
      }

      const { redemptions, ...rest } = c;
      return {
        ...rest,
        usedCount: Math.max(c.usedCount, appliedRedemptionsCount),
        appliedRedemptionsCount,
        totalDiscountGiven,
        computedStatus,
      };
    });
  }

  static async getCouponById(id: string) {
    const coupon = await prisma.coupon.findUnique({
      where: { id },
      include: {
        targetHospitals: {
          include: {
            hospital: { select: { id: true, name: true, code: true, city: true } },
          },
        },
        targetCustomers: true,
        redemptions: {
          orderBy: { redeemedAt: 'desc' },
          take: 50,
          include: {
            hospital: { select: { id: true, name: true, code: true } },
            lab: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!coupon) throw new Error('Coupon not found');
    return coupon;
  }

  private static validateCouponConfigFields(data: {
    discountType: string;
    discountValue: number;
    minBookingAmount?: number;
    maxDiscountAmount?: number | null;
    startDate: Date;
    expiryDate: Date;
    targetType: string;
    hospitalIds?: string[];
    customers?: CouponCustomerInput[];
  }) {
    if (data.discountValue <= 0) {
      throw new Error('Discount value must be greater than 0.');
    }
    if (data.discountType === 'PERCENTAGE' && data.discountValue > 100) {
      throw new Error('Percentage discount cannot exceed 100%.');
    }
    if ((data.minBookingAmount ?? 0) < 0) {
      throw new Error('Minimum booking amount cannot be negative.');
    }
    if (data.maxDiscountAmount !== null && data.maxDiscountAmount !== undefined && data.maxDiscountAmount <= 0) {
      throw new Error('Maximum discount limit must be greater than 0.');
    }
    if (isNaN(data.startDate.getTime()) || isNaN(data.expiryDate.getTime())) {
      throw new Error('Invalid start date or expiry date.');
    }
    if (data.expiryDate <= data.startDate) {
      throw new Error('Expiry date must be later than start date.');
    }
    if (data.targetType === 'SELECTED_HOSPITALS' && (!data.hospitalIds || data.hospitalIds.length === 0)) {
      throw new Error('Please select at least one hospital when assigning coupon to selected hospitals.');
    }
    if (data.targetType === 'SPECIFIC_CUSTOMERS') {
      const validCustomers = (data.customers || []).filter(
        (c) => this.normalizeMobile(c.mobileNumber) || this.normalizeEmail(c.email)
      );
      if (validCustomers.length === 0) {
        throw new Error('Please specify at least one customer mobile number or email for specific customer assignment.');
      }
    }
  }

  /**
   * Super Admin: Create a new coupon
   */
  static async createCoupon(dto: CreateCouponDTO, requestingUserId?: string) {
    const normalizedCode = this.normalizeCode(dto.code);
    if (!normalizedCode || normalizedCode.length < 3) {
      throw new Error('Coupon code must be at least 3 characters.');
    }

    const existing = await prisma.coupon.findFirst({
      where: { code: { equals: normalizedCode, mode: 'insensitive' } },
    });
    if (existing) {
      throw new Error(`Coupon code "${normalizedCode}" already exists. Please use a unique code.`);
    }

    const startDate = new Date(dto.startDate);
    const expiryDate = new Date(dto.expiryDate);

    this.validateCouponConfigFields({
      discountType: dto.discountType,
      discountValue: Number(dto.discountValue),
      minBookingAmount: dto.minBookingAmount ?? 0,
      maxDiscountAmount: dto.maxDiscountAmount ?? null,
      startDate,
      expiryDate,
      targetType: dto.targetType,
      hospitalIds: dto.hospitalIds,
      customers: dto.customers,
    });

    const uniqueHospitalIds = Array.from(new Set((dto.hospitalIds || []).filter(Boolean)));
    const sanitizedCustomers = (dto.customers || [])
      .map((c) => ({
        mobileNumber: this.normalizeMobile(c.mobileNumber) || null,
        email: this.normalizeEmail(c.email) || null,
        customerName: c.customerName?.trim() || null,
      }))
      .filter((c) => c.mobileNumber || c.email);

    const created = await prisma.coupon.create({
      data: {
        code: normalizedCode,
        description: dto.description?.trim() || null,
        discountType: dto.discountType,
        discountValue: Number(dto.discountValue),
        minBookingAmount: Number(dto.minBookingAmount || 0),
        maxDiscountAmount:
          dto.maxDiscountAmount !== null && dto.maxDiscountAmount !== undefined
            ? Number(dto.maxDiscountAmount)
            : null,
        targetType: dto.targetType,
        applicableTo: dto.applicableTo || 'BOTH',
        startDate,
        expiryDate,
        totalUsageLimit:
          dto.totalUsageLimit !== null && dto.totalUsageLimit !== undefined
            ? Number(dto.totalUsageLimit)
            : null,
        perCustomerLimit:
          dto.perCustomerLimit !== null && dto.perCustomerLimit !== undefined
            ? Number(dto.perCustomerLimit)
            : null,
        allowMultiple: Boolean(dto.allowMultiple),
        isActive: dto.isActive !== undefined ? Boolean(dto.isActive) : true,
        createdById: requestingUserId || null,
        ...(dto.targetType === 'SELECTED_HOSPITALS' && uniqueHospitalIds.length > 0
          ? {
              targetHospitals: {
                create: uniqueHospitalIds.map((hospitalId) => ({ hospitalId })),
              },
            }
          : {}),
        ...(dto.targetType === 'SPECIFIC_CUSTOMERS' && sanitizedCustomers.length > 0
          ? {
              targetCustomers: {
                create: sanitizedCustomers,
              },
            }
          : {}),
      },
      include: {
        targetHospitals: {
          include: { hospital: { select: { id: true, name: true, code: true, city: true } } },
        },
        targetCustomers: true,
      },
    });

    await AuditService.log({
      userId: requestingUserId,
      action: 'CREATE_COUPON',
      entity: 'Coupon',
      entityId: created.id,
      details: {
        code: created.code,
        discountType: created.discountType,
        discountValue: created.discountValue,
        targetType: created.targetType,
        applicableTo: created.applicableTo,
      },
    });

    return created;
  }

  /**
   * Super Admin: Update existing coupon
   */
  static async updateCoupon(id: string, dto: Partial<CreateCouponDTO>, requestingUserId?: string) {
    const existing = await prisma.coupon.findUnique({
      where: { id },
      include: { targetHospitals: true, targetCustomers: true },
    });
    if (!existing) throw new Error('Coupon not found');

    let nextCode = existing.code;
    if (dto.code !== undefined) {
      nextCode = this.normalizeCode(dto.code);
      if (nextCode.length < 3) {
        throw new Error('Coupon code must be at least 3 characters.');
      }
      if (nextCode !== existing.code) {
        const collision = await prisma.coupon.findFirst({
          where: { code: { equals: nextCode, mode: 'insensitive' }, id: { not: id } },
        });
        if (collision) {
          throw new Error(`Coupon code "${nextCode}" is already used by another coupon.`);
        }
      }
    }

    const nextDiscountType = dto.discountType ?? existing.discountType;
    const nextDiscountValue =
      dto.discountValue !== undefined ? Number(dto.discountValue) : existing.discountValue;
    const nextMinBooking =
      dto.minBookingAmount !== undefined ? Number(dto.minBookingAmount) : existing.minBookingAmount;
    const nextMaxDiscount =
      dto.maxDiscountAmount !== undefined
        ? dto.maxDiscountAmount === null
          ? null
          : Number(dto.maxDiscountAmount)
        : existing.maxDiscountAmount;
    const nextStartDate = dto.startDate ? new Date(dto.startDate) : existing.startDate;
    const nextExpiryDate = dto.expiryDate ? new Date(dto.expiryDate) : existing.expiryDate;
    const nextTargetType = dto.targetType ?? existing.targetType;

    const effectiveHospitalIds =
      dto.hospitalIds !== undefined
        ? Array.from(new Set(dto.hospitalIds.filter(Boolean)))
        : existing.targetHospitals.map((h) => h.hospitalId);

    const effectiveCustomers =
      dto.customers !== undefined
        ? dto.customers
            .map((c) => ({
              mobileNumber: this.normalizeMobile(c.mobileNumber) || null,
              email: this.normalizeEmail(c.email) || null,
              customerName: c.customerName?.trim() || null,
            }))
            .filter((c) => c.mobileNumber || c.email)
        : existing.targetCustomers.map((c) => ({
            mobileNumber: c.mobileNumber,
            email: c.email,
            customerName: c.customerName,
          }));

    this.validateCouponConfigFields({
      discountType: nextDiscountType,
      discountValue: nextDiscountValue,
      minBookingAmount: nextMinBooking,
      maxDiscountAmount: nextMaxDiscount,
      startDate: nextStartDate,
      expiryDate: nextExpiryDate,
      targetType: nextTargetType,
      hospitalIds: effectiveHospitalIds,
      customers: effectiveCustomers,
    });

    const updated = await prisma.$transaction(async (tx) => {
      if (nextTargetType !== 'SELECTED_HOSPITALS' || dto.hospitalIds !== undefined) {
        await tx.couponHospital.deleteMany({ where: { couponId: id } });
      }
      if (nextTargetType !== 'SPECIFIC_CUSTOMERS' || dto.customers !== undefined) {
        await tx.couponCustomer.deleteMany({ where: { couponId: id } });
      }

      if (nextTargetType === 'SELECTED_HOSPITALS' && dto.hospitalIds !== undefined && effectiveHospitalIds.length > 0) {
        await tx.couponHospital.createMany({
          data: effectiveHospitalIds.map((hospitalId) => ({ couponId: id, hospitalId })),
        });
      }

      if (nextTargetType === 'SPECIFIC_CUSTOMERS' && dto.customers !== undefined && effectiveCustomers.length > 0) {
        await tx.couponCustomer.createMany({
          data: effectiveCustomers.map((c) => ({
            couponId: id,
            mobileNumber: c.mobileNumber,
            email: c.email,
            customerName: c.customerName,
          })),
        });
      }

      return tx.coupon.update({
        where: { id },
        data: {
          code: nextCode,
          description: dto.description !== undefined ? dto.description?.trim() || null : existing.description,
          discountType: nextDiscountType,
          discountValue: nextDiscountValue,
          minBookingAmount: nextMinBooking,
          maxDiscountAmount: nextMaxDiscount,
          targetType: nextTargetType,
          applicableTo: dto.applicableTo ?? existing.applicableTo,
          startDate: nextStartDate,
          expiryDate: nextExpiryDate,
          totalUsageLimit:
            dto.totalUsageLimit !== undefined
              ? dto.totalUsageLimit === null
                ? null
                : Number(dto.totalUsageLimit)
              : existing.totalUsageLimit,
          perCustomerLimit:
            dto.perCustomerLimit !== undefined
              ? dto.perCustomerLimit === null
                ? null
                : Number(dto.perCustomerLimit)
              : existing.perCustomerLimit,
          allowMultiple:
            dto.allowMultiple !== undefined ? Boolean(dto.allowMultiple) : existing.allowMultiple,
          isActive: dto.isActive !== undefined ? Boolean(dto.isActive) : existing.isActive,
        },
        include: {
          targetHospitals: {
            include: { hospital: { select: { id: true, name: true, code: true, city: true } } },
          },
          targetCustomers: true,
        },
      });
    }, { maxWait: 15000, timeout: 30000 });

    await AuditService.log({
      userId: requestingUserId,
      action: 'UPDATE_COUPON',
      entity: 'Coupon',
      entityId: id,
      details: { code: updated.code, targetType: updated.targetType, isActive: updated.isActive },
    });

    return updated;
  }

  static async toggleCouponStatus(id: string, isActive?: boolean, requestingUserId?: string) {
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new Error('Coupon not found');

    const nextState = isActive !== undefined ? Boolean(isActive) : !existing.isActive;
    const updated = await prisma.coupon.update({
      where: { id },
      data: { isActive: nextState },
    });

    await AuditService.log({
      userId: requestingUserId,
      action: nextState ? 'ACTIVATE_COUPON' : 'DEACTIVATE_COUPON',
      entity: 'Coupon',
      entityId: id,
      details: { code: updated.code, isActive: nextState },
    });

    return updated;
  }

  static async deleteCoupon(id: string, requestingUserId?: string) {
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new Error('Coupon not found');

    await prisma.coupon.delete({ where: { id } });

    await AuditService.log({
      userId: requestingUserId,
      action: 'DELETE_COUPON',
      entity: 'Coupon',
      entityId: id,
      details: { code: existing.code },
    });

    return { deleted: true, code: existing.code };
  }

  /**
   * Super Admin: Search existing customers/patients for targeted assignment
   */
  static async searchEligibleCustomers(search?: string) {
    const where: any = {};
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { mobileNumber: { contains: q } },
        { email: { contains: q, mode: 'insensitive' } },
        { patientIdNumber: { contains: q, mode: 'insensitive' } },
      ];
    }

    const patients = await prisma.patient.findMany({
      where,
      select: {
        id: true,
        fullName: true,
        mobileNumber: true,
        email: true,
        hospital: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });

    // Deduplicate by normalized mobile + email
    const map = new Map<string, { customerName: string; mobileNumber: string; email: string; hospitalName?: string }>();
    for (const p of patients) {
      const mob = this.normalizeMobile(p.mobileNumber);
      const em = this.normalizeEmail(p.email);
      const key = `${mob}|${em}`;
      if (!mob && !em) continue;
      if (!map.has(key)) {
        map.set(key, {
          customerName: p.fullName,
          mobileNumber: mob || p.mobileNumber,
          email: em,
          hospitalName: p.hospital?.name,
        });
      }
    }

    return Array.from(map.values()).slice(0, 40);
  }

  /**
   * Super Admin: View coupon usage & redemption transaction history
   */
  static async getRedemptionHistory(filters?: {
    couponId?: string;
    couponCode?: string;
    bookingType?: string;
    status?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const where: any = {};

    if (filters?.couponId) {
      where.couponId = filters.couponId;
    }
    if (filters?.couponCode && filters.couponCode.trim()) {
      where.couponCode = { contains: filters.couponCode.trim(), mode: 'insensitive' };
    }
    if (filters?.bookingType && filters.bookingType !== 'ALL') {
      where.bookingType = filters.bookingType;
    }
    if (filters?.status && filters.status !== 'ALL') {
      where.status = filters.status;
    }
    if (filters?.startDate || filters?.endDate) {
      where.redeemedAt = {};
      if (filters.startDate) where.redeemedAt.gte = new Date(filters.startDate);
      if (filters.endDate) {
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);
        where.redeemedAt.lte = end;
      }
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { couponCode: { contains: q, mode: 'insensitive' } },
        { customerName: { contains: q, mode: 'insensitive' } },
        { customerMobile: { contains: q } },
        { customerEmail: { contains: q, mode: 'insensitive' } },
        { appointment: { appointmentNumber: { contains: q, mode: 'insensitive' } } },
        { labRequest: { requestNumber: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const redemptions = await prisma.couponRedemption.findMany({
      where,
      include: {
        coupon: {
          select: { id: true, code: true, discountType: true, discountValue: true },
        },
        hospital: { select: { id: true, name: true, code: true } },
        lab: { select: { id: true, name: true } },
        appointment: { select: { id: true, appointmentNumber: true, appointmentDate: true, status: true } },
        labRequest: { select: { id: true, requestNumber: true, preferredDate: true, status: true } },
      },
      orderBy: { redeemedAt: 'desc' },
      take: 250,
    });

    const applied = redemptions.filter((r) => r.status === 'APPLIED');
    const summary = {
      totalRecords: redemptions.length,
      appliedCount: applied.length,
      totalDiscountProvided:
        Math.round(applied.reduce((s, r) => s + (r.discountAmount || 0), 0) * 100) / 100,
      totalOriginalAmount:
        Math.round(applied.reduce((s, r) => s + (r.originalAmount || 0), 0) * 100) / 100,
      totalPlatformFees:
        Math.round(applied.reduce((s, r) => s + (r.platformFee || 0), 0) * 100) / 100,
      totalFinalPayable:
        Math.round(applied.reduce((s, r) => s + (r.finalPayableAmount || 0), 0) * 100) / 100,
    };

    return { summary, redemptions };
  }

  /**
   * Determines whether a customer is a "New Customer" (zero prior confirmed/completed appointments or active lab bookings)
   */
  static async isNewCustomer(customerMobile?: string | null, customerEmail?: string | null): Promise<boolean> {
    const cleanMobile = this.normalizeMobile(customerMobile);
    const cleanEmail = this.normalizeEmail(customerEmail);

    if (!cleanMobile && !cleanEmail) return true;

    const patientConditions: any[] = [];
    if (cleanMobile) {
      patientConditions.push({ mobileNumber: { endsWith: cleanMobile } });
    }
    if (cleanEmail) {
      patientConditions.push({ email: { equals: cleanEmail, mode: 'insensitive' } });
    }

    const [priorAppointments, priorLabs] = await Promise.all([
      prisma.appointment.count({
        where: {
          status: { in: ['CONFIRMED', 'WAITING', 'IN_CONSULTATION', 'COMPLETED'] },
          patient: { OR: patientConditions },
        },
      }),
      prisma.labTestRequest.count({
        where: {
          status: { notIn: ['CANCELLED', 'REJECTED'] },
          patient: { OR: patientConditions },
        },
      }),
    ]);

    return priorAppointments === 0 && priorLabs === 0;
  }

  /**
   * Computes single coupon discount against a given service amount (does NOT reduce platform commission!)
   */
  static computeSingleDiscount(
    coupon: { discountType: string; discountValue: number; maxDiscountAmount: number | null },
    serviceAmount: number
  ): number {
    const safeAmount = Math.max(0, Number(serviceAmount) || 0);
    if (safeAmount <= 0) return 0;

    let discount = 0;
    if (coupon.discountType === 'PERCENTAGE') {
      discount = (safeAmount * Number(coupon.discountValue || 0)) / 100;
    } else {
      discount = Number(coupon.discountValue || 0);
    }

    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined && coupon.maxDiscountAmount > 0) {
      discount = Math.min(discount, Number(coupon.maxDiscountAmount));
    }

    discount = Math.min(discount, safeAmount);
    return Math.round(discount * 100) / 100;
  }

  /**
   * Resolves effective hospitalId (directly for appointments or via Lab for lab bookings)
   */
  private static async resolveHospitalId(hospitalId?: string | null, labId?: string | null): Promise<string | null> {
    if (hospitalId) return hospitalId;
    if (labId) {
      const lab = await prisma.lab.findUnique({
        where: { id: labId },
        select: { hospitalId: true },
      });
      return lab?.hospitalId || null;
    }
    return null;
  }

  /**
   * Counts verified per-customer redemptions for a coupon
   */
  static async countCustomerRedemptions(
    couponId: string,
    customerMobile?: string | null,
    customerEmail?: string | null
  ): Promise<number> {
    const cleanMobile = this.normalizeMobile(customerMobile);
    const cleanEmail = this.normalizeEmail(customerEmail);
    const orConds: any[] = [];
    if (cleanMobile) orConds.push({ customerMobile: { endsWith: cleanMobile } });
    if (cleanEmail) orConds.push({ customerEmail: { equals: cleanEmail, mode: 'insensitive' } });

    if (orConds.length === 0) return 0;

    return prisma.couponRedemption.count({
      where: {
        couponId,
        status: 'APPLIED',
        OR: orConds,
      },
    });
  }

  /**
   * Customer-facing: List currently available coupons for an Appointment or Lab Booking context
   */
  static async getAvailableCouponsForBooking(params: {
    bookingType: BookingChannelType;
    hospitalId?: string | null;
    labId?: string | null;
    serviceAmount?: number;
    customerMobile?: string | null;
    customerEmail?: string | null;
  }) {
    const now = new Date();
    const resolvedHospitalId = await this.resolveHospitalId(params.hospitalId, params.labId);
    const scopeFilter = params.bookingType === 'APPOINTMENT' ? 'APPOINTMENTS' : 'LAB_TESTS';
    const cleanMobile = this.normalizeMobile(params.customerMobile);
    const cleanEmail = this.normalizeEmail(params.customerEmail);
    const serviceAmount = Math.max(0, Number(params.serviceAmount) || 0);

    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        startDate: { lte: now },
        expiryDate: { gte: now },
        applicableTo: { in: ['BOTH', scopeFilter] },
      },
      include: {
        targetHospitals: { select: { hospitalId: true } },
        targetCustomers: { select: { mobileNumber: true, email: true } },
        _count: {
          select: {
            redemptions: { where: { status: 'APPLIED' } },
          },
        },
      },
      orderBy: [{ discountValue: 'desc' }, { expiryDate: 'asc' }],
    });

    // Check new-customer status once if any NEW_CUSTOMERS coupon exists
    const hasNewCustomerCoupon = coupons.some((c) => c.targetType === 'NEW_CUSTOMERS');
    const customerIsNew =
      hasNewCustomerCoupon && (cleanMobile || cleanEmail)
        ? await this.isNewCustomer(cleanMobile, cleanEmail)
        : true;

    const results: any[] = [];

    for (const c of coupons) {
      const appliedCount = Math.max(c.usedCount, c._count.redemptions);
      if (c.totalUsageLimit !== null && appliedCount >= c.totalUsageLimit) {
        continue;
      }

      // Filter target scope
      if (c.targetType === 'SELECTED_HOSPITALS') {
        const matchesHospital =
          resolvedHospitalId && c.targetHospitals.some((h) => h.hospitalId === resolvedHospitalId);
        if (!matchesHospital) continue;
      }

      if (c.targetType === 'SPECIFIC_CUSTOMERS') {
        // Only reveal specific-customer coupons if customer identifies themselves and matches
        if (!cleanMobile && !cleanEmail) continue;
        const matchesCustomer = c.targetCustomers.some(
          (tc) =>
            (cleanMobile && this.normalizeMobile(tc.mobileNumber) === cleanMobile) ||
            (cleanEmail && this.normalizeEmail(tc.email) === cleanEmail)
        );
        if (!matchesCustomer) continue;
      }

      let isEligible = true;
      let ineligibilityReason: string | null = null;

      if (c.targetType === 'NEW_CUSTOMERS' && (cleanMobile || cleanEmail) && !customerIsNew) {
        isEligible = false;
        ineligibilityReason = 'Valid for new customers only';
      }

      if (isEligible && c.perCustomerLimit !== null && (cleanMobile || cleanEmail)) {
        const customerUsed = await this.countCustomerRedemptions(c.id, cleanMobile, cleanEmail);
        if (customerUsed >= c.perCustomerLimit) {
          isEligible = false;
          ineligibilityReason = 'Already redeemed up to usage limit';
        }
      }

      if (isEligible && serviceAmount < (c.minBookingAmount || 0)) {
        isEligible = false;
        const shortfall = Math.round(((c.minBookingAmount || 0) - serviceAmount) * 100) / 100;
        ineligibilityReason = `Add ₹${shortfall} more (min booking ₹${c.minBookingAmount})`;
      }

      const estimatedDiscount =
        serviceAmount > 0 ? this.computeSingleDiscount(c, serviceAmount) : 0;

      results.push({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minBookingAmount: c.minBookingAmount,
        maxDiscountAmount: c.maxDiscountAmount,
        targetType: c.targetType,
        applicableTo: c.applicableTo,
        startDate: c.startDate,
        expiryDate: c.expiryDate,
        allowMultiple: c.allowMultiple,
        perCustomerLimit: c.perCustomerLimit,
        isEligible,
        ineligibilityReason,
        estimatedDiscount,
      });
    }

    return results;
  }

  /**
   * Authoritative backend validation & calculation for one or multiple coupon codes.
   * Business Rule 3: Discounts must be calculated and validated on the backend.
   * Business Rule 4: Prevent multiple coupon applications unless explicitly permitted.
   * Business Rule 6: Coupon discounts and platform commissions are calculated separately.
   */
  static async validateAndCalculateCoupons(params: {
    codes: string[];
    bookingType: BookingChannelType;
    hospitalId?: string | null;
    labId?: string | null;
    serviceAmount: number;
    customerMobile?: string | null;
    customerEmail?: string | null;
  }): Promise<CouponCalculationResult> {
    const normalizedCodes = Array.from(
      new Set((params.codes || []).map((c) => this.normalizeCode(c)).filter(Boolean))
    );

    const rawInputCount = (params.codes || []).filter((c) => Boolean(c && c.trim())).length;
    if (rawInputCount > normalizedCodes.length) {
      throw new Error('Duplicate coupon code cannot be applied more than once to the same booking.');
    }

    const originalServiceAmount = Math.max(0, Math.round((Number(params.serviceAmount) || 0) * 100) / 100);
    const resolvedHospitalId = await this.resolveHospitalId(params.hospitalId, params.labId);

    // Calculate Platform Commission strictly on originalServiceAmount (Rule 6: independent of coupon discount!)
    let platformFee = 0;
    let platformFeeType = 'NONE';
    if (params.bookingType === 'APPOINTMENT' && resolvedHospitalId) {
      const feeRes = await PlatformFeeService.calculateFee(resolvedHospitalId, originalServiceAmount);
      platformFee = feeRes.platformFee;
      platformFeeType = feeRes.platformFeeType;
    }

    if (normalizedCodes.length === 0) {
      return {
        valid: true,
        bookingType: params.bookingType,
        originalServiceAmount,
        totalDiscountAmount: 0,
        discountedServiceAmount: originalServiceAmount,
        platformFee,
        platformFeeType,
        finalPayableAmount: Math.round((originalServiceAmount + platformFee) * 100) / 100,
        appliedCoupons: [],
      };
    }

    const now = new Date();
    const cleanMobile = this.normalizeMobile(params.customerMobile);
    const cleanEmail = this.normalizeEmail(params.customerEmail);
    const scopeFilter = params.bookingType === 'APPOINTMENT' ? 'APPOINTMENTS' : 'LAB_TESTS';

    // Fetch all requested coupons in sequence to validate and preserve application order
    const appliedCoupons: AppliedCouponDetail[] = [];
    let remainingServiceAmount = originalServiceAmount;
    let totalDiscountAmount = 0;

    for (const code of normalizedCodes) {
      const coupon = await prisma.coupon.findFirst({
        where: { code: { equals: code, mode: 'insensitive' } },
        include: {
          targetHospitals: true,
          targetCustomers: true,
          _count: {
            select: { redemptions: { where: { status: 'APPLIED' } } },
          },
        },
      });

      if (!coupon) {
        throw new Error(`Coupon code "${code}" is invalid or does not exist.`);
      }

      if (!coupon.isActive) {
        throw new Error(`Coupon "${coupon.code}" is currently inactive.`);
      }

      if (coupon.startDate > now) {
        throw new Error(
          `Coupon "${coupon.code}" is not active yet. Valid from ${coupon.startDate.toLocaleDateString('en-IN')}.`
        );
      }

      if (coupon.expiryDate < now) {
        throw new Error(
          `Coupon "${coupon.code}" expired on ${coupon.expiryDate.toLocaleDateString('en-IN')}.`
        );
      }

      if (coupon.applicableTo !== 'BOTH' && coupon.applicableTo !== scopeFilter) {
        throw new Error(
          coupon.applicableTo === 'APPOINTMENTS'
            ? `Coupon "${coupon.code}" is only valid for hospital doctor appointments.`
            : `Coupon "${coupon.code}" is only valid for diagnostic lab test bookings.`
        );
      }

      // Business Rule 4: Prevent multiple coupon applications unless explicitly permitted
      if (normalizedCodes.length > 1 && !coupon.allowMultiple) {
        throw new Error(
          `Multiple coupons cannot be combined. Coupon "${coupon.code}" does not permit stacking with other coupons.`
        );
      }

      // Target audience validation
      if (coupon.targetType === 'SELECTED_HOSPITALS') {
        const hospitalMatch =
          resolvedHospitalId && coupon.targetHospitals.some((h) => h.hospitalId === resolvedHospitalId);
        if (!hospitalMatch) {
          throw new Error(
            `Coupon "${coupon.code}" is not applicable for this ${params.bookingType === 'LAB_TEST' ? 'laboratory / hospital' : 'hospital'}.`
          );
        }
      }

      if (coupon.targetType === 'SPECIFIC_CUSTOMERS') {
        if (!cleanMobile && !cleanEmail) {
          throw new Error(
            `Please enter your mobile number or email to verify eligibility for exclusive coupon "${coupon.code}".`
          );
        }
        const customerMatch = coupon.targetCustomers.some(
          (tc) =>
            (cleanMobile && this.normalizeMobile(tc.mobileNumber) === cleanMobile) ||
            (cleanEmail && this.normalizeEmail(tc.email) === cleanEmail)
        );
        if (!customerMatch) {
          throw new Error(`Coupon "${coupon.code}" is restricted to selected customers only.`);
        }
      }

      if (coupon.targetType === 'NEW_CUSTOMERS') {
        if (!cleanMobile && !cleanEmail) {
          throw new Error(
            `Please enter your mobile number or email to verify new customer eligibility for "${coupon.code}".`
          );
        }
        const isNew = await this.isNewCustomer(cleanMobile, cleanEmail);
        if (!isNew) {
          throw new Error(
            `Coupon "${coupon.code}" is valid for first-time new customers only.`
          );
        }
      }

      // Minimum booking amount check (checked against original service amount)
      if (originalServiceAmount < (coupon.minBookingAmount || 0)) {
        throw new Error(
          `Minimum booking amount of ₹${coupon.minBookingAmount} is required to apply "${coupon.code}".`
        );
      }

      // Global total usage limit check
      const currentGlobalUsed = Math.max(coupon.usedCount, coupon._count.redemptions);
      if (coupon.totalUsageLimit !== null && currentGlobalUsed >= coupon.totalUsageLimit) {
        throw new Error(
          `Coupon "${coupon.code}" has reached its maximum usage limit and can no longer be redeemed.`
        );
      }

      // Per-customer usage limit check
      if (coupon.perCustomerLimit !== null) {
        if (!cleanMobile && !cleanEmail) {
          throw new Error(
            `Please enter your mobile number or email to verify usage eligibility for "${coupon.code}".`
          );
        }
        const customerUsedCount = await this.countCustomerRedemptions(coupon.id, cleanMobile, cleanEmail);
        if (customerUsedCount >= coupon.perCustomerLimit) {
          throw new Error(
            coupon.perCustomerLimit === 1
              ? `You have already used coupon "${coupon.code}". It can only be redeemed once per customer.`
              : `You have already reached the ${coupon.perCustomerLimit}-use limit for coupon "${coupon.code}".`
          );
        }
      }

      const discountAmount = this.computeSingleDiscount(coupon, remainingServiceAmount);
      remainingServiceAmount = Math.round(Math.max(0, remainingServiceAmount - discountAmount) * 100) / 100;
      totalDiscountAmount = Math.round((totalDiscountAmount + discountAmount) * 100) / 100;

      appliedCoupons.push({
        couponId: coupon.id,
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType as CouponDiscountType,
        discountValue: coupon.discountValue,
        maxDiscountAmount: coupon.maxDiscountAmount,
        discountAmount,
        allowMultiple: coupon.allowMultiple,
      });
    }

    const discountedServiceAmount =
      Math.round(Math.max(0, originalServiceAmount - totalDiscountAmount) * 100) / 100;
    const finalPayableAmount = Math.round((discountedServiceAmount + platformFee) * 100) / 100;

    return {
      valid: true,
      bookingType: params.bookingType,
      originalServiceAmount,
      totalDiscountAmount,
      discountedServiceAmount,
      platformFee,
      platformFeeType,
      finalPayableAmount,
      appliedCoupons,
    };
  }
}
