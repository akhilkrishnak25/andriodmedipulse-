import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import prisma from '../config/prisma';
import { AuditService } from '../utils/audit';
import { uploadToStorage } from '../utils/storage';
import { ALL_HOSPITAL_DEPARTMENTS } from '../constants/departments';

const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');
const DEPARTMENTS_DIR = path.join(UPLOAD_ROOT, 'departments');
try {
  if (!fs.existsSync(DEPARTMENTS_DIR)) {
    fs.mkdirSync(DEPARTMENTS_DIR, { recursive: true });
  }
} catch (e) {
  console.warn('Could not initialize departments uploads directory:', e);
}

export class SuperAdminService {
  static async getPlatformMetrics() {
    const today = new Date().toISOString().split('T')[0];

    const [
      totalHospitals,
      totalDoctors,
      totalAppointments,
      todayAppointments,
      totalPatients,
      completedOrConfirmedApts,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.hospital.count(),
      prisma.doctor.count(),
      prisma.appointment.count(),
      prisma.appointment.count({ where: { appointmentDate: today } }),
      prisma.patient.count(),
      prisma.appointment.findMany({
        where: { status: { in: ['CONFIRMED', 'COMPLETED', 'WAITING', 'IN_CONSULTATION'] } },
        select: { totalAmount: true, platformFee: true, consultationFee: true },
      }),
      prisma.auditLog.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalRevenue = completedOrConfirmedApts.reduce((sum, a) => sum + a.totalAmount, 0);
    const platformFeeRevenue = completedOrConfirmedApts.reduce((sum, a) => sum + a.platformFee, 0);

    return {
      totalHospitals,
      totalDoctors,
      totalAppointments,
      todayAppointments,
      totalPatients,
      totalRevenue,
      platformFeeRevenue,
      recentAuditLogs,
    };
  }

  static async getAllHospitals(search?: string) {
    const where: any = {};
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
        { address: { contains: q, mode: 'insensitive' } },
      ];
    }
    return prisma.hospital.findMany({
      where,
      include: {
        _count: {
          select: {
            doctors: true,
            appointments: true,
            departments: true,
          },
        },
        hospitalAdmins: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  static async getHospitalById(id: string) {
    return prisma.hospital.findUnique({
      where: { id },
      include: {
        departments: {
          include: {
            _count: { select: { doctors: true, appointments: true } },
          },
        },
        doctors: {
          include: {
            department: true,
            schedules: true,
            _count: { select: { appointments: true } },
          },
        },
        hospitalAdmins: {
          include: {
            user: { select: { id: true, name: true, email: true, createdAt: true } },
          },
        },
        _count: {
          select: { appointments: true, doctors: true, departments: true },
        },
      },
    });
  }

  static async createHospital(hospitalData: any, requestingUserId?: string) {
    const slug = hospitalData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const facilitiesJson = Array.isArray(hospitalData.facilities)
      ? JSON.stringify(hospitalData.facilities)
      : typeof hospitalData.facilities === 'string'
      ? hospitalData.facilities
      : JSON.stringify([
          '24/7 Emergency Care',
          'ICU & CCU',
          'Pharmacy',
          'Diagnostic Laboratory',
          'Radiology & MRI',
        ]);

    return prisma.$transaction(async (tx) => {
      // 1. Create Hospital
      const hospital = await tx.hospital.create({
        data: {
          name: hospitalData.name,
          slug,
          code: hospitalData.code.toUpperCase(),
          address: hospitalData.address,
          city: hospitalData.city,
          state: hospitalData.state,
          pincode: hospitalData.pincode,
          phone: hospitalData.phone,
          emergencyContact: hospitalData.emergencyContact || hospitalData.phone,
          email: hospitalData.email || `contact@${slug}.org`,
          openingHours: hospitalData.openingHours || '24/7 (Emergency & OPD)',
          about: hospitalData.about,
          facilities: facilitiesJson,
          rating: hospitalData.rating ? Number(hospitalData.rating) : 4.8,
          isEmergencyAvailable:
            hospitalData.isEmergencyAvailable !== undefined ? Boolean(hospitalData.isEmergencyAvailable) : true,
          logoUrl: hospitalData.logoUrl || null,
          imageUrl: hospitalData.imageUrl || null,
        },
      });

      // 2. Optionally provision initial Hospital Admin user
      let adminAccount = null;
      if (hospitalData.adminUser?.email && hospitalData.adminUser?.password) {
        const hashedPassword = await bcrypt.hash(hospitalData.adminUser.password, 10);
        const user = await tx.user.create({
          data: {
            name: hospitalData.adminUser.name,
            email: hospitalData.adminUser.email.toLowerCase(),
            passwordHash: hashedPassword,
            role: 'HOSPITAL_ADMIN',
          },
        });

        const hospitalAdmin = await tx.hospitalAdmin.create({
          data: {
            userId: user.id,
            hospitalId: hospital.id,
            roleTitle: 'Hospital Administrator',
          },
        });

        adminAccount = { id: user.id, email: user.email, name: user.name };
      }

      // 3. Hospital starts with 0 assigned departments (Hospital Admin manages departments)

      await AuditService.log({
        userId: requestingUserId,
        action: 'CREATE_HOSPITAL',
        entity: 'Hospital',
        entityId: hospital.id,
        details: { name: hospital.name, code: hospital.code },
      });

      return { hospital, adminAccount };
    });
  }

  static async updateHospital(id: string, updateData: any, requestingUserId?: string) {
    const existing = await prisma.hospital.findUnique({ where: { id } });
    if (!existing) throw new Error('Hospital not found');

    const facilitiesJson = updateData.facilities
      ? Array.isArray(updateData.facilities)
        ? JSON.stringify(updateData.facilities)
        : updateData.facilities
      : undefined;

    const updated = await prisma.hospital.update({
      where: { id },
      data: {
        name: updateData.name !== undefined ? updateData.name : existing.name,
        code: updateData.code !== undefined ? updateData.code.toUpperCase() : existing.code,
        address: updateData.address !== undefined ? updateData.address : existing.address,
        city: updateData.city !== undefined ? updateData.city : existing.city,
        state: updateData.state !== undefined ? updateData.state : existing.state,
        pincode: updateData.pincode !== undefined ? updateData.pincode : existing.pincode,
        phone: updateData.phone !== undefined ? updateData.phone : existing.phone,
        emergencyContact: updateData.emergencyContact !== undefined ? updateData.emergencyContact : existing.emergencyContact,
        email: updateData.email !== undefined ? updateData.email : existing.email,
        openingHours: updateData.openingHours !== undefined ? updateData.openingHours : existing.openingHours,
        about: updateData.about !== undefined ? updateData.about : existing.about,
        facilities: facilitiesJson !== undefined ? facilitiesJson : existing.facilities,
        rating: updateData.rating !== undefined ? Number(updateData.rating) : existing.rating,
        isEmergencyAvailable:
          updateData.isEmergencyAvailable !== undefined ? Boolean(updateData.isEmergencyAvailable) : existing.isEmergencyAvailable,
        logoUrl: updateData.logoUrl !== undefined ? updateData.logoUrl : existing.logoUrl,
        imageUrl: updateData.imageUrl !== undefined ? updateData.imageUrl : existing.imageUrl,
      },
    });

    await AuditService.log({
      userId: requestingUserId,
      action: 'UPDATE_HOSPITAL',
      entity: 'Hospital',
      entityId: id,
      details: updateData,
    });

    return updated;
  }

  static async deleteHospital(id: string, requestingUserId?: string) {
    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: { _count: { select: { appointments: true } } },
    });

    if (!hospital) throw new Error('Hospital not found');

    if (hospital._count.appointments > 0) {
      throw new Error(`Cannot delete hospital with existing patient appointments (${hospital._count.appointments} appointments). You may update details instead.`);
    }

    await prisma.hospital.delete({ where: { id } });

    await AuditService.log({
      userId: requestingUserId,
      action: 'DELETE_HOSPITAL',
      entity: 'Hospital',
      entityId: id,
      details: { name: hospital.name },
    });

    return { success: true, message: 'Hospital removed successfully' };
  }

  static async getPendingHospitals() {
    return prisma.hospital.findMany({
      where: { status: 'PENDING' },
      include: {
        hospitalAdmins: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true, status: true, createdAt: true } },
          },
        },
        _count: {
          select: { doctors: true, departments: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async approveHospital(id: string, requestingUserId?: string) {
    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: { hospitalAdmins: { include: { user: true } } },
    });
    if (!hospital) throw new Error('Hospital not found');

    const updatedHospital = await prisma.$transaction(
      async (tx) => {
        const updated = await tx.hospital.update({
          where: { id },
          data: { status: 'ACTIVE' },
        });

        // Activate all hospital admins
        for (const ha of hospital.hospitalAdmins) {
          await tx.user.update({
            where: { id: ha.userId },
            data: { status: 'ACTIVE', isActive: true },
          });
        }

        return updated;
      },
      { timeout: 20000, maxWait: 15000 }
    );

    await AuditService.log({
      userId: requestingUserId,
      action: 'APPROVE_HOSPITAL',
      entity: 'Hospital',
      entityId: id,
      details: { hospitalName: hospital.name, status: 'ACTIVE' },
    });

    return updatedHospital;
  }

  static async rejectHospital(id: string, reason: string, requestingUserId?: string) {
    const hospital = await prisma.hospital.findUnique({
      where: { id },
      include: { hospitalAdmins: { include: { user: true } } },
    });
    if (!hospital) throw new Error('Hospital not found');

    const updatedHospital = await prisma.$transaction(
      async (tx) => {
        const updated = await tx.hospital.update({
          where: { id },
          data: { status: 'REJECTED' },
        });

        for (const ha of hospital.hospitalAdmins) {
          await tx.user.update({
            where: { id: ha.userId },
            data: { status: 'REJECTED', isActive: false },
          });
        }

        return updated;
      },
      { timeout: 20000, maxWait: 15000 }
    );

    await AuditService.log({
      userId: requestingUserId,
      action: 'REJECT_HOSPITAL',
      entity: 'Hospital',
      entityId: id,
      details: { hospitalName: hospital.name, reason },
    });

    return updatedHospital;
  }

  static async toggleHospitalStatus(id: string, requestingUserId?: string) {
    const hospital = await prisma.hospital.findUnique({ where: { id } });
    if (!hospital) throw new Error('Hospital not found');

    const nextStatus = hospital.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    const updated = await prisma.hospital.update({
      where: { id },
      data: { status: nextStatus },
    });

    await AuditService.log({
      userId: requestingUserId,
      action: 'TOGGLE_HOSPITAL_STATUS',
      entity: 'Hospital',
      entityId: id,
      details: { hospitalName: hospital.name, previousStatus: hospital.status, newStatus: nextStatus },
    });

    return updated;
  }


  static async createHospitalAdmin(hospitalId: string, adminData: any, requestingUserId?: string) {
    const hospital = await prisma.hospital.findUnique({ where: { id: hospitalId } });
    if (!hospital) throw new Error('Hospital not found');

    const existingUser = await prisma.user.findUnique({
      where: { email: adminData.email.toLowerCase() },
    });
    if (existingUser) {
      throw new Error('An account with this email address already exists');
    }

    const hashedPassword = await bcrypt.hash(adminData.password, 10);

    const user = await prisma.user.create({
      data: {
        name: adminData.name,
        email: adminData.email.toLowerCase(),
        passwordHash: hashedPassword,
        role: 'HOSPITAL_ADMIN',
      },
    });

    const admin = await prisma.hospitalAdmin.create({
      data: {
        userId: user.id,
        hospitalId,
        roleTitle: adminData.roleTitle || 'Hospital Administrator',
      },
    });

    await AuditService.log({
      userId: requestingUserId,
      action: 'PROVISION_HOSPITAL_ADMIN',
      entity: 'HospitalAdmin',
      entityId: admin.id,
      details: { hospitalId, email: user.email },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      roleTitle: admin.roleTitle,
      hospitalName: hospital.name,
    };
  }

  static async getAllDoctors(filters: { search?: string; hospitalId?: string; departmentId?: string } = {}) {
    const where: any = {};
    if (filters.hospitalId) where.hospitalId = filters.hospitalId;
    if (filters.departmentId) where.departmentId = filters.departmentId;
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { specialization: { contains: filters.search, mode: 'insensitive' } },
        { qualification: { contains: filters.search, mode: 'insensitive' } },
        { department: { name: { contains: filters.search, mode: 'insensitive' } } },
        { department: { slug: { contains: filters.search, mode: 'insensitive' } } },
        { hospital: { name: { contains: filters.search, mode: 'insensitive' } } },
        { hospital: { city: { contains: filters.search, mode: 'insensitive' } } },
      ];
    }

    return prisma.doctor.findMany({
      where,
      include: {
        hospital: { select: { id: true, name: true, city: true, code: true } },
        department: { select: { id: true, name: true } },
        _count: { select: { appointments: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  static async getAllAppointments(filters: { date?: string; status?: string; hospitalId?: string; limit?: number } = {}) {
    const where: any = {};
    if (filters.date) where.appointmentDate = filters.date;
    if (filters.status && filters.status !== 'ALL') where.status = filters.status;
    if (filters.hospitalId) where.hospitalId = filters.hospitalId;

    return prisma.appointment.findMany({
      where,
      include: {
        hospital: { select: { id: true, name: true, city: true } },
        doctor: { select: { id: true, name: true, specialization: true } },
        patient: { select: { fullName: true, mobileNumber: true } },
        department: { select: { name: true } },
        payment: { select: { amount: true, status: true, razorpayPaymentId: true } },
        digitalOp: { select: { opNumber: true, isVerified: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: filters.limit || 100,
    });
  }

  static async getAllUsers() {
    return prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        hospitalAdmin: {
          select: {
            roleTitle: true,
            hospital: { select: { id: true, name: true, code: true } },
          },
        },
        doctor: {
          select: {
            id: true,
            name: true,
            specialization: true,
            hospital: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getAuditLogs(limit: number = 50) {
    return prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true, role: true } },
      },
    });
  }

  // -------------------------------------------------------------
  // LAB ACCREDITATION & APPROVAL MANAGEMENT
  // -------------------------------------------------------------
  static async getAllLabs(status?: string, type?: string) {
    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (type) {
      where.type = type;
    }
    // When Super Admin queries pending labs for accreditation approval,
    // only return private / independent labs (hospital-associated labs are approved by their hospital admin)
    if (status === 'PENDING' && !type) {
      where.OR = [
        { type: 'INDEPENDENT' },
        { hospitalId: null },
      ];
    }

    return prisma.lab.findMany({
      where,
      include: {
        hospital: { select: { id: true, name: true, code: true } },
        technicians: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        },
        _count: {
          select: { testRequests: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async approveLab(labId: string, requestingUserId?: string) {
    const lab = await prisma.lab.findUnique({
      where: { id: labId },
      include: { technicians: true },
    });
    if (!lab) throw new Error('Laboratory not found');

    if (lab.type === 'HOSPITAL' && lab.hospitalId) {
      throw new Error('This laboratory is affiliated with a hospital. Hospital-associated laboratories must be approved by the respective Hospital Administrator, not Super Admin.');
    }

    return prisma.$transaction(async (tx) => {
      const updatedLab = await tx.lab.update({
        where: { id: labId },
        data: { status: 'APPROVED' },
      });

      // Activate all technicians linked to this lab
      for (const tech of lab.technicians) {
        await tx.labTechnician.update({
          where: { id: tech.id },
          data: { status: 'ACTIVE' },
        });

        await tx.user.update({
          where: { id: tech.userId },
          data: { status: 'ACTIVE', isActive: true },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: requestingUserId,
          action: 'APPROVE_LABORATORY',
          entity: 'Lab',
          entityId: labId,
          details: JSON.stringify({ name: lab.name, type: lab.type }),
        },
      });

      return updatedLab;
    });
  }

  static async rejectLab(labId: string, requestingUserId?: string) {
    const lab = await prisma.lab.findUnique({ where: { id: labId } });
    if (!lab) throw new Error('Laboratory not found');

    if (lab.type === 'HOSPITAL' && lab.hospitalId) {
      throw new Error('This laboratory is affiliated with a hospital. Hospital-associated laboratories must be managed by the respective Hospital Administrator.');
    }

    return prisma.$transaction(async (tx) => {
      const updatedLab = await tx.lab.update({
        where: { id: labId },
        data: { status: 'REJECTED' },
      });

      await tx.auditLog.create({
        data: {
          userId: requestingUserId,
          action: 'REJECT_LABORATORY',
          entity: 'Lab',
          entityId: labId,
          details: JSON.stringify({ name: lab.name }),
        },
      });

      return updatedLab;
    });
  }

  // -------------------------------------------------------------
  // OP / BOOKING ANALYTICS (REAL DATABASE CALCULATIONS)
  // -------------------------------------------------------------
  static normalizeDate(d?: string): string | undefined {
    if (!d) return undefined;
    const trimmed = d.trim();
    if (!trimmed) return undefined;
    const m = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (m) {
      const day = m[1].padStart(2, '0');
      const month = m[2].padStart(2, '0');
      const year = m[3];
      return `${year}-${month}-${day}`;
    }
    return trimmed;
  }

  static async getOpAnalytics(filters: {
    startDate?: string;
    endDate?: string;
    date?: string;
    hospitalId?: string;
    doctorId?: string;
    status?: string;
    bookingType?: string;
  }) {
    const where: any = {};

    const normDate = SuperAdminService.normalizeDate(filters.date);
    const normStartDate = SuperAdminService.normalizeDate(filters.startDate);
    const normEndDate = SuperAdminService.normalizeDate(filters.endDate);

    if (normDate) {
      where.appointmentDate = normDate;
    } else if (normStartDate || normEndDate) {
      where.appointmentDate = {};
      if (normStartDate) where.appointmentDate.gte = normStartDate;
      if (normEndDate) where.appointmentDate.lte = normEndDate;
    }

    if (filters.hospitalId) where.hospitalId = filters.hospitalId;
    if (filters.doctorId) where.doctorId = filters.doctorId;
    if (filters.status) where.status = filters.status;
    if (filters.bookingType) where.bookingType = filters.bookingType;

    const appointments = await prisma.appointment.findMany({
      where,
      select: {
        id: true,
        appointmentNumber: true,
        hospitalId: true,
        doctorId: true,
        departmentId: true,
        appointmentDate: true,
        status: true,
        bookingType: true,
        totalAmount: true,
        consultationFee: true,
        hospital: { select: { id: true, name: true, code: true, city: true, state: true } },
        doctor: { select: { id: true, name: true, specialization: true, consultationFee: true } },
        department: { select: { id: true, name: true } },
      },
      orderBy: { appointmentDate: 'desc' },
    });

    const totalOpCount = appointments.length;
    let onlineBookingCount = 0;
    let offlineBookingCount = 0;
    let completedCount = 0;
    let confirmedCount = 0;
    let cancelledCount = 0;
    let totalRevenue = 0;

    // Hierarchical analysis: Hospital -> Doctor breakdown
    const hospitalMap = new Map<string, any>();

    for (const apt of appointments) {
      if (apt.bookingType === 'OFFLINE') {
        offlineBookingCount++;
      } else {
        onlineBookingCount++;
      }

      if (apt.status === 'COMPLETED') {
        completedCount++;
      } else if (apt.status === 'CANCELLED') {
        cancelledCount++;
      } else if (['CONFIRMED', 'WAITING', 'IN_CONSULTATION'].includes(apt.status)) {
        confirmedCount++;
      }

      const rev = Number(apt.totalAmount ?? apt.consultationFee ?? 0);
      totalRevenue += rev;

      // Group by hospital
      const hId = apt.hospitalId;
      if (!hospitalMap.has(hId)) {
        hospitalMap.set(hId, {
          id: hId,
          hospitalId: hId,
          name: apt.hospital?.name || 'Unknown Hospital',
          hospitalName: apt.hospital?.name || 'Unknown Hospital',
          code: apt.hospital?.code || 'HOSP',
          hospitalCode: apt.hospital?.code || 'HOSP',
          city: apt.hospital?.city || '',
          state: apt.hospital?.state || '',
          totalAppointments: 0,
          totalOp: 0,
          onlineAppointments: 0,
          onlineOp: 0,
          offlineAppointments: 0,
          offlineOp: 0,
          completedAppointments: 0,
          completedOp: 0,
          confirmedAppointments: 0,
          cancelledAppointments: 0,
          cancelledOp: 0,
          totalRevenue: 0,
          doctorsMap: new Map<string, any>(),
        });
      }

      const hStats = hospitalMap.get(hId)!;
      hStats.totalAppointments++;
      hStats.totalOp++;
      if (apt.bookingType === 'OFFLINE') {
        hStats.offlineAppointments++;
        hStats.offlineOp++;
      } else {
        hStats.onlineAppointments++;
        hStats.onlineOp++;
      }

      if (apt.status === 'COMPLETED') {
        hStats.completedAppointments++;
        hStats.completedOp++;
      } else if (apt.status === 'CANCELLED') {
        hStats.cancelledAppointments++;
        hStats.cancelledOp++;
      } else if (['CONFIRMED', 'WAITING', 'IN_CONSULTATION'].includes(apt.status)) {
        hStats.confirmedAppointments++;
      }

      hStats.totalRevenue += rev;

      // Group by doctor
      const dId = apt.doctorId;
      if (!hStats.doctorsMap.has(dId)) {
        hStats.doctorsMap.set(dId, {
          id: dId,
          doctorId: dId,
          name: apt.doctor?.name || 'Unknown Doctor',
          doctorName: apt.doctor?.name || 'Unknown Doctor',
          department: apt.department?.name || apt.doctor?.specialization || 'General OPD',
          specialization: apt.doctor?.specialization || 'General OPD',
          totalAppointments: 0,
          totalOp: 0,
          onlineAppointments: 0,
          onlineOp: 0,
          offlineAppointments: 0,
          offlineOp: 0,
          completedAppointments: 0,
          completedOp: 0,
          confirmedAppointments: 0,
          cancelledAppointments: 0,
          cancelledOp: 0,
          totalRevenue: 0,
          consultationFee: apt.consultationFee ?? apt.doctor?.consultationFee ?? 0,
        });
      }

      const dStats = hStats.doctorsMap.get(dId)!;
      dStats.totalAppointments++;
      dStats.totalOp++;
      if (apt.bookingType === 'OFFLINE') {
        dStats.offlineAppointments++;
        dStats.offlineOp++;
      } else {
        dStats.onlineAppointments++;
        dStats.onlineOp++;
      }

      if (apt.status === 'COMPLETED') {
        dStats.completedAppointments++;
        dStats.completedOp++;
      } else if (apt.status === 'CANCELLED') {
        dStats.cancelledAppointments++;
        dStats.cancelledOp++;
      } else if (['CONFIRMED', 'WAITING', 'IN_CONSULTATION'].includes(apt.status)) {
        dStats.confirmedAppointments++;
      }

      dStats.totalRevenue += rev;
    }

    const hierarchical = Array.from(hospitalMap.values()).map((h) => {
      const { doctorsMap, ...rest } = h;
      return {
        ...rest,
        doctors: Array.from(doctorsMap.values()),
      };
    });

    return {
      summary: {
        totalAppointments: totalOpCount,
        totalOpCount,
        onlineAppointments: onlineBookingCount,
        onlineBookingCount,
        offlineAppointments: offlineBookingCount,
        offlineBookingCount,
        completedAppointments: completedCount,
        completedCount,
        confirmedAppointments: confirmedCount,
        cancelledAppointments: cancelledCount,
        cancelledCount,
        totalRevenue,
      },
      hospitals: hierarchical,
      hierarchical,
    };
  }

  // -------------------------------------------------------------
  // EXPORT TO EXCEL
  // -------------------------------------------------------------
  static async exportBookingsToExcel(
    filters: {
      startDate?: string;
      endDate?: string;
      date?: string;
      hospitalId?: string;
      doctorId?: string;
      status?: string;
      bookingType?: string;
    },
    res: Response
  ) {
    const where: any = {};

    const normDate = SuperAdminService.normalizeDate(filters.date);
    const normStartDate = SuperAdminService.normalizeDate(filters.startDate);
    const normEndDate = SuperAdminService.normalizeDate(filters.endDate);

    if (normDate) {
      where.appointmentDate = normDate;
    } else if (normStartDate || normEndDate) {
      where.appointmentDate = {};
      if (normStartDate) where.appointmentDate.gte = normStartDate;
      if (normEndDate) where.appointmentDate.lte = normEndDate;
    }

    if (filters.hospitalId) where.hospitalId = filters.hospitalId;
    if (filters.doctorId) where.doctorId = filters.doctorId;
    if (filters.status) where.status = filters.status;
    if (filters.bookingType) where.bookingType = filters.bookingType;

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        hospital: { select: { name: true, code: true } },
        doctor: { select: { name: true, specialization: true } },
        department: { select: { name: true } },
        patient: { select: { id: true, patientIdNumber: true, fullName: true, mobileNumber: true } },
        payment: { select: { status: true, paymentMethod: true } },
      },
      orderBy: { appointmentDate: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'RocketWheel MedPulse Platform';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet('OP Bookings Report');

    worksheet.columns = [
      { header: 'Patient ID', key: 'patientId', width: 18 },
      { header: 'Patient Name', key: 'patientName', width: 22 },
      { header: 'Patient Mobile', key: 'patientMobile', width: 16 },
      { header: 'Hospital', key: 'hospital', width: 25 },
      { header: 'Doctor', key: 'doctor', width: 22 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Booking ID', key: 'bookingId', width: 22 },
      { header: 'Booking Date', key: 'bookingDate', width: 14 },
      { header: 'Booking Time', key: 'bookingTime', width: 16 },
      { header: 'Booking Type', key: 'bookingType', width: 15 },
      { header: 'Booking Status', key: 'bookingStatus', width: 16 },
      { header: 'Payment Status', key: 'paymentStatus', width: 16 },
      { header: 'Consultation Fee (INR)', key: 'fee', width: 22 },
    ];

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E40AF' }, // Navy blue
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    for (const apt of appointments) {
      worksheet.addRow({
        patientId: apt.patient?.patientIdNumber || (apt.patient?.id ? apt.patient.id.substring(0, 8) : 'N/A'),
        patientName: apt.patient?.fullName || 'Patient',
        patientMobile: apt.patient?.mobileNumber || '',
        hospital: apt.hospital?.name || 'Hospital',
        doctor: apt.doctor?.name || 'Doctor',
        department: apt.department?.name || apt.doctor?.specialization || 'General',
        bookingId: apt.appointmentNumber,
        bookingDate: apt.appointmentDate,
        bookingTime: apt.timeSlot,
        bookingType: apt.bookingType,
        bookingStatus: apt.status,
        paymentStatus: apt.payment?.status || (apt.bookingType === 'OFFLINE' ? 'PAID_COUNTER' : 'PENDING'),
        fee: apt.consultationFee ?? apt.totalAmount ?? 0,
      });
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="MedPulse_OP_Bookings_${new Date().toISOString().split('T')[0]}.xlsx"`
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  // -------------------------------------------------------------
  // DEPARTMENT MANAGEMENT & IMAGE UPLOAD
  // -------------------------------------------------------------
  static async getAllDepartments(filters: { search?: string; hospitalId?: string; distinct?: boolean } = {}) {
    const { search, hospitalId, distinct } = filters;

    const where: any = {};
    if (hospitalId) where.hospitalId = hospitalId;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { hospital: { name: { contains: search, mode: 'insensitive' } } },
      ];
    }

    if (distinct && !hospitalId) {
      const masterWhere: any = {};
      if (search && search.trim()) {
        const q = search.trim();
        masterWhere.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } },
        ];
      }

      const masterList = await prisma.departmentMaster.findMany({
        where: masterWhere,
        orderBy: [{ priority: 'asc' }, { name: 'asc' }],
      });

      return Promise.all(
        masterList.map(async (m) => {
          const docCount = await prisma.doctor.count({
            where: { department: { slug: m.slug }, isActive: true, status: 'ACTIVE' },
          });
          const hospCount = await prisma.department.count({
            where: { slug: m.slug },
          });
          const deptsInHospitals = await prisma.department.findMany({
            where: { slug: m.slug },
            select: { id: true, hospital: { select: { id: true, name: true, code: true, city: true, status: true } } },
          });

          return {
            id: m.id,
            name: m.name,
            slug: m.slug,
            code: m.code,
            description: m.description,
            icon: m.icon,
            imageUrl: m.imageUrl,
            priority: m.priority,
            hospitalCount: hospCount,
            doctorCount: docCount,
            appointmentCount: 0,
            hospitals: deptsInHospitals.map((d) => d.hospital),
            departmentIds: deptsInHospitals.map((d) => d.id),
          };
        })
      );
    }

    if (distinct) {
      // Group by clinical discipline (slug)
      const allDepts = await prisma.department.findMany({
        where,
        include: {
          hospital: {
            select: { id: true, name: true, code: true, city: true, status: true },
          },
          _count: {
            select: { doctors: true, appointments: true },
          },
        },
        orderBy: [{ name: 'asc' }],
      });

      // Group records by slug
      const groupedMap = new Map<string, any>();
      for (const d of allDepts) {
        if (!groupedMap.has(d.slug)) {
          groupedMap.set(d.slug, {
            id: d.id,
            name: d.name,
            slug: d.slug,
            code: d.code,
            description: d.description,
            icon: d.icon,
            imageUrl: d.imageUrl,
            hospitalCount: 1,
            doctorCount: d._count.doctors,
            appointmentCount: d._count.appointments,
            hospitals: [d.hospital],
            departmentIds: [d.id],
          });
        } else {
          const entry = groupedMap.get(d.slug);
          if (!entry.imageUrl && d.imageUrl) {
            entry.imageUrl = d.imageUrl;
          }
          entry.hospitalCount += 1;
          entry.doctorCount += d._count.doctors;
          entry.appointmentCount += d._count.appointments;
          entry.hospitals.push(d.hospital);
          entry.departmentIds.push(d.id);
        }
      }

      return Array.from(groupedMap.values());
    }

    // Full list of individual hospital departments
    return prisma.department.findMany({
      where,
      include: {
        hospital: {
          select: { id: true, name: true, code: true, city: true, status: true },
        },
        _count: {
          select: { doctors: true, appointments: true },
        },
      },
      orderBy: [{ hospital: { name: 'asc' } }, { name: 'asc' }],
    });
  }

  static async uploadDepartmentImage(params: {
    departmentId?: string;
    slug?: string;
    fileData: string;
    applyToAllMatching?: boolean;
    requestingUserId?: string;
  }) {
    const { departmentId, fileData, applyToAllMatching = true, requestingUserId } = params;

    if (!fileData) {
      const err: any = new Error('Image file data (base64) is required');
      err.statusCode = 400;
      throw err;
    }

    let targetSlug = params.slug;
    let targetDept = null;

    if (departmentId) {
      targetDept = await prisma.department.findUnique({
        where: { id: departmentId },
        include: { hospital: true },
      });
      if (!targetDept) {
        const err: any = new Error(`Department with ID '${departmentId}' not found`);
        err.statusCode = 404;
        throw err;
      }
      if (!targetSlug) targetSlug = targetDept.slug;
    }

    if (!targetSlug && !departmentId) {
      const err: any = new Error('Either departmentId or slug is required');
      err.statusCode = 400;
      throw err;
    }

    // Validate format (JPG, JPEG, PNG, WEBP)
    let base64Content = fileData;
    let extension = '.jpg';
    let mimeType = 'image/jpeg';

    if (typeof fileData === 'string' && fileData.startsWith('data:')) {
      const matches = fileData.match(/^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        const err: any = new Error('Invalid image data format. Supported formats: JPG, JPEG, PNG, and WebP.');
        err.statusCode = 400;
        throw err;
      }

      let ext = matches[1].toLowerCase();
      if (ext === 'jpeg') ext = 'jpg';
      if (!['jpg', 'png', 'webp'].includes(ext)) {
        const err: any = new Error('Unsupported image format. Allowed formats: JPG, JPEG, PNG, and WebP.');
        err.statusCode = 400;
        throw err;
      }

      extension = `.${ext}`;
      mimeType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      base64Content = matches[2];
    }

    const buffer = Buffer.from(base64Content, 'base64');
    if (buffer.length > 8 * 1024 * 1024) {
      const err: any = new Error('Department image file size exceeds maximum limit of 8MB');
      err.statusCode = 400;
      throw err;
    }

    const safeSlugName = (targetSlug || 'dept').replace(/[^a-z0-9_-]/gi, '-');
    const randomName = `dept-${safeSlugName}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${extension}`;
    const filePath = path.join(DEPARTMENTS_DIR, randomName);

    // 1. Write to local uploads/departments directory
    try {
      fs.writeFileSync(filePath, buffer);
    } catch (writeErr) {
      console.warn('Failed to write department image to disk:', writeErr);
    }

    const publicUrl = `/uploads/departments/${randomName}`;

    // 2. Upload to Neon Object Storage (S3-compatible)
    try {
      await uploadToStorage(`departments/${randomName}`, buffer, mimeType);
    } catch (s3Err) {
      console.warn('Neon storage upload warning for department image:', s3Err);
    }

    // 3. Persist backup in StoredFile DB table
    try {
      await prisma.storedFile.upsert({
        where: { path: publicUrl },
        update: {
          fileData: base64Content,
          size: buffer.length,
          mimeType,
        },
        create: {
          path: publicUrl,
          filename: randomName,
          mimeType,
          fileData: base64Content,
          size: buffer.length,
        },
      });
    } catch (dbErr) {
      console.warn('Could not backup department image to StoredFile:', dbErr);
    }

    // 4. Update Department and DepartmentMaster record(s) in database
    let updatedCount = 0;
    if (applyToAllMatching && targetSlug) {
      await prisma.departmentMaster.updateMany({
        where: { slug: targetSlug },
        data: { imageUrl: publicUrl },
      });
      const updateResult = await prisma.department.updateMany({
        where: { slug: targetSlug },
        data: { imageUrl: publicUrl },
      });
      updatedCount = updateResult.count;
    } else if (departmentId) {
      const dept = await prisma.department.update({
        where: { id: departmentId },
        data: { imageUrl: publicUrl },
      });
      if (dept?.slug) {
        await prisma.departmentMaster.updateMany({
          where: { slug: dept.slug },
          data: { imageUrl: publicUrl },
        });
      }
      updatedCount = 1;
    }

    if (requestingUserId) {
      await AuditService.log({
        userId: requestingUserId,
        action: 'UPDATE_DEPARTMENT_IMAGE',
        entity: 'Department',
        entityId: targetSlug || departmentId || null,
        details: `Updated department image for ${targetSlug || departmentId} (${updatedCount} records affected). URL: ${publicUrl}`,
      });
    }

    return {
      url: publicUrl,
      slug: targetSlug,
      departmentId,
      updatedCount,
      filename: randomName,
    };
  }

  static async removeDepartmentImage(params: {
    departmentId?: string;
    slug?: string;
    applyToAllMatching?: boolean;
    requestingUserId?: string;
  }) {
    const { departmentId, applyToAllMatching = true, requestingUserId } = params;
    let targetSlug = params.slug;

    if (departmentId && !targetSlug) {
      const d = await prisma.department.findUnique({
        where: { id: departmentId },
        select: { slug: true },
      });
      if (d) targetSlug = d.slug;
    }

    let removedCount = 0;
    if (applyToAllMatching && targetSlug) {
      await prisma.departmentMaster.updateMany({
        where: { slug: targetSlug },
        data: { imageUrl: null },
      });
      const res = await prisma.department.updateMany({
        where: { slug: targetSlug },
        data: { imageUrl: null },
      });
      removedCount = res.count;
    } else if (departmentId) {
      const dept = await prisma.department.update({
        where: { id: departmentId },
        data: { imageUrl: null },
      });
      if (dept?.slug) {
        await prisma.departmentMaster.updateMany({
          where: { slug: dept.slug },
          data: { imageUrl: null },
        });
      }
      removedCount = 1;
    }

    if (requestingUserId) {
      await AuditService.log({
        userId: requestingUserId,
        action: 'REMOVE_DEPARTMENT_IMAGE',
        entity: 'Department',
        entityId: targetSlug || departmentId || null,
        details: `Removed department image for ${targetSlug || departmentId} (${removedCount} records affected).`,
      });
    }

    return { success: true, removedCount, slug: targetSlug };
  }

  // --------------------------------------------------------------------------
  // PRIORITY MANAGEMENT (Departments, Hospitals, Labs)
  // --------------------------------------------------------------------------
  static async getPriorities(category: 'departments' | 'hospitals' | 'labs', search?: string) {
    if (category === 'departments') {
      const where: any = {};
      if (search && search.trim()) {
        const q = search.trim();
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
        ];
      }
      const masterDepts = await prisma.departmentMaster.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          code: true,
          icon: true,
          imageUrl: true,
          priority: true,
          description: true,
        },
        orderBy: [{ priority: 'asc' }, { name: 'asc' }],
      });

      const deptsWithCounts = await Promise.all(
        masterDepts.map(async (d) => {
          const docCount = await prisma.doctor.count({
            where: {
              department: { slug: d.slug },
              isActive: true,
              status: 'ACTIVE',
            },
          });
          const hospCount = await prisma.department.count({
            where: { slug: d.slug },
          });
          return {
            ...d,
            _count: { doctors: docCount, appointments: 0 },
            hospitalCount: hospCount,
          };
        })
      );
      return deptsWithCounts;
    }

    if (category === 'hospitals') {
      const where: any = {};
      if (search && search.trim()) {
        const q = search.trim();
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
        ];
      }
      const hospitals = await prisma.hospital.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          code: true,
          city: true,
          state: true,
          rating: true,
          status: true,
          logoUrl: true,
          imageUrl: true,
          priority: true,
          _count: { select: { doctors: true, appointments: true } },
        },
        orderBy: [{ priority: 'asc' }, { rating: 'desc' }, { name: 'asc' }],
      });
      return hospitals;
    }

    if (category === 'labs') {
      const where: any = {};
      if (search && search.trim()) {
        const q = search.trim();
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
        ];
      }
      const labs = await prisma.lab.findMany({
        where,
        select: {
          id: true,
          name: true,
          type: true,
          city: true,
          status: true,
          visibility: true,
          imageUrl: true,
          priority: true,
          hospital: { select: { id: true, name: true } },
          _count: { select: { tests: true, testRequests: true } },
        },
        orderBy: [{ priority: 'asc' }, { name: 'asc' }],
      });
      return labs;
    }

    throw new Error(`Invalid priority category "${category}". Must be departments, hospitals, or labs.`);
  }

  static async updatePriorities(
    category: 'departments' | 'hospitals' | 'labs',
    items: Array<{ id?: string; slug?: string; priority: number }>,
    requestingUserId?: string
  ) {
    if (category === 'departments') {
      for (const item of items) {
        const priority = Math.max(1, Number(item.priority) || 100);
        if (item.slug) {
          await prisma.departmentMaster.updateMany({
            where: { slug: item.slug },
            data: { priority },
          });
          await prisma.department.updateMany({
            where: { slug: item.slug },
            data: { priority },
          });
        } else if (item.id) {
          await prisma.departmentMaster.updateMany({
            where: { id: item.id },
            data: { priority },
          });
          const master = await prisma.departmentMaster.findUnique({ where: { id: item.id } });
          const targetSlug = master?.slug;
          if (targetSlug) {
            await prisma.department.updateMany({
              where: { slug: targetSlug },
              data: { priority },
            });
          }
        }
      }

      await AuditService.log({
        userId: requestingUserId,
        action: 'UPDATE_DEPARTMENT_PRIORITIES',
        entity: 'DepartmentMaster',
        details: { updatedCount: items.length },
      });

      return { updatedCount: items.length, message: 'Department priorities updated successfully' };
    }

    if (category === 'hospitals') {
      for (const item of items) {
        if (!item.id) continue;
        const priority = Math.max(1, Number(item.priority) || 100);
        await prisma.hospital.update({
          where: { id: item.id },
          data: { priority },
        });
      }

      await AuditService.log({
        userId: requestingUserId,
        action: 'UPDATE_HOSPITAL_PRIORITIES',
        entity: 'Hospital',
        details: { updatedCount: items.length },
      });

      return { updatedCount: items.length, message: 'Hospital priorities updated successfully' };
    }

    if (category === 'labs') {
      for (const item of items) {
        if (!item.id) continue;
        const priority = Math.max(1, Number(item.priority) || 100);
        await prisma.lab.update({
          where: { id: item.id },
          data: { priority },
        });
      }

      await AuditService.log({
        userId: requestingUserId,
        action: 'UPDATE_LAB_PRIORITIES',
        entity: 'Lab',
        details: { updatedCount: items.length },
      });

      return { updatedCount: items.length, message: 'Lab priorities updated successfully' };
    }

    throw new Error(`Invalid priority category "${category}".`);
  }
}

