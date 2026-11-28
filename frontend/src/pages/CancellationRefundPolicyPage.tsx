import React from 'react';
import { RefreshCw, CheckCircle2, Clock, AlertCircle, Phone, Mail, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export const CancellationRefundPolicyPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <RefreshCw className="w-4 h-4 text-[#FF1D6B]" />
            Fair & Transparent
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Cancellation & Refund Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Last Updated: 2026 | MedPulse Healthcare Systems
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8 text-slate-700 text-sm leading-relaxed">
          {/* Key Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-royal-50 border border-royal-100 space-y-1.5">
              <Clock className="w-5 h-5 text-royal-600" />
              <div className="font-bold text-slate-900 text-sm">2 Hours Window</div>
              <p className="text-xs text-slate-600">Free cancellation up to 2 hours before your scheduled appointment slot.</p>
            </div>
            <div className="p-4 rounded-2xl bg-pink-50 border border-pink-100 space-y-1.5">
              <CheckCircle2 className="w-5 h-5 text-[#FF1D6B]" />
              <div className="font-bold text-slate-900 text-sm">100% Refund</div>
              <p className="text-xs text-slate-600">Full 100% refund if the doctor or hospital cancels the consultation.</p>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 space-y-1.5">
              <RefreshCw className="w-5 h-5 text-[#FBA94C]" />
              <div className="font-bold text-slate-900 text-sm">5 - 7 Work Days</div>
              <p className="text-xs text-slate-600">Refund credited directly to your original payment source (Bank/UPI).</p>
            </div>
          </div>

          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">1</span>
              Patient-Initiated Cancellations
            </h2>
            <p>
              We understand that schedules change and health circumstances can be unpredictable. You can cancel your outpatient appointment under the following terms:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li>
                <strong>Cancellations made 2 hours or more prior to the slot:</strong> Eligible for a 100% refund of the consultation fee paid online.
              </li>
              <li>
                <strong>Cancellations made within 2 hours of the slot:</strong> Subject to individual partner hospital OPD regulations, as clinical time has already been locked and doctors scheduled.
              </li>
              <li>
                <strong>Patient No-Show:</strong> If a patient fails to arrive for their booked slot without prior notice, the appointment will be marked as a no-show and may not be eligible for a refund.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">2</span>
              Hospital or Doctor-Initiated Cancellations
            </h2>
            <p>
              In rare instances where a doctor is called into an emergency surgery, trauma procedure, or is unavailable due to medical leave:
            </p>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-800 space-y-1">
              <span className="font-bold block text-sm">Full 100% Protection Guarantee:</span>
              <p>
                You will be notified immediately via SMS/call and offered the choice of an <strong>immediate 100% full refund</strong> or a free reschedule to the earliest convenient priority slot of your choice.
              </p>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">3</span>
              Refund Method & Timelines
            </h2>
            <p>
              All refunds approved by MedPulse are processed electronically back to the original source payment instrument:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
              <li><strong>UPI (Google Pay, PhonePe, Paytm, BHIM):</strong> 2 to 4 business days.</li>
              <li><strong>Net Banking & Debit Cards:</strong> 4 to 7 business days depending on the issuing bank.</li>
              <li><strong>Credit Cards:</strong> 5 to 7 business days depending on the card issuer's billing cycle.</li>
            </ul>
            <p className="text-xs text-slate-500">
              Once initiated, you will receive an automated email/SMS containing the official Razorpay Refund Reference Number for complete transparency.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">4</span>
              How to Request a Cancellation or Check Refund Status
            </h2>
            <p>You can manage your appointment easily through any of the following channels:</p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-medium text-slate-800">1. Online Appointment Lookup Portal</span>
                <Link to="/check-appointment" className="text-royal-600 font-bold hover:underline flex items-center gap-1">
                  Check Appointment <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-medium text-slate-800">2. Call our 24/7 Helpline</span>
                <a href="tel:+919182238568" className="text-royal-600 font-bold hover:underline">
                  +91 91822 38568
                </a>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="font-medium text-slate-800">3. Email Support Desk</span>
                <a href="mailto:rocketwheelorg@gmail.com" className="text-royal-600 font-bold hover:underline">
                  rocketwheelorg@gmail.com
                </a>
              </div>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-royal-100 text-royal-700 flex items-center justify-center text-xs">5</span>
              Duplicate Deductions / Failed Transactions
            </h2>
            <p>
              In rare instances where money has been debited from your bank account or UPI handle but an appointment confirmation / digital OP slip was not generated due to network timeouts, the amount is automatically reversed by your bank or the payment aggregator within 3-5 business days. If you do not see the reversal, contact us at <strong>rocketwheelorg@gmail.com</strong> with your transaction reference.
            </p>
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
