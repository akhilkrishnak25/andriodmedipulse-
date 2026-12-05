import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  TicketPercent,
  Plus,
  Search,
  Edit3,
  Trash2,
  Power,
  Sparkles,
  History,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Users,
  Building2,
  UserPlus,
  Layers,
  X,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { superAdminApi } from '../../api/superAdmin.api';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/Toast';
import {
  Coupon,
  CouponApplicableTo,
  CouponCustomerTarget,
  CouponDiscountType,
  CouponTargetType,
} from '../../types';

function toLocalDateTimeInput(isoStr?: string | Date | null): string {
  const d = isoStr ? new Date(isoStr) : new Date();
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const SuperAdminCouponManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [subTab, setSubTab] = useState<'coupons' | 'redemptions'>('coupons');

  // List filters
  const [couponSearch, setCouponSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [targetFilter, setTargetFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL');

  // Redemption filters
  const [redemptionSearch, setRedemptionSearch] = useState('');
  const [redemptionCouponId, setRedemptionCouponId] = useState('');
  const [redemptionBookingType, setRedemptionBookingType] = useState('ALL');
  const [redemptionStatus, setRedemptionStatus] = useState('ALL');
  const [redemptionStartDate, setRedemptionStartDate] = useState('');
  const [redemptionEndDate, setRedemptionEndDate] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  // Coupon Form State
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('15');
  const [minBookingAmount, setMinBookingAmount] = useState('0');
  const [maxDiscountAmount, setMaxDiscountAmount] = useState('');
  const [targetType, setTargetType] = useState<CouponTargetType>('ALL_CUSTOMERS');
  const [applicableTo, setApplicableTo] = useState<CouponApplicableTo>('BOTH');
  const [startDate, setStartDate] = useState(() => toLocalDateTimeInput(new Date()));
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    d.setHours(23, 59, 0, 0);
    return toLocalDateTimeInput(d);
  });
  const [totalUsageLimit, setTotalUsageLimit] = useState('');
  const [perCustomerLimit, setPerCustomerLimit] = useState('1');
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Target Hospitals selection
  const [selectedHospitalIds, setSelectedHospitalIds] = useState<string[]>([]);
  const [hospitalSearch, setHospitalSearch] = useState('');

  // Specific Customers selection
  const [selectedCustomers, setSelectedCustomers] = useState<CouponCustomerTarget[]>([]);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [manualCustName, setManualCustName] = useState('');
  const [manualCustMobile, setManualCustMobile] = useState('');
  const [manualCustEmail, setManualCustEmail] = useState('');
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);

  // Queries
  const { data: analytics } = useQuery({
    queryKey: ['super-admin-coupon-analytics'],
    queryFn: () => superAdminApi.getCouponAnalytics(),
  });

  const { data: coupons = [], isLoading: couponsLoading } = useQuery({
    queryKey: ['super-admin-coupons', couponSearch, statusFilter, targetFilter, scopeFilter],
    queryFn: () =>
      superAdminApi.getCoupons({
        search: couponSearch || undefined,
        status: statusFilter,
        targetType: targetFilter,
        applicableTo: scopeFilter,
      }),
  });

  const { data: hospitals = [] } = useQuery({
    queryKey: ['super-admin-hospitals-for-coupons'],
    queryFn: () => superAdminApi.getHospitals(),
    enabled: isModalOpen && targetType === 'SELECTED_HOSPITALS',
  });

  const { data: customerCandidates = [] } = useQuery({
    queryKey: ['super-admin-coupon-customers', customerSearchQuery],
    queryFn: () => superAdminApi.searchCouponCustomers(customerSearchQuery),
    enabled: isModalOpen && targetType === 'SPECIFIC_CUSTOMERS',
  });

  const { data: redemptionHistory, isLoading: redemptionsLoading } = useQuery({
    queryKey: [
      'super-admin-coupon-redemptions',
      redemptionCouponId,
      redemptionBookingType,
      redemptionStatus,
      redemptionSearch,
      redemptionStartDate,
      redemptionEndDate,
    ],
    queryFn: () =>
      superAdminApi.getCouponRedemptions({
        couponId: redemptionCouponId || undefined,
        bookingType: redemptionBookingType,
        status: redemptionStatus,
        search: redemptionSearch || undefined,
        startDate: redemptionStartDate || undefined,
        endDate: redemptionEndDate || undefined,
      }),
    enabled: subTab === 'redemptions',
  });

  const invalidateAllCouponQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['super-admin-coupon-analytics'] });
    queryClient.invalidateQueries({ queryKey: ['super-admin-coupons'] });
    queryClient.invalidateQueries({ queryKey: ['super-admin-coupon-redemptions'] });
    queryClient.invalidateQueries({ queryKey: ['available-coupons'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload: any) => superAdminApi.createCoupon(payload),
    onSuccess: (created) => {
      invalidateAllCouponQueries();
      toast.success('Coupon Created', `Coupon "${created.code}" is now configured.`);
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      toast.error('Creation Failed', err.message || 'Could not create coupon');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => superAdminApi.updateCoupon(id, data),
    onSuccess: (updated) => {
      invalidateAllCouponQueries();
      toast.success('Coupon Updated', `Coupon "${updated.code}" saved successfully.`);
      setIsModalOpen(false);
    },
    onError: (err: any) => {
      toast.error('Update Failed', err.message || 'Could not update coupon');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      superAdminApi.toggleCouponStatus(id, isActive),
    onSuccess: (updated) => {
      invalidateAllCouponQueries();
      toast.success(
        updated.isActive ? 'Coupon Activated' : 'Coupon Deactivated',
        `"${updated.code}" is now ${updated.isActive ? 'active' : 'inactive'}.`
      );
    },
    onError: (err: any) => {
      toast.error('Status Update Failed', err.message || 'Could not toggle coupon');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => superAdminApi.deleteCoupon(id),
    onSuccess: (res) => {
      invalidateAllCouponQueries();
      toast.success('Coupon Deleted', `Coupon "${res.code}" removed (redemption audit history preserved).`);
    },
    onError: (err: any) => {
      toast.error('Delete Failed', err.message || 'Could not delete coupon');
    },
  });

  const openCreateModal = () => {
    setEditingCoupon(null);
    setCode('');
    setDescription('');
    setDiscountType('PERCENTAGE');
    setDiscountValue('15');
    setMinBookingAmount('0');
    setMaxDiscountAmount('');
    setTargetType('ALL_CUSTOMERS');
    setApplicableTo('BOTH');
    const now = new Date();
    const exp = new Date();
    exp.setDate(exp.getDate() + 30);
    exp.setHours(23, 59, 0, 0);
    setStartDate(toLocalDateTimeInput(now));
    setExpiryDate(toLocalDateTimeInput(exp));
    setTotalUsageLimit('');
    setPerCustomerLimit('1');
    setAllowMultiple(false);
    setIsActive(true);
    setSelectedHospitalIds([]);
    setSelectedCustomers([]);
    setHospitalSearch('');
    setCustomerSearchQuery('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: Coupon) => {
    setEditingCoupon(c);
    setCode(c.code);
    setDescription(c.description || '');
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinBookingAmount(String(c.minBookingAmount ?? 0));
    setMaxDiscountAmount(c.maxDiscountAmount != null ? String(c.maxDiscountAmount) : '');
    setTargetType(c.targetType);
    setApplicableTo(c.applicableTo);
    setStartDate(toLocalDateTimeInput(c.startDate));
    setExpiryDate(toLocalDateTimeInput(c.expiryDate));
    setTotalUsageLimit(c.totalUsageLimit != null ? String(c.totalUsageLimit) : '');
    setPerCustomerLimit(c.perCustomerLimit != null ? String(c.perCustomerLimit) : '');
    setAllowMultiple(Boolean(c.allowMultiple));
    setIsActive(Boolean(c.isActive));
    setSelectedHospitalIds((c.targetHospitals || []).map((h) => h.hospitalId));
    setSelectedCustomers(
      (c.targetCustomers || []).map((tc) => ({
        mobileNumber: tc.mobileNumber || '',
        email: tc.email || '',
        customerName: tc.customerName || '',
      }))
    );
    setHospitalSearch('');
    setCustomerSearchQuery('');
    setIsModalOpen(true);
  };

  const handleGenerateCode = async () => {
    try {
      setIsGeneratingCode(true);
      const prefix =
        targetType === 'NEW_CUSTOMERS'
          ? 'WELCOME'
          : applicableTo === 'LAB_TESTS'
          ? 'LAB'
          : 'MED';
      const res = await superAdminApi.generateCouponCode(prefix);
      setCode(res.code);
    } catch (err: any) {
      toast.error('Generator Failed', err.message || 'Could not generate unique code');
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleAddManualCustomer = () => {
    const mob = manualCustMobile.replace(/\D/g, '').slice(-10);
    const em = manualCustEmail.trim().toLowerCase();
    if (!mob && !em) {
      toast.error('Customer Details Required', 'Enter either a 10-digit mobile number or an email address.');
      return;
    }
    const duplicate = selectedCustomers.some(
      (c) => (mob && c.mobileNumber === mob) || (em && c.email?.toLowerCase() === em)
    );
    if (duplicate) {
      toast.error('Already Added', 'This customer is already in the target list.');
      return;
    }
    setSelectedCustomers((prev) => [
      ...prev,
      {
        customerName: manualCustName.trim() || undefined,
        mobileNumber: mob || undefined,
        email: em || undefined,
      },
    ]);
    setManualCustName('');
    setManualCustMobile('');
    setManualCustEmail('');
  };

  const handleAddCandidateCustomer = (cand: {
    customerName: string;
    mobileNumber: string;
    email: string;
  }) => {
    const duplicate = selectedCustomers.some(
      (c) =>
        (cand.mobileNumber && c.mobileNumber === cand.mobileNumber) ||
        (cand.email && c.email?.toLowerCase() === cand.email.toLowerCase())
    );
    if (duplicate) return;
    setSelectedCustomers((prev) => [...prev, cand]);
  };

  const handleSaveCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || code.trim().length < 3) {
      toast.error('Invalid Code', 'Coupon code must be at least 3 characters.');
      return;
    }
    const numVal = Number(discountValue);
    if (isNaN(numVal) || numVal <= 0) {
      toast.error('Invalid Discount', 'Discount value must be greater than 0.');
      return;
    }
    if (discountType === 'PERCENTAGE' && numVal > 100) {
      toast.error('Invalid Percentage', 'Percentage discount cannot exceed 100%.');
      return;
    }
    if (targetType === 'SELECTED_HOSPITALS' && selectedHospitalIds.length === 0) {
      toast.error('Select Hospitals', 'Choose at least one hospital for this coupon.');
      return;
    }
    if (targetType === 'SPECIFIC_CUSTOMERS' && selectedCustomers.length === 0) {
      toast.error('Add Customers', 'Add at least one customer mobile number or email.');
      return;
    }

    const payload = {
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discountType,
      discountValue: numVal,
      minBookingAmount: Number(minBookingAmount || 0),
      maxDiscountAmount: maxDiscountAmount.trim() ? Number(maxDiscountAmount) : null,
      targetType,
      applicableTo,
      startDate: new Date(startDate).toISOString(),
      expiryDate: new Date(expiryDate).toISOString(),
      totalUsageLimit: totalUsageLimit.trim() ? Number(totalUsageLimit) : null,
      perCustomerLimit: perCustomerLimit.trim() ? Number(perCustomerLimit) : null,
      allowMultiple,
      isActive,
      hospitalIds: targetType === 'SELECTED_HOSPITALS' ? selectedHospitalIds : [],
      customers: targetType === 'SPECIFIC_CUSTOMERS' ? selectedCustomers : [],
    };

    if (editingCoupon) {
      updateMutation.mutate({ id: editingCoupon.id, data: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredHospitalsForModal = useMemo(() => {
    if (!hospitalSearch.trim()) return hospitals;
    const q = hospitalSearch.toLowerCase();
    return hospitals.filter(
      (h: any) =>
        h.name?.toLowerCase().includes(q) ||
        h.city?.toLowerCase().includes(q) ||
        h.code?.toLowerCase().includes(q)
    );
  }, [hospitals, hospitalSearch]);

  const targetBadgeLabel = (target: CouponTargetType) => {
    switch (target) {
      case 'ALL_CUSTOMERS':
        return 'All Customers';
      case 'NEW_CUSTOMERS':
        return 'New Customers Only';
      case 'SELECTED_HOSPITALS':
        return 'Selected Hospitals';
      case 'SPECIFIC_CUSTOMERS':
        return 'Specific Customers';
      default:
        return target;
    }
  };

  const scopeBadgeLabel = (scope: CouponApplicableTo) => {
    switch (scope) {
      case 'BOTH':
        return 'OPD & Labs';
      case 'APPOINTMENTS':
        return 'OPD Only';
      case 'LAB_TESTS':
        return 'Lab Tests Only';
      default:
        return scope;
    }
  };

  return (
    <div className="space-y-6">
      {/* ANALYTICS KPI DASHBOARD */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 rounded-2xl border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Coupons
            </span>
            <div className="w-9 h-9 rounded-xl bg-royal-50 text-royal-600 flex items-center justify-center">
              <TicketPercent className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {analytics?.totalCoupons ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {analytics?.inactiveCoupons ?? 0} inactive • {analytics?.expiredCoupons ?? 0} expired
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Coupons
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 mt-2">
            {analytics?.activeCoupons ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Currently live & valid for customers
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Redemptions
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-purple-700 mt-2">
            {analytics?.totalRedemptions ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            OPD: {analytics?.appointmentRedemptions ?? 0} • Labs: {analytics?.labRedemptions ?? 0}
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Discount Provided
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-600 mt-2">
            ₹{(analytics?.totalDiscountProvided ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            OPD: ₹{(analytics?.appointmentDiscountProvided ?? 0).toFixed(0)} • Labs: ₹{(analytics?.labDiscountProvided ?? 0).toFixed(0)}
          </p>
        </Card>
      </div>

      {/* HEADER & SUB-TAB NAVIGATION */}
      <Card className="rounded-2xl border-slate-200 shadow-sm overflow-hidden">
        <CardHeader className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-5 h-5 text-royal-600" />
              Platform Coupons, Promotions & Redemption Oversight
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Super Admin exclusively controls all coupon campaigns. Discounts apply separately from hospital platform commissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setSubTab('coupons')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  subTab === 'coupons' ? 'bg-white text-royal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <TicketPercent className="w-3.5 h-3.5" />
                Coupons ({coupons.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('redemptions')}
                className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  subTab === 'redemptions' ? 'bg-white text-royal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Redemption History
              </button>
            </div>

            <Button
              size="sm"
              onClick={openCreateModal}
              className="bg-royal-600 hover:bg-royal-700 text-white font-bold text-xs"
            >
              <Plus className="w-4 h-4 mr-1" /> Create Coupon
            </Button>
          </div>
        </CardHeader>

        {/* SUB-TAB 1: COUPONS REGISTRY */}
        {subTab === 'coupons' && (
          <CardContent className="p-5 space-y-4">
            {/* Search & Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by coupon code or description..."
                  value={couponSearch}
                  onChange={(e) => setCouponSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-500"
                />
                {couponSearch && (
                  <button
                    type="button"
                    onClick={() => setCouponSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active Now</option>
                <option value="INACTIVE">Deactivated</option>
                <option value="EXPIRED">Expired</option>
                <option value="UPCOMING">Scheduled / Upcoming</option>
              </select>

              <select
                value={targetFilter}
                onChange={(e) => setTargetFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="ALL">All Target Audiences</option>
                <option value="ALL_CUSTOMERS">All Customers</option>
                <option value="NEW_CUSTOMERS">New Customers Only</option>
                <option value="SELECTED_HOSPITALS">Selected Hospitals</option>
                <option value="SPECIFIC_CUSTOMERS">Specific Customers</option>
              </select>

              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="ALL">All Booking Types</option>
                <option value="BOTH">Appointments & Labs</option>
                <option value="APPOINTMENTS">OPD Appointments Only</option>
                <option value="LAB_TESTS">Lab Tests Only</option>
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Coupon Code</th>
                    <th className="px-4 py-3">Discount & Rules</th>
                    <th className="px-4 py-3">Audience & Scope</th>
                    <th className="px-4 py-3">Validity Window</th>
                    <th className="px-4 py-3">Usage & Savings</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {couponsLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-slate-400">
                        Loading platform coupons...
                      </td>
                    </tr>
                  ) : coupons.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        <TicketPercent className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        No coupons found. Click "Create Coupon" to launch your first offer.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((c) => {
                      const status = c.computedStatus || (c.isActive ? 'ACTIVE' : 'INACTIVE');
                      return (
                        <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-4 py-3.5 align-top">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-black text-royal-700 bg-royal-50 border border-royal-200 px-2.5 py-1 rounded-lg">
                                {c.code}
                              </span>
                              {c.allowMultiple && (
                                <span
                                  className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.5 rounded"
                                  title="Can be combined with other stackable coupons"
                                >
                                  Stackable
                                </span>
                              )}
                            </div>
                            {c.description && (
                              <div className="text-[11px] text-slate-500 mt-1 max-w-[210px] line-clamp-2">
                                {c.description}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top space-y-1">
                            <div className="font-extrabold text-slate-900 text-sm">
                              {c.discountType === 'PERCENTAGE'
                                ? `${c.discountValue}% OFF`
                                : `₹${c.discountValue} FLAT OFF`}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Min booking: <strong>₹{c.minBookingAmount || 0}</strong>
                            </div>
                            {c.maxDiscountAmount != null && (
                              <div className="text-[11px] text-emerald-700 font-semibold">
                                Max cap: ₹{c.maxDiscountAmount}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3.5 align-top space-y-1.5">
                            <div>
                              <Badge variant="outline" className="text-[10px] font-bold">
                                {targetBadgeLabel(c.targetType)}
                                {c.targetType === 'SELECTED_HOSPITALS' &&
                                  ` (${c.targetHospitals?.length || 0})`}
                                {c.targetType === 'SPECIFIC_CUSTOMERS' &&
                                  ` (${c.targetCustomers?.length || 0})`}
                              </Badge>
                            </div>
                            <div className="text-[11px] text-slate-600 font-semibold">
                              Scope: {scopeBadgeLabel(c.applicableTo)}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top text-[11px] space-y-1">
                            <div>
                              <span className="text-slate-400">From:</span>{' '}
                              <span className="font-semibold text-slate-700">
                                {new Date(c.startDate).toLocaleDateString('en-IN')}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400">Expires:</span>{' '}
                              <span className="font-semibold text-slate-900">
                                {new Date(c.expiryDate).toLocaleDateString('en-IN')}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top text-[11px] space-y-1">
                            <div className="font-bold text-slate-900">
                              {c.usedCount} / {c.totalUsageLimit != null ? c.totalUsageLimit : '∞'} used
                            </div>
                            <div className="text-slate-500">
                              Per customer: {c.perCustomerLimit != null ? c.perCustomerLimit : 'Unlimited'}
                            </div>
                            <div className="text-emerald-700 font-bold">
                              ₹{(c.totalDiscountGiven ?? 0).toFixed(0)} discounted
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-top">
                            <Badge
                              variant={
                                status === 'ACTIVE'
                                  ? 'success'
                                  : status === 'INACTIVE'
                                  ? 'default'
                                  : status === 'UPCOMING'
                                  ? 'warning'
                                  : 'danger'
                              }
                              className="text-[10px]"
                            >
                              {status}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5 align-top text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setRedemptionCouponId(c.id);
                                  setSubTab('redemptions');
                                }}
                                title="View Redemption History"
                                className="p-1.5 rounded-lg text-purple-600 hover:bg-purple-50 border border-purple-200"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(c)}
                                title="Edit Coupon"
                                className="p-1.5 rounded-lg text-royal-600 hover:bg-royal-50 border border-royal-200"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleStatusMutation.mutate({ id: c.id, isActive: !c.isActive })
                                }
                                title={c.isActive ? 'Deactivate Coupon' : 'Activate Coupon'}
                                className={`p-1.5 rounded-lg border ${
                                  c.isActive
                                    ? 'text-amber-600 hover:bg-amber-50 border-amber-200'
                                    : 'text-emerald-600 hover:bg-emerald-50 border-emerald-200'
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      `Delete coupon "${c.code}"? Past redemption audit history will still be preserved.`
                                    )
                                  ) {
                                    deleteMutation.mutate(c.id);
                                  }
                                }}
                                title="Delete Coupon"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        )}

        {/* SUB-TAB 2: REDEMPTION & TRANSACTION HISTORY */}
        {subTab === 'redemptions' && (
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search customer, mobile, code, booking #..."
                  value={redemptionSearch}
                  onChange={(e) => setRedemptionSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-500"
                />
                {redemptionSearch && (
                  <button
                    type="button"
                    onClick={() => setRedemptionSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={redemptionCouponId}
                onChange={(e) => setRedemptionCouponId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="">All Coupons</option>
                {coupons.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </select>

              <select
                value={redemptionBookingType}
                onChange={(e) => setRedemptionBookingType(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="ALL">All Types</option>
                <option value="APPOINTMENT">Hospital Appointments</option>
                <option value="LAB_TEST">Lab Bookings</option>
              </select>

              <select
                value={redemptionStatus}
                onChange={(e) => setRedemptionStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="APPLIED">APPLIED</option>
                <option value="PENDING">PENDING</option>
                <option value="REVERSED">REVERSED</option>
              </select>

              <input
                type="date"
                value={redemptionStartDate}
                onChange={(e) => setRedemptionStartDate(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700"
                title="From Date"
              />
              <input
                type="date"
                value={redemptionEndDate}
                onChange={(e) => setRedemptionEndDate(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700"
                title="To Date"
              />

              {(redemptionCouponId ||
                redemptionSearch ||
                redemptionBookingType !== 'ALL' ||
                redemptionStatus !== 'ALL' ||
                redemptionStartDate ||
                redemptionEndDate) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setRedemptionCouponId('');
                    setRedemptionSearch('');
                    setRedemptionBookingType('ALL');
                    setRedemptionStatus('ALL');
                    setRedemptionStartDate('');
                    setRedemptionEndDate('');
                  }}
                  className="text-xs text-rose-600"
                >
                  Reset
                </Button>
              )}
            </div>

            {/* Summary Strip */}
            {redemptionHistory?.summary && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block">Verified Redemptions</span>
                  <strong className="text-base font-black text-slate-900">
                    {redemptionHistory.summary.appliedCount}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">Original Volume</span>
                  <strong className="text-base font-black text-slate-900">
                    ₹{redemptionHistory.summary.totalOriginalAmount.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">Total Discount Given</span>
                  <strong className="text-base font-black text-emerald-700">
                    -₹{redemptionHistory.summary.totalDiscountProvided.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">Platform Commissions</span>
                  <strong className="text-base font-black text-indigo-700">
                    ₹{redemptionHistory.summary.totalPlatformFees.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">Final Net Payable</span>
                  <strong className="text-base font-black text-royal-700">
                    ₹{redemptionHistory.summary.totalFinalPayable.toFixed(2)}
                  </strong>
                </div>
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date & Ref</th>
                    <th className="px-4 py-3">Coupon</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Facility</th>
                    <th className="px-4 py-3 text-right">Original</th>
                    <th className="px-4 py-3 text-right">Discount</th>
                    <th className="px-4 py-3 text-right">Platform Fee</th>
                    <th className="px-4 py-3 text-right">Final Paid</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {redemptionsLoading ? (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-slate-400">
                        Loading redemption transaction history...
                      </td>
                    </tr>
                  ) : (redemptionHistory?.redemptions || []).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="text-center py-12 text-slate-400">
                        <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        No coupon redemption transactions recorded matching these filters.
                      </td>
                    </tr>
                  ) : (
                    (redemptionHistory?.redemptions || []).map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-slate-900">
                            {r.appointment?.appointmentNumber || r.labRequest?.requestNumber || '--'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(r.redeemedAt).toLocaleString('en-IN')}
                          </div>
                          <Badge
                            variant={r.bookingType === 'APPOINTMENT' ? 'default' : 'purple'}
                            className="text-[9px] mt-1"
                          >
                            {r.bookingType === 'APPOINTMENT' ? 'OPD Appointment' : 'Lab Booking'}
                          </Badge>
                        </td>

                        <td className="px-4 py-3">
                          <span className="font-mono font-black text-royal-700 bg-royal-50 px-2 py-0.5 rounded border border-royal-200">
                            {r.couponCode}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{r.customerName}</div>
                          <div className="text-[11px] text-slate-500">{r.customerMobile}</div>
                          {r.customerEmail && (
                            <div className="text-[10px] text-slate-400">{r.customerEmail}</div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-[11px]">
                          {r.hospital?.name || r.lab?.name || 'Network Facility'}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold">
                          ₹{r.originalAmount.toFixed(2)}
                        </td>

                        <td className="px-4 py-3 text-right font-extrabold text-emerald-700">
                          -₹{r.discountAmount.toFixed(2)}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold text-indigo-700">
                          ₹{r.platformFee.toFixed(2)}
                        </td>

                        <td className="px-4 py-3 text-right font-black text-slate-900">
                          ₹{r.finalPayableAmount.toFixed(2)}
                        </td>

                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              r.status === 'APPLIED'
                                ? 'success'
                                : r.status === 'PENDING'
                                ? 'warning'
                                : 'danger'
                            }
                            className="text-[10px]"
                          >
                            {r.status}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        )}
      </Card>

      {/* CREATE / EDIT COUPON MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create New Promotional Coupon'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveCoupon} className="space-y-4 text-xs">
          {/* Code + Generator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Coupon Code <span className="text-rose-500">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SAVE20 or HEALTH100"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-royal-500"
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateCode}
                  isLoading={isGeneratingCode}
                  className="shrink-0 font-bold text-royal-700 border-royal-300 bg-royal-50 hover:bg-royal-100"
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1" /> Generate
                </Button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Applicable Services
              </label>
              <select
                value={applicableTo}
                onChange={(e) => setApplicableTo(e.target.value as CouponApplicableTo)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="BOTH">Both Hospital Appointments & Lab Bookings</option>
                <option value="APPOINTMENTS">Hospital Appointments Only</option>
                <option value="LAB_TESTS">Diagnostic Lab Bookings Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Description / Offer Subtitle</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Flat 20% off on your consultation or diagnostic lab tests"
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>

          {/* Discount Configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (₹)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {discountType === 'PERCENTAGE' ? 'Discount (%) *' : 'Discount Amount (₹) *'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={discountType === 'PERCENTAGE' ? '100' : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Min Booking (₹)</label>
              <input
                type="number"
                step="1"
                min="0"
                value={minBookingAmount}
                onChange={(e) => setMinBookingAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Max Discount Cap (₹)</label>
              <input
                type="number"
                step="1"
                min="1"
                value={maxDiscountAmount}
                onChange={(e) => setMaxDiscountAmount(e.target.value)}
                placeholder="No Limit"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
              />
            </div>
          </div>

          {/* Dates & Usage Limits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Start Date & Time *</label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Expiry Date & Time *</label>
              <input
                type="datetime-local"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Total Usage Limit</label>
              <input
                type="number"
                min="1"
                value={totalUsageLimit}
                onChange={(e) => setTotalUsageLimit(e.target.value)}
                placeholder="Unlimited"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Per-Customer Limit</label>
              <input
                type="number"
                min="1"
                value={perCustomerLimit}
                onChange={(e) => setPerCustomerLimit(e.target.value)}
                placeholder="Unlimited"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* Target Audience Assignment */}
          <div className="space-y-3 border border-slate-200 rounded-2xl p-4 bg-slate-50/60">
            <div>
              <label className="block font-bold text-slate-800 mb-2">Assign Coupon To</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'ALL_CUSTOMERS', label: 'All Customers' },
                    { id: 'NEW_CUSTOMERS', label: 'New Customers Only' },
                    { id: 'SELECTED_HOSPITALS', label: 'Selected Hospitals' },
                    { id: 'SPECIFIC_CUSTOMERS', label: 'Specific Customers' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetType(opt.id)}
                    className={`px-3 py-2 rounded-xl border font-bold text-[11px] transition-all ${
                      targetType === opt.id
                        ? 'bg-royal-600 text-white border-royal-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-royal-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Hospitals Picker */}
            {targetType === 'SELECTED_HOSPITALS' && (
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-700">
                    Select Eligible Hospitals ({selectedHospitalIds.length} selected)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedHospitalIds(hospitals.map((h: any) => h.id))}
                      className="text-royal-600 font-bold hover:underline"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedHospitalIds([])}
                      className="text-slate-500 font-bold hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={hospitalSearch}
                  onChange={(e) => setHospitalSearch(e.target.value)}
                  placeholder="Filter hospitals..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                />
                <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-white p-2 rounded-xl border border-slate-200">
                  {filteredHospitalsForModal.map((h: any) => {
                    const checked = selectedHospitalIds.includes(h.id);
                    return (
                      <label
                        key={h.id}
                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer border text-[11px] ${
                          checked
                            ? 'bg-royal-50 border-royal-300 text-royal-900 font-bold'
                            : 'border-transparent hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedHospitalIds((prev) =>
                              prev.includes(h.id) ? prev.filter((id) => id !== h.id) : [...prev, h.id]
                            )
                          }
                        />
                        <span className="truncate">
                          {h.name} ({h.city})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Specific Customers Picker */}
            {targetType === 'SPECIFIC_CUSTOMERS' && (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="font-bold text-slate-700">
                  Target Customers ({selectedCustomers.length} added)
                </div>

                {/* Manual Customer Entry */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    placeholder="Customer Name"
                    value={manualCustName}
                    onChange={(e) => setManualCustName(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                  <input
                    type="tel"
                    placeholder="Mobile (10 digits)"
                    value={manualCustMobile}
                    onChange={(e) => setManualCustMobile(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={manualCustEmail}
                    onChange={(e) => setManualCustEmail(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddManualCustomer}
                    className="font-bold text-royal-700 border-royal-300"
                  >
                    <UserPlus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>

                {/* Search existing patients to quick-add */}
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={customerSearchQuery}
                    onChange={(e) => setCustomerSearchQuery(e.target.value)}
                    placeholder="Or search existing patients by name, mobile, email..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white"
                  />
                  {customerCandidates.length > 0 && (
                    <div className="max-h-28 overflow-y-auto flex flex-wrap gap-1.5 p-2 bg-white rounded-xl border border-slate-200">
                      {customerCandidates.slice(0, 12).map((cand, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAddCandidateCustomer(cand)}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-royal-50 hover:text-royal-700 text-[10px] font-semibold border border-slate-200"
                        >
                          + {cand.customerName} ({cand.mobileNumber || cand.email})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected Customers Chips */}
                {selectedCustomers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCustomers.map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-royal-50 border border-royal-200 text-royal-800 text-[11px] font-bold"
                      >
                        {c.customerName ? `${c.customerName}: ` : ''}
                        {c.mobileNumber || c.email}
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCustomers((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Toggles: Stacking & Active */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-700 font-semibold">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                className="rounded border-slate-300 text-royal-600"
              />
              Allow combining with other stackable coupons
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-900 font-bold">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              Coupon Active Immediately
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createMutation.isPending || updateMutation.isPending}
              className="bg-royal-600 hover:bg-royal-700 text-white font-bold"
            >
              {editingCoupon ? 'Save Changes' : 'Create Coupon'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
