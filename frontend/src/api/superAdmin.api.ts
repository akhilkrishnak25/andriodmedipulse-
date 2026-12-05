import { api, getApiBaseUrl } from './client';
import {
  Coupon,
  CouponAnalytics,
  CouponRedemption,
  Department,
  HospitalPlatformFee,
  HospitalPlatformFeeConfigItem,
  PlatformFeeRevenueReport,
} from '../types';

export const superAdminApi = {
  getMetrics: () => api.get<any>('/super-admin/metrics'),
  getHospitals: (params?: { search?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    const qs = query.toString();
    return api.get<any[]>(`/super-admin/hospitals${qs ? `?${qs}` : ''}`);
  },
  getPendingHospitals: () => api.get<any[]>('/super-admin/pending-hospitals'),
  getHospitalById: (id: string) => api.get<any>(`/super-admin/hospitals/${id}`),
  createHospital: (data: any) => api.post<any>('/super-admin/hospitals', data),
  updateHospital: (id: string, data: any) => api.patch<any>(`/super-admin/hospitals/${id}`, data),
  deleteHospital: (id: string) => api.delete<any>(`/super-admin/hospitals/${id}`),
  approveHospital: (id: string) => api.post<any>(`/super-admin/hospitals/${id}/approve`, {}),
  rejectHospital: (id: string, reason?: string) => api.post<any>(`/super-admin/hospitals/${id}/reject`, { reason }),
  toggleHospitalStatus: (id: string) => api.patch<any>(`/super-admin/hospitals/${id}/status`, {}),
  createHospitalAdmin: (hospitalId: string, data: any) =>
    api.post<any>(`/super-admin/hospitals/${hospitalId}/admin`, data),
  getAllDoctors: (params?: { search?: string; hospitalId?: string; departmentId?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.hospitalId) query.append('hospitalId', params.hospitalId);
    if (params?.departmentId) query.append('departmentId', params.departmentId);
    const qs = query.toString();
    return api.get<any[]>(`/super-admin/doctors${qs ? `?${qs}` : ''}`);
  },
  getAllAppointments: (params?: { date?: string; status?: string; hospitalId?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.date) query.append('date', params.date);
    if (params?.status) query.append('status', params.status);
    if (params?.hospitalId) query.append('hospitalId', params.hospitalId);
    if (params?.limit) query.append('limit', String(params.limit));
    const qs = query.toString();
    return api.get<any[]>(`/super-admin/appointments${qs ? `?${qs}` : ''}`);
  },
  getAllUsers: () => api.get<any[]>('/super-admin/users'),
  getAuditLogs: (limit?: number) => api.get<any[]>(`/super-admin/audit-logs${limit ? `?limit=${limit}` : ''}`),

  // Lab Accreditations & Approvals
  getAllLabs: (status?: string) => api.get<any[]>(`/super-admin/labs${status ? `?status=${status}` : ''}`),
  getPendingLabs: () => api.get<any[]>('/super-admin/labs?status=PENDING'),
  approveLab: (id: string) => api.patch<any>(`/super-admin/labs/${id}/approve`, {}),
  rejectLab: (id: string, reason?: string) => api.patch<any>(`/super-admin/labs/${id}/reject`, { reason }),

  // OP / Booking Analytics
  getOpAnalytics: (filters: {
    startDate?: string;
    endDate?: string;
    date?: string;
    hospitalId?: string;
    doctorId?: string;
    status?: string;
    bookingType?: string;
  } = {}) => {
    const query = new URLSearchParams();
    if (filters.startDate) query.append('startDate', filters.startDate);
    if (filters.endDate) query.append('endDate', filters.endDate);
    if (filters.date) query.append('date', filters.date);
    if (filters.hospitalId) query.append('hospitalId', filters.hospitalId);
    if (filters.doctorId) query.append('doctorId', filters.doctorId);
    if (filters.status) query.append('status', filters.status);
    if (filters.bookingType) query.append('bookingType', filters.bookingType);
    const qs = query.toString();
    return api.get<any>(`/super-admin/analytics/op${qs ? `?${qs}` : ''}`);
  },

  exportBookingsExcel: async (filters: {
    startDate?: string;
    endDate?: string;
    date?: string;
    hospitalId?: string;
    doctorId?: string;
    status?: string;
    bookingType?: string;
  } = {}) => {
    const query = new URLSearchParams();
    if (filters.startDate) query.append('startDate', filters.startDate);
    if (filters.endDate) query.append('endDate', filters.endDate);
    if (filters.date) query.append('date', filters.date);
    if (filters.hospitalId) query.append('hospitalId', filters.hospitalId);
    if (filters.doctorId) query.append('doctorId', filters.doctorId);
    if (filters.status) query.append('status', filters.status);
    if (filters.bookingType) query.append('bookingType', filters.bookingType);
    const qs = query.toString();
    const token =
      localStorage.getItem('rocketwheel_access_token') ||
      localStorage.getItem('medipulse_access_token') ||
      localStorage.getItem('token');

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${getApiBaseUrl()}/super-admin/export/excel${qs ? `?${qs}` : ''}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error(`Failed to export Excel report (${res.status})`);
    }
    return res.blob();
  },

  getExportExcelUrl: (filters: {
    startDate?: string;
    endDate?: string;
    date?: string;
    hospitalId?: string;
    doctorId?: string;
    status?: string;
    bookingType?: string;
  } = {}) => {
    const query = new URLSearchParams();
    if (filters.startDate) query.append('startDate', filters.startDate);
    if (filters.endDate) query.append('endDate', filters.endDate);
    if (filters.date) query.append('date', filters.date);
    if (filters.hospitalId) query.append('hospitalId', filters.hospitalId);
    if (filters.doctorId) query.append('doctorId', filters.doctorId);
    if (filters.status) query.append('status', filters.status);
    if (filters.bookingType) query.append('bookingType', filters.bookingType);
    const qs = query.toString();
    return `${getApiBaseUrl()}/super-admin/export/excel${qs ? `?${qs}` : ''}`;
  },

  // Platform Fee Management & Revenue
  getPlatformFeeConfigs: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return api.get<HospitalPlatformFeeConfigItem[]>(`/super-admin/platform-fees/hospitals${qs}`);
  },
  getHospitalPlatformFee: (hospitalId: string) =>
    api.get<HospitalPlatformFee>(`/super-admin/platform-fees/hospitals/${hospitalId}`),
  updateHospitalPlatformFee: (
    hospitalId: string,
    data: { feeType: 'FIXED' | 'PERCENTAGE'; feeValue: number; isEnabled: boolean }
  ) => api.patch<HospitalPlatformFee>(`/super-admin/platform-fees/hospitals/${hospitalId}`, data),
  getPlatformFeeReports: (filters: { startDate?: string; endDate?: string; hospitalId?: string } = {}) => {
    const query = new URLSearchParams();
    if (filters.startDate) query.append('startDate', filters.startDate);
    if (filters.endDate) query.append('endDate', filters.endDate);
    if (filters.hospitalId) query.append('hospitalId', filters.hospitalId);
    const qs = query.toString();
    return api.get<PlatformFeeRevenueReport>(`/super-admin/platform-fees/reports${qs ? `?${qs}` : ''}`);
  },
  exportPlatformFeeExcel: async (filters: { startDate?: string; endDate?: string; hospitalId?: string } = {}) => {
    const query = new URLSearchParams();
    if (filters.startDate) query.append('startDate', filters.startDate);
    if (filters.endDate) query.append('endDate', filters.endDate);
    if (filters.hospitalId) query.append('hospitalId', filters.hospitalId);
    const qs = query.toString();
    const token =
      localStorage.getItem('rocketwheel_access_token') ||
      localStorage.getItem('medipulse_access_token') ||
      localStorage.getItem('token');

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${getApiBaseUrl()}/super-admin/platform-fees/export/excel${qs ? `?${qs}` : ''}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error(`Failed to export Platform Fee Excel report (${res.status})`);
    }
    return res.blob();
  },

  // Department Management & Images
  getDepartments: (params?: { search?: string; hospitalId?: string; distinct?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.hospitalId) query.append('hospitalId', params.hospitalId);
    if (params?.distinct) query.append('distinct', 'true');
    const qs = query.toString();
    return api.get<Department[]>(`/super-admin/departments${qs ? `?${qs}` : ''}`);
  },
  uploadDepartmentImage: (data: { departmentId?: string; slug?: string; fileData: string; applyToAllMatching?: boolean }) =>
    api.post<{ url: string; slug?: string; departmentId?: string; updatedCount: number }>(
      '/super-admin/departments/upload-image',
      data
    ),
  removeDepartmentImage: (departmentId?: string, slug?: string, applyToAllMatching = true) => {
    if (slug && !departmentId) {
      return api.delete<any>(`/super-admin/departments/slug/${slug}/image`);
    }
    return api.delete<any>(`/super-admin/departments/${departmentId}/image`, {
      slug,
      applyToAllMatching,
    });
  },

  // Priority Management (Departments, Hospitals, Labs)
  getPriorities: (category: 'departments' | 'hospitals' | 'labs', search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return api.get<any[]>(`/super-admin/priorities/${category}${qs}`);
  },

  updatePriorities: (
    category: 'departments' | 'hospitals' | 'labs',
    items: Array<{ id?: string; slug?: string; priority: number }>
  ) => api.put<{ updatedCount: number; message: string }>(`/super-admin/priorities/${category}`, { items }),

  // Coupon Management & Redemption Analytics
  getCouponAnalytics: () => api.get<CouponAnalytics>('/super-admin/coupons/analytics'),
  generateCouponCode: (prefix = 'MED') =>
    api.get<{ code: string }>(`/super-admin/coupons/generate-code?prefix=${encodeURIComponent(prefix)}`),
  searchCouponCustomers: (search?: string) =>
    api.get<Array<{ customerName: string; mobileNumber: string; email: string; hospitalName?: string }>>(
      `/super-admin/coupons/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`
    ),
  getCoupons: (params?: { search?: string; status?: string; targetType?: string; applicableTo?: string }) => {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.targetType) query.append('targetType', params.targetType);
    if (params?.applicableTo) query.append('applicableTo', params.applicableTo);
    const qs = query.toString();
    return api.get<Coupon[]>(`/super-admin/coupons${qs ? `?${qs}` : ''}`);
  },
  getCouponById: (id: string) => api.get<Coupon>(`/super-admin/coupons/${id}`),
  createCoupon: (data: any) => api.post<Coupon>('/super-admin/coupons', data),
  updateCoupon: (id: string, data: any) => api.patch<Coupon>(`/super-admin/coupons/${id}`, data),
  toggleCouponStatus: (id: string, isActive?: boolean) =>
    api.patch<Coupon>(`/super-admin/coupons/${id}/status`, { isActive }),
  deleteCoupon: (id: string) => api.delete<{ deleted: boolean; code: string }>(`/super-admin/coupons/${id}`),
  getCouponRedemptions: (params?: {
    couponId?: string;
    couponCode?: string;
    bookingType?: string;
    status?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.couponId) query.append('couponId', params.couponId);
    if (params?.couponCode) query.append('couponCode', params.couponCode);
    if (params?.bookingType) query.append('bookingType', params.bookingType);
    if (params?.status) query.append('status', params.status);
    if (params?.search) query.append('search', params.search);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    const qs = query.toString();
    return api.get<{
      summary: {
        totalRecords: number;
        appliedCount: number;
        totalDiscountProvided: number;
        totalOriginalAmount: number;
        totalPlatformFees: number;
        totalFinalPayable: number;
      };
      redemptions: CouponRedemption[];
    }>(`/super-admin/coupons/redemptions${qs ? `?${qs}` : ''}`);
  },
};
