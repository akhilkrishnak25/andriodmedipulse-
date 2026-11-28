import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Award, Phone, Mail, Activity, ArrowRight, HeartPulse } from 'lucide-react';
import { RocketWheelLogo } from '../common/RocketWheelLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#0f117a] text-slate-300 border-t border-royal-800 pb-24 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          
          {/* Brand Col */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#1E20E0] via-royal-600 to-[#FF1D6B] flex items-center justify-center text-white shadow-lg shadow-pink-500/20 group-hover:scale-105 transition-transform">
                <Activity className="w-5 h-5 text-white stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tight text-white flex items-center">
                  Med<span className="text-[#FF1D6B]">Pulse</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider text-blue-200 font-bold -mt-1">
                  Healthcare Network
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-200 font-medium leading-relaxed max-w-sm">
              Connecting patients with hospitals and healthcare providers.
            </p>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              India's premier rapid outpatient booking network. Guaranteed time slot locking, online payments, 
              and instant official Digital OP slips without patient login friction.
            </p>

            <div className="flex items-center gap-2 text-xs text-blue-100 bg-[#15179f] p-3 rounded-xl border border-royal-700/60 max-w-sm">
              <ShieldCheck className="w-4 h-4 text-[#FBA94C] shrink-0" />
              <span>JCI & NABH accredited partner facilities. 100% verified digital hospital slips.</span>
            </div>
          </div>

          {/* Quick Links (Exact requested list) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#FBA94C] mb-4 flex items-center gap-1.5">
              <span>Quick Links</span>
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-conditions" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/cancellation-refund-policy" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  Cancellation & Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/payment-policy" className="hover:text-white transition-colors flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                  Payment Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Patient Services */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#FBA94C] mb-4">
              Patient Services
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/hospitals" className="hover:text-white transition-colors">
                  Find Hospitals
                </Link>
              </li>
              <li>
                <Link to="/lab-tests" className="text-purple-300 hover:text-white transition-colors font-medium">
                  Diagnostic Labs
                </Link>
              </li>
              <li>
                <Link to="/check-appointment" className="hover:text-white transition-colors">
                  Check Appointment
                </Link>
              </li>
              <li>
                <Link to="/check-appointment" className="text-[#FF1D6B] font-semibold hover:underline">
                  Download Digital OP
                </Link>
              </li>
              <li>
                <Link to="/register-hospital" className="hover:text-white transition-colors text-xs text-blue-200">
                  Partner with Us →
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Support */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#FBA94C] mb-4">
              Contact Support
            </h4>
            <ul className="space-y-3.5 text-sm">
              <li>
                <a
                  href="mailto:rocketwheelorg@gmail.com"
                  className="flex items-start gap-2.5 text-slate-200 hover:text-white transition-colors group"
                >
                  <Mail className="w-4 h-4 text-[#FF1D6B] shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-400">Email Support</span>
                    <span className="text-xs font-semibold break-all text-white">rocketwheelorg@gmail.com</span>
                  </div>
                </a>
              </li>

              <li>
                <a
                  href="tel:+919182238568"
                  className="flex items-start gap-2.5 text-white hover:text-[#FBA94C] transition-colors group"
                >
                  <Phone className="w-4 h-4 text-[#FBA94C] shrink-0 mt-0.5 group-hover:scale-110 transition-transform" />
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-400">Helpline (24/7)</span>
                    <span className="text-sm font-black tracking-wide text-white">+91 91822 38568</span>
                  </div>
                </a>
              </li>

              <li className="pt-3 border-t border-royal-700/60">
                <Link
                  to="/staff/login"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#FBA94C] transition-colors"
                >
                  <span>Staff & Doctor Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>

              <li>
                <div className="inline-block mt-1">
                  <RocketWheelLogo size="sm" variant="on-blue" showSubtitle={false} />
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* Compact Mobile Contact Bar */}
        <div className="md:hidden mt-8 pt-6 border-t border-royal-800/80 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <a
              href="tel:+919182238568"
              className="flex-1 py-2.5 px-3 rounded-xl bg-royal-700/60 border border-royal-600/50 flex items-center justify-center gap-2 text-xs font-bold text-white active:bg-royal-700"
            >
              <Phone className="w-4 h-4 text-[#FBA94C]" />
              Call Support
            </a>
            <a
              href="mailto:rocketwheelorg@gmail.com"
              className="flex-1 py-2.5 px-3 rounded-xl bg-royal-700/60 border border-royal-600/50 flex items-center justify-center gap-2 text-xs font-bold text-white active:bg-royal-700"
            >
              <Mail className="w-4 h-4 text-[#FF1D6B]" />
              Email Us
            </a>
          </div>
        </div>

        {/* Copyright strip */}
        <div className="mt-10 pt-6 border-t border-royal-800 flex flex-col sm:flex-row items-center justify-between text-xs text-blue-200 gap-4">
          <p className="font-medium">© 2026 MedPulse. All rights reserved.</p>
          <p className="flex items-center gap-1 text-slate-300 font-medium">
            <Award className="w-3.5 h-3.5 text-[#FBA94C]" />
            Connecting patients with hospitals and healthcare providers.
          </p>
        </div>
      </div>
    </footer>
  );
};
