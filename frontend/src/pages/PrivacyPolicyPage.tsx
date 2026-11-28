import React from 'react';
import { ShieldCheck, Lock, Eye, FileText, Phone, Mail, CheckCircle2 } from 'lucide-react';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#FF1D6B]" />
            Data Protection & Trust
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Effective Date: January 1, 2026 | Last Updated: 2026 | MedPulse Healthcare Systems
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8 text-slate-700 text-sm leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">1</span>
              Introduction
            </h2>
            <p>
              Welcome to <strong>MedPulse</strong> ("we", "our", or "us"). MedPulse is committed to protecting your privacy 
              and ensuring that your sensitive personal data and clinical appointment records are handled securely, 
              transparently, and in full compliance with the Information Technology Act, 2000, the Information Technology 
              (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 (SPDI Rules), 
              and the Digital Personal Data Protection Act (DPDP Act).
            </p>
            <p>
              This Privacy Policy explains how MedPulse collects, uses, protects, and discloses personal information when you use 
              our online healthcare appointment platform, digital OP slip generation services, and hospital partner network.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">2</span>
              Information We Collect
            </h2>
            <p>To facilitate clinical appointments and generate authentic hospital OP slips, we collect:</p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Patient Identity & Contact Data:</strong> Full name, age, gender, mobile telephone number, and email address.
              </li>
              <li>
                <strong>Clinical & Appointment Details:</strong> Selected hospital, specialist doctor, department, requested appointment time slot, visit reason, and symptom summaries provided during booking.
              </li>
              <li>
                <strong>Transaction & Payment Information:</strong> Payment order ID, Razorpay transaction reference, payment status, timestamp, and amount paid. <em>Please note: MedPulse does not capture or store your debit/credit card numbers, CVV, or banking PINs; all payments are processed securely through RBI-authorized payment aggregators (Razorpay).</em>
              </li>
              <li>
                <strong>Technical Information:</strong> IP address, device type, browser metadata, and operating system collected for security diagnostics and fraud prevention.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">3</span>
              How We Use Your Information
            </h2>
            <p>We process collected data exclusively for legitimate healthcare delivery purposes:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="font-bold text-slate-800">Booking Reservation:</span> Confirming and slot-locking outpatient appointments with hospitals and doctors.
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="font-bold text-slate-800">Digital OP Generation:</span> Issuing verifiable QR-coded Outpatient slips for zero-wait registration at hospital counters.
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="font-bold text-slate-800">Automated Alerts:</span> Transmitting SMS, WhatsApp, and email booking confirmations, schedule changes, and queue updates.
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="font-bold text-slate-800">Customer Support:</span> Verifying bookings, addressing inquiries, and handling cancellation and refund requests.
              </div>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">4</span>
              Data Sharing & Disclosure
            </h2>
            <p>
              We maintain a strict zero-spam, zero-monetization policy. <strong>We do not sell, rent, or trade your medical or personal information to third-party advertisers or data brokers under any circumstances.</strong>
            </p>
            <p>Your information is disclosed solely to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>
                <strong>Partner Hospitals & Clinical Practitioners:</strong> Only the specific hospital, consulting doctor, and authorized triage staff handling your consultation.
              </li>
              <li>
                <strong>Payment Gateway Partners:</strong> Razorpay Software Private Limited for verifying payment transactions and issuing refunds.
              </li>
              <li>
                <strong>Legal Authorities:</strong> Only when strictly mandated by a court order, applicable statutory law, or law enforcement investigation.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">5</span>
              Data Security Standards
            </h2>
            <p>
              MedPulse adopts industry-standard technical, administrative, and physical safeguards. All communication is 
              secured with 256-bit SSL/TLS cryptographic protocols. Clinical databases are protected by multi-tenant network isolation, 
              strict role-based access privileges, and automated audit trails.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">6</span>
              Your Rights & Data Retention
            </h2>
            <p>
              Under applicable Indian data protection laws, you retain the right to access your stored appointment records, request 
              corrections to inaccurate personal information, or request deletion of historical booking logs (subject to mandatory 
              medical record retention obligations mandated by the National Medical Commission / Ministry of Health).
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">7</span>
              Grievance Officer & Support Contact
            </h2>
            <p>
              In accordance with the Information Technology Act, 2000 and rules made thereunder, any queries, discrepancies, 
              or grievances with respect to processing of information may be addressed to our designated Grievance Officer:
            </p>
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-900 text-sm">MedPulse Grievance & Compliance Cell</div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-royal-600" />
                <span>Email: <a href="mailto:rocketwheelorg@gmail.com" className="font-semibold text-royal-600 underline">rocketwheelorg@gmail.com</a></span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-royal-600" />
                <span>Phone: <a href="tel:+919182238568" className="font-semibold text-royal-600 underline">+91 91822 38568</a></span>
              </div>
              <div className="text-slate-500 pt-1">
                Response Window: Within 24-48 business hours.
              </div>
            </div>
          </section>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-500 pt-4">
          © 2026 MedPulse. All rights reserved. Connecting patients with hospitals and healthcare providers.
        </div>
      </div>
    </div>
  );
};
