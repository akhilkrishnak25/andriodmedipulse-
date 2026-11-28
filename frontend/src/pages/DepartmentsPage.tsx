import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  Stethoscope,
  HeartPulse,
  Bone,
  Brain,
  Sparkles,
  Baby,
  Ear,
  Activity,
  ArrowRight,
  ShieldCheck,
  Building2,
  Users,
  RotateCcw,
  X,
} from 'lucide-react';
import { hospitalsApi } from '../api/hospitals.api';
import { getMediaUrl } from '../api/client';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent } from '../components/ui/Card';

const deptIcons: Record<string, React.ReactNode> = {
  cardiology: <HeartPulse className="w-6 h-6 text-[#FF1D6B]" />,
  orthopedics: <Bone className="w-6 h-6 text-[#FBA94C]" />,
  neurology: <Brain className="w-6 h-6 text-royal-600" />,
  dermatology: <Sparkles className="w-6 h-6 text-pink-500" />,
  pediatrics: <Baby className="w-6 h-6 text-cyan-500" />,
  ent: <Ear className="w-6 h-6 text-orange-500" />,
  'general-medicine': <Stethoscope className="w-6 h-6 text-emerald-500" />,
  'gemeral-medicine': <Stethoscope className="w-6 h-6 text-emerald-500" />,
  gynecology: <Activity className="w-6 h-6 text-purple-600" />,
  oncology: <Activity className="w-6 h-6 text-indigo-500" />,
};

const friendlyDeptNames: Record<string, string> = {
  'general-medicine': 'General Medicine / Physician',
  'gemeral-medicine': 'General Medicine / Physician',
  gynecology: "Gynecology & Women's Health",
  dermatology: 'Dermatology & Skin Care',
  pediatrics: 'Pediatrics & Child Care',
  ent: 'ENT (Ear, Nose & Throat)',
  cardiology: 'Cardiology & Heart Care',
  orthopedics: 'Orthopedics & Joint Care',
  neurology: 'Neurology & Brain Sciences',
  neurosurgery: 'Neurosurgery & Spine',
  oncology: 'Oncology & Cancer Care',
  dental: 'Dentistry & Oral Care',
  dentistry: 'Dentistry & Oral Care',
  ophthalmology: 'Ophthalmology & Eye Care',
  urology: 'Urology & Andrology',
  nephrology: 'Nephrology & Kidney Care',
  gastroenterology: 'Gastroenterology & Liver',
  pulmonology: 'Pulmonology & Respiratory',
  endocrinology: 'Endocrinology & Diabetes',
  psychiatry: 'Psychiatry & Behavioral Health',
  anesthesiology: 'Anesthesiology & Critical Care',
  radiology: 'Radiology & Imaging',
  rheumatology: 'Rheumatology & Autoimmune',
  hematology: 'Hematology & Blood Disorders',
  'dietetics-nutrition': 'Dietetics & Clinical Nutrition',
};

export const DepartmentsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const [localSearch, setLocalSearch] = useState(search);

  useEffect(() => {
    setLocalSearch(search);
  }, [search]);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'GENERAL' | 'ADVANCED'>('ALL');

  const { data: departments, isLoading } = useQuery({
    queryKey: ['departments', 'active-directory'],
    queryFn: () => hospitalsApi.getDepartments(),
    refetchInterval: 10000,
  });

  const generalSlugs = useMemo(
    () => [
      'general-medicine',
      'gemeral-medicine',
      'gynecology',
      'dermatology',
      'pediatrics',
      'ent',
      'dental',
      'dentistry',
      'ophthalmology',
      'dietetics-nutrition',
      'psychiatry',
    ],
    []
  );

  const filteredDepartments = useMemo(() => {
    if (!departments) return [];
    let list = departments;

    // Filter by search (case-insensitive)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.slug.toLowerCase().includes(q) ||
          (d.description && d.description.toLowerCase().includes(q)) ||
          (friendlyDeptNames[d.slug] && friendlyDeptNames[d.slug].toLowerCase().includes(q))
      );
    }

    // Filter by category
    if (categoryFilter === 'GENERAL') {
      list = list.filter((d) => generalSlugs.includes(d.slug.toLowerCase()));
    } else if (categoryFilter === 'ADVANCED') {
      list = list.filter((d) => !generalSlugs.includes(d.slug.toLowerCase()));
    }

    return list;
  }, [departments, search, categoryFilter, generalSlugs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (localSearch.trim()) {
      next.set('search', localSearch.trim());
    } else {
      next.delete('search');
    }
    setSearchParams(next);
  };

  const clearSearch = () => {
    setLocalSearch('');
    const next = new URLSearchParams(searchParams);
    next.delete('search');
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div>
        <div className="text-royal-600 font-extrabold text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#FF1D6B]" />
          Verified Clinical Specialities
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Speciality Departments Directory
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
          Browse clinical departments with accredited doctors currently on duty. Select a speciality to view partner hospitals and book instant OPD consultations.
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl relative">
            <Search className="w-4 h-4 text-royal-600 shrink-0" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search speciality by name, clinical focus, or symptoms..."
              className="w-full text-sm bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none font-medium pr-6"
            />
            {localSearch && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 text-slate-400 hover:text-slate-600 p-0.5"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button type="submit" size="md" className="bg-royal-600 hover:bg-royal-700 font-bold">
            Search
          </Button>
          {search && (
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={clearSearch}
              className="text-slate-500"
            >
              <RotateCcw className="w-4 h-4 mr-1.5" /> Reset
            </Button>
          )}
        </form>

        {/* Category Pills */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 flex-wrap gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-royal-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Specialities ({departments?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('GENERAL')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === 'GENERAL'
                  ? 'bg-royal-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              General Care
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter('ADVANCED')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                categoryFilter === 'ADVANCED'
                  ? 'bg-royal-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Advanced Care
            </button>
          </div>

          <div className="text-xs text-slate-500 font-semibold">
            Showing <strong className="text-slate-900">{filteredDepartments.length}</strong> active departments
          </div>
        </div>
      </div>

      {/* Departments Listing Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-64 bg-slate-100 rounded-2xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 p-8 space-y-3">
          <Stethoscope className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900">No Matching Specialities Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {search
              ? `No active departments match "${search}". Try searching for another medical term or reset filters.`
              : 'There are currently no active departments available.'}
          </p>
          {search && (
            <Button variant="outline" size="sm" onClick={clearSearch} className="mt-2">
              Clear Search Filter
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredDepartments.map((dept) => {
            const hasCustomImage = Boolean(dept.imageUrl);
            const mediaUrl = hasCustomImage ? getMediaUrl(dept.imageUrl) : '';
            const displayName = friendlyDeptNames[dept.slug] || dept.name;
            const docCount = (dept as any).doctorCount;

            return (
              <Card
                key={dept.id || dept.slug}
                hover
                className="flex flex-col h-full rounded-2xl border-slate-200 overflow-hidden group transition-all duration-200 hover:border-royal-400"
              >
                {/* Department Header / Image */}
                <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                  {hasCustomImage ? (
                    <img
                      src={mediaUrl}
                      alt={displayName}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-royal-50 via-slate-50 to-white flex items-center justify-center">
                      <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-royal-100 flex items-center justify-center text-royal-600 group-hover:scale-110 transition-transform">
                        {deptIcons[dept.slug] || <Activity className="w-7 h-7 text-royal-600" />}
                      </div>
                    </div>
                  )}

                  {/* Doctor Count Badge */}
                  {docCount !== undefined && docCount > 0 && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="royal" className="text-[11px] font-black shadow-sm">
                        <Users className="w-3 h-3 mr-1 inline" />
                        {docCount} Specialist{docCount > 1 ? 's' : ''}
                      </Badge>
                    </div>
                  )}
                </div>

                {/* Card Content */}
                <CardContent className="flex-1 flex flex-col justify-between p-5 space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[10px] uppercase font-extrabold tracking-wider text-royal-600">
                      Code: {dept.code || dept.slug.toUpperCase()}
                    </div>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-royal-600 transition-colors">
                      {displayName}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {dept.description || 'Specialized outpatient clinical consultations and medical care.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <Link
                      to={`/hospitals?department=${dept.slug}`}
                      className="w-full inline-block"
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-center font-bold text-royal-600 border-royal-200 hover:bg-royal-50"
                      >
                        <span>View Hospitals & Doctors</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
