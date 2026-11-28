import React, { useEffect, useRef } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { DoctorLayout } from './layouts/DoctorLayout';
import { SuperAdminLayout } from './layouts/SuperAdminLayout';

import { HomePage } from './pages/HomePage';
import { HospitalsPage } from './pages/HospitalsPage';
import { HospitalDetailPage } from './pages/HospitalDetailPage';
import { DoctorProfilePage } from './pages/DoctorProfilePage';
import { BookingPage } from './pages/BookingPage';
import { AppointmentConfirmationPage } from './pages/AppointmentConfirmationPage';
import { OpVerificationPage } from './pages/OpVerificationPage';
import { AppointmentLookupPage } from './pages/AppointmentLookupPage';
import { StaffLoginPage } from './pages/StaffLoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ActivateAccountPage } from './pages/ActivateAccountPage';
import { HospitalRegistrationPage } from './pages/HospitalRegistrationPage';
import { HospitalAdminDashboardPage } from './pages/HospitalAdminDashboardPage';
import { DoctorDashboardPage } from './pages/DoctorDashboardPage';
import { SuperAdminDashboardPage } from './pages/SuperAdminDashboardPage';
import { SupportStaffDashboardPage } from './pages/SupportStaffDashboardPage';
import { LabTechnicianDashboardPage } from './pages/LabTechnicianDashboardPage';
import { PharmacyDashboardPage } from './pages/PharmacyDashboardPage';
import { StaffRegistrationPage } from './pages/StaffRegistrationPage';
import { LabTestsPage } from './pages/LabTestsPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsConditionsPage } from './pages/TermsConditionsPage';
import { CancellationRefundPolicyPage } from './pages/CancellationRefundPolicyPage';
import { PaymentPolicyPage } from './pages/PaymentPolicyPage';
import { Button } from './components/ui/Button';
import { ScrollToTop } from './components/common/ScrollToTop';
import { NetworkStatusBanner } from './components/common/NetworkStatusBanner';
import { PwaInstallPrompt } from './components/common/PwaInstallPrompt';
import { initNativeApp } from './utils/nativeApp';

const NativeAppBridge: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const pathRef = useRef(location.pathname);

  useEffect(() => {
    pathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    return initNativeApp(navigate, () => pathRef.current);
  }, [navigate]);

  return null;
};

// 404 Not Found Component
const NotFoundPage = () => (
  <div className="max-w-md mx-auto py-24 text-center px-4 space-y-4">
    <div className="text-6xl font-black text-royal-600">404</div>
    <h2 className="text-2xl font-bold text-slate-900">Page Not Found</h2>
    <p className="text-xs text-slate-500">
      The medical appointment page or clinical resource you were searching for does not exist.
    </p>
    <Link to="/" className="inline-block mt-4">
      <Button variant="primary">Return to Homepage</Button>
    </Link>
  </div>
);

export const App: React.FC = () => {
  return (
    <>
      <NativeAppBridge />
      <NetworkStatusBanner />
      <ScrollToTop />
      <PwaInstallPrompt />
      <Routes>
        {/* Public Patient & Staff Journey (NO LOGIN REQUIRED FOR PATIENT BOOKING) */}
        <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/hospitals" element={<HospitalsPage />} />
        <Route path="/hospitals/:hospitalId" element={<HospitalDetailPage />} />
        <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
        <Route path="/book/:doctorId" element={<BookingPage />} />
        <Route
          path="/appointments/:appointmentId/confirmed"
          element={<AppointmentConfirmationPage />}
        />
        <Route path="/verify-op/:token" element={<OpVerificationPage />} />
        <Route path="/check-appointment" element={<AppointmentLookupPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/lab-tests" element={<LabTestsPage />} />
        
        {/* Real-time Authentication & Onboarding Routes */}
        <Route path="/staff/login" element={<StaffLoginPage />} />
        <Route path="/staff/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/staff/reset-password" element={<ResetPasswordPage />} />
        <Route path="/staff/activate" element={<ActivateAccountPage />} />
        <Route path="/activate" element={<ActivateAccountPage />} />
        <Route path="/register-hospital" element={<HospitalRegistrationPage />} />
        <Route path="/register-staff" element={<StaffRegistrationPage />} />

        {/* Quick Links & Legal Compliance Routes */}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms-conditions" element={<TermsConditionsPage />} />
        <Route path="/cancellation-refund-policy" element={<CancellationRefundPolicyPage />} />
        <Route path="/payment-policy" element={<PaymentPolicyPage />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Hospital Admin Portal (Hospital Admin & Sub-Admin) */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<HospitalAdminDashboardPage />} />
      </Route>

      {/* Doctor OPD Portal */}
      <Route path="/doctor" element={<DoctorLayout />}>
        <Route index element={<DoctorDashboardPage />} />
      </Route>

      {/* Support Staff Triage Queue Portal */}
      <Route path="/staff/queue" element={<SupportStaffDashboardPage />} />

      {/* Diagnostic Lab Portal */}
      <Route path="/lab/queue" element={<LabTechnicianDashboardPage />} />
      <Route path="/lab" element={<Navigate to="/lab/queue" replace />} />
      <Route path="/lab/dashboard" element={<Navigate to="/lab/queue" replace />} />
      <Route path="/lab-admin" element={<Navigate to="/lab/queue" replace />} />

      {/* Pharmacy Portal */}
      <Route path="/pharmacy/queue" element={<PharmacyDashboardPage />} />

      {/* Super Admin Platform Oversight */}
      <Route path="/super-admin" element={<SuperAdminLayout />}>
        <Route index element={<SuperAdminDashboardPage />} />
      </Route>
    </Routes>
    </>
  );
};

export default App;
