import React from 'react';
import { FileCheck, AlertTriangle, Scale, ShieldAlert, Phone, Mail } from 'lucide-react';

export const TermsConditionsPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <Scale className="w-4 h-4 text-[#FF1D6B]" />
            Legal Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Terms & Conditions
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Last Updated: 2026 | MedPulse Healthcare Systems
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8 text-slate-700 text-sm leading-relaxed">
          {/* Emergency Alert */}
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-4 text-xs">
            <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-rose-900 block text-sm">CRITICAL MEDICAL EMERGENCY NOTICE</span>
              <p className="text-rose-700">
                MedPulse is an outpatient booking coordination platform. <strong>DO NOT use MedPulse for life-threatening medical emergencies.</strong> If you or the patient is facing severe chest pain, major trauma, stroke symptoms, poisoning, or respiratory distress, call national emergency services (108) or immediately transport the patient to the nearest hospital casualty emergency room.
              </p>
            </div>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">1</span>
              Acceptance of Terms
            </h2>
            <p>
              By accessing, browsing, or utilizing the <strong>MedPulse</strong> platform, booking outpatient appointments, 
              or downloading digital OP slips, you acknowledge that you have read, understood, and agreed to be bound by these 
              Terms and Conditions and our Privacy Policy. If you do not agree to these terms, please discontinue using the platform.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">2</span>
              Platform Role & Nature of Service
            </h2>
            <p>
              MedPulse operates as an intermediary technology platform connecting patients with hospitals, clinics, 
              and registered medical practitioners. MedPulse does not provide direct medical diagnosis, practice medicine, 
              or operate hospitals. The clinical consultation, advice, diagnostic assessment, and treatment provided during an 
              appointment remain the sole responsibility of the respective consulting doctor and partner hospital.
            </p>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">3</span>
              Appointments & Doctor Availability
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Slot Reservation:</strong> Time slots booked through MedPulse are reserved in good faith with the respective partner hospital's OPD schedule.
              </li>
              <li>
                <strong>Clinical Emergencies:</strong> Doctors may be required to attend sudden emergency operations, ICU crises, or inpatient trauma cases, which may result in consultation schedule adjustments.
              </li>
              <li>
                <strong>Punctuality:</strong> Patients are advised to arrive at the hospital OPD counter at least 15 minutes prior to their booked consultation time with their digital OP slip.
              </li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">4</span>
              Digital OP Slips & QR Verification
            </h2>
            <p>
              Digital OP slips generated by MedPulse are cryptographically signed documents bearing unique booking tokens 
              and QR codes. Any unauthorized tampering, digital forging, or fraudulent replication of OP slips is strictly 
              prohibited and will result in booking revocation and report to relevant law enforcement authorities.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">5</span>
              Consultation Fees & Online Payments
            </h2>
            <p>
              Consultation fees are established by the partner hospital or clinical practitioner. When booking, 
              all applicable doctor fees and platform processing charges are clearly presented upfront. Payments are 
              processed through RBI-authorized payment aggregators (Razorpay). Cancellations and refunds are governed 
              strictly by our <a href="/cancellation-refund-policy" className="text-royal-600 font-semibold underline">Cancellation & Refund Policy</a>.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">6</span>
              Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by applicable Indian law, MedPulse and its operators, directors, and employees 
              shall not be held liable for any indirect, incidental, special, or consequential damages resulting from:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600">
              <li>Doctor rescheduling, unavailability, or clinical delay at the hospital.</li>
              <li>Any clinical diagnosis, treatment outcome, prescription, or medical advice provided by healthcare professionals.</li>
              <li>Temporary technical downtime or internet interruptions outside of MedPulse's reasonable control.</li>
            </ul>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">7</span>
              Governing Law & Legal Jurisdiction
            </h2>
            <p>
              These Terms & Conditions shall be governed by, construed, and enforced in accordance with the laws of the Republic of India. 
              Any disputes or legal proceedings arising out of or related to these terms shall be subject to the exclusive jurisdiction 
              of the competent courts in India.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">8</span>
              Contact Information
            </h2>
            <p>
              For legal clarifications or general platform queries, please contact MedPulse:
            </p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong>MedPulse Support Team</strong></div>
              <div>Email: <a href="mailto:rocketwheelorg@gmail.com" className="text-royal-600 underline">rocketwheelorg@gmail.com</a></div>
              <div>Phone: <a href="tel:+919182238568" className="text-royal-600 underline">+91 91822 38568</a></div>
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
