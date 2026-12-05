export type UserRole =
  | 'SUPER_ADMIN'
  | 'HOSPITAL_ADMIN'
  | 'HOSPITAL_SUB_ADMIN'
  | 'DOCTOR'
  | 'SUPPORT_STAFF'
  | 'LAB_TECHNICIAN'
  | 'PHARMACY_STAFF'
  | 'PATIENT';

export type UserStatus = 'ACTIVE' | 'PENDING' | 'REJECTED' | 'SUSPENDED' | 'INVITED';
export type HospitalStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'INACTIVE';
export type DoctorStatus = 'PENDING' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status?: UserStatus;
  avatarUrl?: string | null;
  lastLoginAt?: string;
  hospital?: {
    id: string;
    name: string;
    slug: string;
    code: string;
    status?: HospitalStatus;
    logoUrl?: string;
    imageUrl?: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    phone?: string;
  };
  hospitalAdmin?: {
    id: string;
    roleTitle?: string;
    hospitalId: string;
  };
  doctor?: Doctor;
  hospitalSubAdmin?: HospitalSubAdmin;
  supportStaff?: SupportStaff;
  labTechnician?: any;
  pharmacyStaff?: any;
  lab?: any;
  pharmacy?: any;
  subAdminPermissions?: string[];
}

export interface Hospital {
  id: string;
  name: string;
  slug: string;
  code: string;
  status?: HospitalStatus;
  website?: string;
  logoUrl?: string;
  imageUrl?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  emergencyContact: string;
  openingHours: string;
  about: string;
  facilities: string[];
  rating: number;
  isEmergencyAvailable: boolean;
  doctorCount: number;
  departments: Department[];
  minConsultationFee?: number;
  platformFeeConfig?: HospitalPlatformFee;
}

export interface Department {
  id: string;
  name: string;
  slug: string;
  code?: string;
  description?: string;
  icon?: string;
  imageUrl?: string | null;
  hospitalId?: string;
  hospital?: {
    id: string;
    name: string;
    code: string;
    city?: string;
    status?: string;
  };
  _count?: {
    doctors: number;
    appointments: number;
  };
  hospitalCount?: number;
  doctorCount?: number;
  appointmentCount?: number;
  departmentIds?: string[];
}

export interface Doctor {
  id: string;
  name: string;
  photoUrl?: string;
  qualification: string;
  specialization: string;
  experienceYears: number;
  consultationFee: number;
  languages: string;
  about: string;
  workingDays: string;
  status?: DoctorStatus;
  isActive: boolean;
  workingHoursStart: string;
  workingHoursEnd: string;
  slotDurationMinutes: number;
  breakStart?: string;
  breakEnd?: string;
  hospitalId: string;
  departmentId?: string | null;
  hospital?: Partial<Hospital>;
  department?: Department | null;
  assignedStaffId?: string | null;
  assignedStaff?: SupportStaff;
  reviews?: Review[];
  averageRating?: number;
  reviewCount?: number;
}

export interface Review {
  id: string;
  patientName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface TimeSlot {
  time: string;
  time24: string;
  isAvailable: boolean;
  status: 'AVAILABLE' | 'BOOKED' | 'BREAK';
}

export interface DoctorAvailability {
  date: string;
  isWorkingDay: boolean;
  doctorName?: string;
  consultationFee?: number;
  slotDurationMinutes?: number;
  totalSlots: number;
  availableCount: number;
  reason?: string;
  slots: TimeSlot[];
}

export type AppointmentStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'WAITING'
  | 'IN_CONSULTATION'
  | 'DRAFT'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type BookingType = 'ONLINE' | 'OFFLINE';

export interface Patient {
  id: string;
  patientIdNumber?: string;
  hospitalId?: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  age?: number | null;
  dateOfBirth?: string;
  gender?: string;
  address?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  _count?: {
    appointments?: number;
    prescriptions?: number;
    labRequests?: number;
    vitals?: number;
  };
}

export interface DigitalOP {
  id: string;
  opNumber: string;
  secureToken: string;
  qrData: string;
  isVerified: boolean;
  verifiedAt?: string;
  downloadCount: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amount: number;
  serviceAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  platformFee?: number;
  platformFeeType?: PlatformFeeType;
  currency: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
  paymentMethod?: string;
}

export interface MedicineCatalogItem {
  id: string;
  name: string;
  genericName?: string | null;
  category?: string | null;
  dosageForm?: string | null;
  strength?: string | null;
  defaultDosage?: string | null;
  defaultFrequency?: string | null;
  defaultDuration?: string | null;
  defaultInstructions?: string | null;
  isActive?: boolean;
}

export interface PrescriptionItem {
  id: string;
  prescriptionId: string;
  medicineId?: string | null;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string | null;
  priority: number;
  isSubstituted?: boolean;
  originalMedicine?: string | null;
  substitutionReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Prescription {
  id: string;
  appointmentId?: string;
  appointment?: Appointment;
  diagnosis: string;
  examination?: string;
  vitals?: any;
  medicines: string; // JSON string
  items?: PrescriptionItem[];
  medicinesList?: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
    priority?: number;
    isSubstituted?: boolean;
    originalMedicine?: string;
    substitutionReason?: string;
  }>;
  instructions?: string;
  followUpDate?: string;
  pharmacyStatus?: 'NONE' | 'SENT' | 'ACCEPTED' | 'PROCESSING' | 'COMPLETED';
  sentToPharmacyAt?: string;
  dispensedAt?: string;
  dispensedBy?: string;
  doctor?: Doctor;
  pharmacy?: { name: string };
  createdAt: string;
}

export interface PatientVital {
  id: string;
  hospitalId: string;
  patientId: string;
  appointmentId?: string;
  recordedBy?: string;
  recordedByName?: string;
  bpSystolic?: number;
  bpDiastolic?: number;
  bloodPressure?: string;
  pulseRate?: number;
  temperature?: number;
  spo2?: number;
  weight?: number;
  height?: number;
  notes?: string;
  createdAt: string;
}

export interface PrescriptionTemplate {
  id: string;
  doctorId: string;
  diseaseName: string;
  diagnosis?: string;
  medicines: string;
  medicinesList?: Array<{
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions?: string;
    priority?: number;
  }>;
  instructions?: string;
  createdAt: string;
}

export interface Lab {
  id: string;
  name: string;
  type: 'HOSPITAL' | 'INDEPENDENT';
  hospitalId?: string;
  hospital?: { id?: string; name: string; code?: string; city?: string };
  email: string;
  phone: string;
  address?: string;
  city?: string;
  licenseNumber?: string;
  status: 'PENDING' | 'APPROVED' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED';
  showPrices?: boolean;
  visibility?: 'PUBLIC' | 'PRIVATE';
  imageUrl?: string | null;
  testsCount?: number;
  requestsCount?: number;
  _count?: { testRequests?: number };
}

export interface LabReport {
  id: string;
  testRequestId: string;
  technicianName?: string;
  results: string;
  fileUrl?: string;
  remarks?: string;
  completedAt: string;
}

export interface LabTest {
  id: string;
  labId?: string;
  hospitalId?: string;
  name: string;
  code?: string;
  category?: string;
  description?: string;
  price: number;
  status: string;
  tatHours?: number;
  lab?: Lab;
  hospital?: Hospital;
  createdAt?: string;
  updatedAt?: string;
}

export interface LabTestRequest {
  id: string;
  requestNumber: string;
  patientId: string;
  hospitalId?: string;
  doctorId?: string;
  appointmentId?: string;
  labId?: string;
  bookingSource?: 'HOSPITAL' | 'DIRECT_PATIENT';
  paymentStatus?: 'PENDING' | 'PAID' | 'COMPLETED';
  tests: string;
  testsList?: Array<{ id?: string; name: string; code?: string; price?: number; tatHours?: number; notes?: string }>;
  clinicalNotes?: string;
  priority: 'NORMAL' | 'URGENT';
  status: string;
  preferredDate?: string;
  originalAmount?: number;
  discountAmount?: number;
  couponId?: string | null;
  couponCode?: string | null;
  totalAmount?: number;
  report?: LabReport;
  patient?: Patient;
  doctor?: Doctor;
  hospital?: Hospital;
  lab?: Lab;
  createdAt: string;
}

export interface SupportStaff {
  id: string;
  userId: string;
  user?: { name: string; email: string; phone?: string; status: string; lastLoginAt?: string };
  hospitalId: string;
  departmentId?: string;
  roleTitle: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ACTIVE';
  approvedAt?: string;
  createdAt: string;
}

export interface HospitalSubAdmin {
  id: string;
  userId: string;
  user?: { name: string; email: string; phone?: string; status: string; lastLoginAt?: string };
  hospitalId: string;
  roleTitle: string;
  permissions: string;
  permissionsList?: string[];
  createdAt: string;
}

export interface Appointment {
  id: string;
  appointmentNumber: string;
  hospitalId: string;
  doctorId: string;
  patientId: string;
  departmentId?: string | null;
  appointmentDate: string;
  timeSlot: string;
  tokenNumber: number;
  status: AppointmentStatus;
  bookingType: BookingType;
  consultationFee: number;
  discountAmount?: number;
  couponId?: string | null;
  couponCode?: string | null;
  platformFee: number;
  platformFeeType?: PlatformFeeType;
  totalAmount: number;
  notes?: string;
  cancellationReason?: string;
  hospital: Hospital;
  doctor: Doctor;
  patient: Patient;
  department?: Department | null;
  departmentName?: string | null;
  payment?: Payment;
  digitalOp?: DigitalOP;
  prescription?: Prescription;
  draft?: any;
  vitals?: PatientVital[];
  labRequests?: LabTestRequest[];
  assignedStaffId?: string | null;
  assignedStaff?: SupportStaff;
  createdAt: string;
}

export interface QueueStatus {
  yourToken: number;
  currentToken: number;
  patientsAhead: number;
  appointmentStatus: AppointmentStatus;
  doctorName: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  metadata?: string;
  createdAt: string;
}

export interface AdminMetrics {
  todayAppointments: number;
  upcomingAppointments: number;
  waitingAppointments?: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShowAppointments: number;
  todayRevenue: number;
  totalRevenue: number;
  doctorCount: number;
  patientCount: number;
  totalAppointments: number;
  recentNotifications: Notification[];
}

export interface HierarchicalDoctorStats {
  doctorId: string;
  doctorName: string;
  specialization: string;
  totalOp: number;
  onlineOp: number;
  offlineOp: number;
  completedOp: number;
  cancelledOp: number;
}

export interface HierarchicalHospitalStats {
  hospitalId: string;
  hospitalName: string;
  hospitalCode: string;
  totalOp: number;
  onlineOp: number;
  offlineOp: number;
  completedOp: number;
  cancelledOp: number;
  doctors: HierarchicalDoctorStats[];
}

export interface OpAnalyticsResponse {
  summary: {
    totalOpCount: number;
    onlineBookingCount: number;
    offlineBookingCount: number;
    completedCount: number;
    cancelledCount: number;
    totalRevenue: number;
  };
  hierarchical: HierarchicalHospitalStats[];
}

export type PlatformFeeType = 'FIXED' | 'PERCENTAGE' | 'NONE';

export interface HospitalPlatformFee {
  id?: string;
  hospitalId: string;
  feeType: 'FIXED' | 'PERCENTAGE';
  feeValue: number;
  isEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HospitalPlatformFeeConfigItem {
  hospitalId: string;
  hospitalName: string;
  hospitalCode: string;
  city: string;
  state: string;
  status: string;
  logoUrl?: string;
  platformFeeConfig: HospitalPlatformFee;
  metrics: {
    totalTransactions: number;
    platformFeeCollected: number;
    serviceRevenue: number;
    totalRevenue: number;
    averageFee: number;
  };
}

export interface PlatformFeeRevenueReport {
  summary: {
    totalPlatformFeeCollected: number;
    totalServiceRevenue: number;
    totalRevenue: number;
    totalTransactions: number;
    platformFeePerTransaction: number;
    activeHospitalsWithFee: number;
    disabledHospitalsCount: number;
  };
  hospitalWiseRevenue: Array<{
    hospitalId: string;
    hospitalName: string;
    hospitalCode: string;
    city: string;
    state: string;
    feeType: 'FIXED' | 'PERCENTAGE';
    feeValue: number;
    isEnabled: boolean;
    totalTransactions: number;
    platformFeeCollected: number;
    serviceRevenue: number;
    totalCollected: number;
    averagePlatformFee: number;
  }>;
  dateWiseReports: Array<{
    date: string;
    totalTransactions: number;
    platformFee: number;
    serviceAmount: number;
    totalAmount: number;
    averageFee: number;
  }>;
  recentTransactions: Array<{
    id: string;
    appointmentNumber: string;
    appointmentDate: string;
    timeSlot: string;
    hospitalId: string;
    hospitalName: string;
    hospitalCode: string;
    doctorName: string;
    patientName: string;
    patientMobile: string;
    consultationFee: number;
    platformFee: number;
    platformFeeType: PlatformFeeType;
    totalAmount: number;
    status: string;
    bookingType: string;
    paymentStatus: string;
    paymentMethod: string;
    razorpayPaymentId?: string | null;
  }>;
}

export interface FeeCalculationResponse {
  hospitalId: string;
  hospitalName?: string;
  serviceAmount: number;
  platformFee: number;
  platformFeeType: PlatformFeeType;
  feeValue: number;
  isEnabled: boolean;
  totalAmount: number;
  description: string;
}

export interface Advertisement {
  id: string;
  title: string;
  description?: string | null;
  imageUrl: string;
  redirectUrl?: string | null;
  ownerType: 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'LAB_ADMIN';
  hospitalId?: string | null;
  labId?: string | null;
  displayOrder: number;
  isActive: boolean;
  createdById?: string | null;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
  hospital?: {
    id: string;
    name: string;
    code: string;
    logoUrl?: string | null;
  } | null;
  lab?: {
    id: string;
    name: string;
    imageUrl?: string | null;
    hospital?: { id?: string; name: string; city?: string } | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdvertisementStats {
  totalSlides: number;
  activeSlides: number;
  inactiveSlides: number;
  remainingSlots: number;
  maxSlots: number;
}

export interface AdvertisementResponse {
  advertisements: Advertisement[];
  stats: AdvertisementStats;
}

export type CouponDiscountType = 'PERCENTAGE' | 'FIXED';
export type CouponTargetType =
  | 'ALL_CUSTOMERS'
  | 'SPECIFIC_CUSTOMERS'
  | 'SELECTED_HOSPITALS'
  | 'NEW_CUSTOMERS';
export type CouponApplicableTo = 'BOTH' | 'APPOINTMENTS' | 'LAB_TESTS';

export interface CouponCustomerTarget {
  id?: string;
  mobileNumber?: string | null;
  email?: string | null;
  customerName?: string | null;
}

export interface CouponHospitalTarget {
  id?: string;
  hospitalId: string;
  hospital?: {
    id: string;
    name: string;
    code: string;
    city?: string;
  };
}

export interface Coupon {
  id: string;
  code: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minBookingAmount: number;
  maxDiscountAmount?: number | null;
  targetType: CouponTargetType;
  applicableTo: CouponApplicableTo;
  startDate: string;
  expiryDate: string;
  totalUsageLimit?: number | null;
  perCustomerLimit?: number | null;
  usedCount: number;
  appliedRedemptionsCount?: number;
  totalDiscountGiven?: number;
  computedStatus?: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'UPCOMING' | 'EXHAUSTED';
  allowMultiple: boolean;
  isActive: boolean;
  targetHospitals?: CouponHospitalTarget[];
  targetCustomers?: CouponCustomerTarget[];
  createdAt: string;
  updatedAt: string;
}

export interface CouponAnalytics {
  totalCoupons: number;
  activeCoupons: number;
  inactiveCoupons: number;
  expiredCoupons: number;
  totalRedemptions: number;
  totalDiscountProvided: number;
  totalOriginalVolume: number;
  totalNetPayableVolume: number;
  appointmentRedemptions: number;
  appointmentDiscountProvided: number;
  labRedemptions: number;
  labDiscountProvided: number;
  topCoupons: Array<{
    id: string;
    code: string;
    discountType: CouponDiscountType;
    discountValue: number;
    usedCount: number;
    totalUsageLimit?: number | null;
    isActive: boolean;
  }>;
}

export interface CouponRedemption {
  id: string;
  couponId?: string | null;
  couponCode: string;
  bookingType: 'APPOINTMENT' | 'LAB_TEST';
  appointmentId?: string | null;
  labRequestId?: string | null;
  hospitalId?: string | null;
  labId?: string | null;
  patientId?: string | null;
  customerName: string;
  customerMobile: string;
  customerEmail?: string | null;
  originalAmount: number;
  platformFee: number;
  discountAmount: number;
  finalPayableAmount: number;
  status: 'PENDING' | 'APPLIED' | 'REVERSED';
  redeemedAt: string;
  hospital?: { id: string; name: string; code: string } | null;
  lab?: { id: string; name: string } | null;
  appointment?: { id: string; appointmentNumber: string; appointmentDate: string; status: string } | null;
  labRequest?: { id: string; requestNumber: string; preferredDate?: string; status: string } | null;
}

export interface AvailableCoupon {
  id: string;
  code: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  minBookingAmount: number;
  maxDiscountAmount?: number | null;
  targetType: CouponTargetType;
  applicableTo: CouponApplicableTo;
  startDate: string;
  expiryDate: string;
  allowMultiple: boolean;
  perCustomerLimit?: number | null;
  isEligible: boolean;
  ineligibilityReason?: string | null;
  estimatedDiscount: number;
}

export interface AppliedCouponDetail {
  couponId: string;
  code: string;
  description?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountAmount?: number | null;
  discountAmount: number;
  allowMultiple: boolean;
}

export interface CouponValidationResponse {
  valid: boolean;
  bookingType: 'APPOINTMENT' | 'LAB_TEST';
  originalServiceAmount: number;
  totalDiscountAmount: number;
  discountedServiceAmount: number;
  platformFee: number;
  platformFeeType: string;
  finalPayableAmount: number;
  appliedCoupons: AppliedCouponDetail[];
}

