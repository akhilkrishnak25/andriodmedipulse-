import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Activity, 
  Building2, 
  ShieldCheck, 
  Users, 
  Clock, 
  Sparkles, 
  Calendar, 
  CheckCircle2, 
  HeartHandshake,
  ArrowRight,
  PhoneCall,
  Mail
} from 'lucide-react';
import { Button } from '../components/ui/Button';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-royal-600 text-xs font-bold uppercase tracking-wider">
            <Activity className="w-4 h-4 text-[#FF1D6B]" />
            About MedPulse
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            Connecting patients with hospitals and healthcare providers.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
            MedPulse is India's leading rapid outpatient appointment and digital OP network. We eliminate 
            chaotic hospital waiting queues by connecting patients directly with accredited hospitals and verified doctors 
            for instant, guaranteed appointments.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
            <div className="text-3xl font-black text-royal-600">50+</div>
            <div className="text-xs font-semibold text-slate-500 mt-1">Partner Hospitals</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
            <div className="text-3xl font-black text-[#FF1D6B]">200+</div>
            <div className="text-xs font-semibold text-slate-500 mt-1">Specialist Doctors</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
            <div className="text-3xl font-black text-[#FBA94C]">Zero</div>
            <div className="text-xs font-semibold text-slate-500 mt-1">App Login Friction</div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
            <div className="text-3xl font-black text-emerald-600">100%</div>
            <div className="text-xs font-semibold text-slate-500 mt-1">Verified Digital OP Slips</div>
          </div>
        </div>

        {/* Mission & Vision */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-royal-50 border border-royal-100 flex items-center justify-center text-royal-600">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Our Mission</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              To provide dignified, rapid, and friction-free outpatient healthcare access to every patient. 
              By removing manual paperwork, cumbersome app registrations, and long physical queues at registration counters, 
              MedPulse empowers families to secure specialist appointments in seconds.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-[#FF1D6B]">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-black text-slate-900">Our Vision</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              A synchronized healthcare ecosystem where hospitals operate predictable outpatient departments, 
              doctors see patients on time, and patients hold official, cryptographic digital OP slips that grant 
              them immediate priority consultation upon stepping into hospital premises.
            </p>
          </div>
        </div>

        {/* What Sets MedPulse Apart */}
        <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-sm space-y-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">What Sets MedPulse Apart</h2>
            <p className="text-sm text-slate-500 mt-1">Built specifically for the Indian outpatient healthcare landscape.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-royal-600 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Guaranteed Slot Locking</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                When you pick a doctor's consultation slot, MedPulse reserves that clinical time directly in the hospital's central management system.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Instant Official OP Slips</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Receive an authentic digital Outpatient slip with QR verification immediately on your phone and email. Simply present it at the hospital reception.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Accredited Network</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                We partner with JCI, NABH, and trusted regional hospitals, ensuring transparent doctor credentials, validated specialties, and standard consultation charges.
              </p>
            </div>
          </div>
        </div>

        {/* Call to Action Banner */}
        <div className="bg-gradient-to-r from-[#0f117a] via-[#15179f] to-royal-700 rounded-3xl p-8 sm:p-10 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-2 text-center sm:text-left">
            <h3 className="text-2xl font-black">Need to see a doctor today?</h3>
            <p className="text-sm text-blue-200">
              Browse top hospital departments, compare specialist availability, and confirm your visit now.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/hospitals">
              <Button variant="primary" className="bg-[#FF1D6B] hover:bg-[#e1145a] text-white font-bold px-6 py-3 shadow-lg">
                Find Hospitals <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" className="border-white/30 text-white hover:bg-white/10 font-semibold px-5 py-3">
                Contact Support
              </Button>
            </Link>
          </div>
        </div>

        {/* Contact Strip */}
        <div className="border-t border-slate-200 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-4">
            <a href="mailto:rocketwheelorg@gmail.com" className="flex items-center gap-1.5 hover:text-royal-600 transition-colors">
              <Mail className="w-4 h-4 text-royal-600" />
              <span>rocketwheelorg@gmail.com</span>
            </a>
            <span>•</span>
            <a href="tel:+919182238568" className="flex items-center gap-1.5 hover:text-royal-600 transition-colors">
              <PhoneCall className="w-4 h-4 text-royal-600" />
              <span>+91 91822 38568</span>
            </a>
          </div>
          <div>
            © 2026 MedPulse. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  );
};
