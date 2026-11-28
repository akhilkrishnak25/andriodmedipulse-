import React from 'react';
import { CreditCard, ShieldCheck, Lock, CheckCircle2, AlertCircle, Phone, Mail, FileText } from 'lucide-react';

export const PaymentPolicyPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <CreditCard className="w-4 h-4 text-[#FF1D6B]" />
            Secure & Transparent Billing
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Payment Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Last Updated: 2026 | MedPulse Healthcare Systems
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8 text-slate-700 text-sm leading-relaxed">
          {/* Security Banner */}
          <div className="bg-royal-50 border border-royal-200 rounded-2xl p-5 flex items-center gap-4 text-xs">
            <ShieldCheck className="w-8 h-8 text-royal-600 shrink-0" />
            <div className="space-y-1">
              <span className="font-bold text-royal-900 block text-sm">256-Bit SSL Encrypted & PCI-DSS Level 1 Compliant</span>
              <p className="text-royal-700">
                All transactions on MedPulse are processed through RBI-authorized payment aggregator Razorpay. Your sensitive banking details and card numbers are never stored on our servers.
              </p>
            </div>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">1</span>
              Accepted Payment Instruments
            </h2>
            <p>
              MedPulse offers multi-channel digital payment options for seamless patient convenience:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 text-sm block">UPI (Fast & Direct)</span>
                <p className="text-xs text-slate-600">Google Pay, PhonePe, Paytm, BHIM, Cred, and any UPI application.</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 text-sm block">Cards (Debit & Credit)</span>
                <p className="text-xs text-slate-600">Visa, MasterCard, RuPay, Maestro, and American Express.</p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 text-sm block">Net Banking</span>
                <p className="text-xs text-slate-600">50+ Indian banks including SBI, HDFC, ICICI, Axis, and Kotak.</p>
              </div>
            </div>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">2</span>
              Pricing Transparency & No Hidden Charges
            </h2>
            <p>
              We firmly believe in clear, unambiguous healthcare pricing:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Doctor Consultation Fee:</strong> Set by partner hospitals and specialists according to their clinical standards and specialties.
              </li>
              <li>
                <strong>Digital OP Platform Fee:</strong> If applicable, any convenience or slot-locking technology fee is itemized explicitly on the checkout screen prior to payment authorization.
              </li>
              <li>
                <strong>Currency:</strong> All fees on MedPulse are listed and processed in Indian National Rupees (INR ₹).
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">3</span>
              Instant Digital OP Slip & Invoicing
            </h2>
            <p>
              Upon successful payment authorization:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li>Your appointment slot is immediately locked in the hospital's central OPD database.</li>
              <li>An official digital Outpatient (OP) slip is generated with a unique Appointment ID, QR code, and Razorpay transaction identifier.</li>
              <li>A booking confirmation SMS and email containing the digital OP slip link is dispatched to your registered contact number.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">4</span>
              Failed Transactions & Auto-Reversal
            </h2>
            <p>
              If funds are debited from your bank account or card but the transaction fails to complete due to a network drop, timeout, or technical interruption:
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
              <p>
                <strong>Auto-Reversal:</strong> The debited amount is automatically flagged by the payment gateway and refunded by your bank within <strong>3 to 5 business days</strong>.
              </p>
              <p>
                If your bank does not credit the funds back within this period, please email us at <a href="mailto:rocketwheelorg@gmail.com" className="text-royal-600 underline font-semibold">rocketwheelorg@gmail.com</a> along with your bank transaction reference ID, date, and time of payment.
              </p>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">5</span>
              Payment Support & Contact
            </h2>
            <p>
              For any billing discrepancies, invoice copies, or payment confirmation assistance:
            </p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
              <div><strong>MedPulse Billing & Support Helpdesk</strong></div>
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
