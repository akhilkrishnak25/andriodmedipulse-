import { api } from './client';
import { AvailableCoupon, CouponValidationResponse } from '../types';

export const couponsApi = {
  getAvailable: (params: {
    bookingType: 'APPOINTMENT' | 'LAB_TEST';
    hospitalId?: string;
    labId?: string;
    serviceAmount?: number;
    mobileNumber?: string;
    email?: string;
  }) => {
    const query = new URLSearchParams();
    query.append('bookingType', params.bookingType);
    if (params.hospitalId) query.append('hospitalId', params.hospitalId);
    if (params.labId) query.append('labId', params.labId);
    if (params.serviceAmount !== undefined) query.append('serviceAmount', String(params.serviceAmount));
    if (params.mobileNumber) query.append('mobileNumber', params.mobileNumber);
    if (params.email) query.append('email', params.email);
    return api.get<AvailableCoupon[]>(`/coupons/available?${query.toString()}`);
  },

  validate: (payload: {
    code?: string;
    codes?: string[];
    bookingType: 'APPOINTMENT' | 'LAB_TEST';
    hospitalId?: string | null;
    labId?: string | null;
    serviceAmount: number;
    customerMobile?: string | null;
    customerEmail?: string | null;
    alreadyAppliedCodes?: string[];
  }) => api.post<CouponValidationResponse>('/coupons/validate', payload),
};
