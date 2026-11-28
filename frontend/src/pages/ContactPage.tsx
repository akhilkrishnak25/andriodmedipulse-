import React, { useState } from 'react';
import { 
  Phone, 
  Mail, 
  Clock, 
  MapPin, 
  ShieldCheck, 
  Send, 
  CheckCircle2, 
  MessageSquare, 
  AlertCircle,
  HelpCircle,
  Building2,
  Calendar
} from 'lucide-react';
import { Button } from '../components/ui/Button';

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    inquiryType: 'appointment',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate submission
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 800);
  };

  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <MessageSquare className="w-4 h-4 text-[#FF1D6B]" />
            Contact Support
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            We are here to assist you
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Have questions about doctor bookings, hospital appointments, refunds, or partner onboarding? 
            Reach out to the MedPulse team anytime.
          </p>
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Phone */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-royal-300 transition-colors">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-royal-50 border border-royal-100 flex items-center justify-center text-royal-600">
                <Phone className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Direct Telephone</h3>
              <p className="text-xs text-slate-500">
                Available 24/7 for appointment booking assistance, hospital coordination, and general patient care.
              </p>
            </div>
            <a
              href="tel:+919182238568"
              className="inline-flex items-center gap-2 text-sm font-bold text-royal-600 hover:text-royal-800 transition-colors pt-2"
            >
              +91 91822 38568 →
            </a>
          </div>

          {/* Email */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-pink-300 transition-colors">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-[#FF1D6B]">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Official Email</h3>
              <p className="text-xs text-slate-500">
                For grievances, billing inquiries, hospital administration, and corporate partnership requests.
              </p>
            </div>
            <a
              href="mailto:rocketwheelorg@gmail.com"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#FF1D6B] hover:text-pink-700 transition-colors pt-2 break-all"
            >
              rocketwheelorg@gmail.com →
            </a>
          </div>

          {/* Emergency & Support Window */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 hover:border-amber-300 transition-colors">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-[#FBA94C]">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900">Operational Hours</h3>
              <p className="text-xs text-slate-500">
                Digital bookings operate 24/7/365. Support executive response time is typically within 15 minutes during peak OPD hours.
              </p>
            </div>
            <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 pt-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              All systems operational
            </div>
          </div>
        </div>

        {/* Form and Emergency notice */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Form */}
          <div className="lg:col-span-7 bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-black text-slate-900 mb-2">Send Us a Direct Message</h2>
            <p className="text-xs text-slate-500 mb-6">
              Fill out the form below and our healthcare support coordinator will get in touch with you shortly.
            </p>

            {submitted ? (
              <div className="p-8 text-center bg-emerald-50 rounded-2xl border border-emerald-200 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-bold text-emerald-900">Message Received!</h3>
                <p className="text-xs text-emerald-700 max-w-sm mx-auto">
                  Thank you for contacting MedPulse. A ticket has been logged and our team will respond to {formData.email || 'your email'} shortly.
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    setSubmitted(false);
                    setFormData({ name: '', email: '', phone: '', inquiryType: 'appointment', message: '' });
                  }}
                  className="mt-4 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                >
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-royal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-royal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="e.g. patient@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-royal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Inquiry Topic</label>
                    <select
                      value={formData.inquiryType}
                      onChange={(e) => setFormData({ ...formData, inquiryType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-royal-500 bg-white"
                    >
                      <option value="appointment">Appointment Booking & Status</option>
                      <option value="refund">Cancellation & Refund Request</option>
                      <option value="payment">Payment & Billing Issue</option>
                      <option value="hospital">Hospital Partnership Inquiry</option>
                      <option value="feedback">Feedback or Grievance</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Message or Issue Details *</label>
                  <textarea
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Please mention your appointment reference number or question in detail..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-royal-500"
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-royal-600 hover:bg-royal-700 font-bold text-white shadow-md"
                >
                  {isSubmitting ? (
                    'Transmitting...'
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Send className="w-4 h-4" /> Send Inquiry to MedPulse Support
                    </span>
                  )}
                </Button>
              </form>
            )}
          </div>

          {/* FAQ & Guidelines Sidebar */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#0f117a] text-white p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
                <AlertCircle className="w-5 h-5 text-rose-400" />
                Medical Emergency Notice
              </div>
              <p className="text-xs text-blue-100 leading-relaxed">
                If you or a loved one is experiencing severe chest pain, shortness of breath, loss of consciousness, or acute trauma, 
                please call national ambulance services immediately at <span className="font-bold text-white underline">108</span> or go directly 
                to your nearest emergency hospital casualty department.
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-royal-600" />
                Frequently Contacted Topics
              </h3>
              <ul className="space-y-3 text-xs text-slate-600">
                <li className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="font-bold text-slate-800 block">How do I download my OP slip?</span>
                  <span>Use the Check Appointment page with your mobile number to retrieve and download your official QR-verified slip instantly.</span>
                </li>
                <li className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="font-bold text-slate-800 block">How do I cancel my appointment?</span>
                  <span>You can request cancellation up to 2 hours before the scheduled time slot for a full refund back to your source account.</span>
                </li>
                <li className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="font-bold text-slate-800 block">Are you looking to onboard a hospital?</span>
                  <span>Please visit our Hospital Partner Registration portal or email us at rocketwheelorg@gmail.com with your institution details.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-500 pt-6 border-t border-slate-200">
          © 2026 MedPulse. All rights reserved. Connecting patients with hospitals and healthcare providers.
        </div>
      </div>
    </div>
  );
};
