import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ListOrdered,
  Layers,
  Building2,
  FlaskConical,
  Search,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sliders,
} from 'lucide-react';
import { superAdminApi } from '../../api/superAdmin.api';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card, CardHeader, CardContent } from '../ui/Card';
import { useToast } from '../ui/Toast';

type PriorityCategory = 'departments' | 'hospitals' | 'labs';

interface PriorityItem {
  id?: string;
  slug?: string;
  name: string;
  code?: string;
  city?: string;
  priority: number;
  rating?: number;
  status?: string;
  type?: string;
  hospital?: { name?: string };
  _count?: { doctors?: number; appointments?: number; tests?: number };
}

export const SuperAdminPriorityManagement: React.FC = () => {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [activeCategory, setActiveCategory] = useState<PriorityCategory>('departments');
  const [searchQuery, setSearchQuery] = useState('');
  const [localItems, setLocalItems] = useState<PriorityItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Fetch priorities for active category
  const { data: serverItems = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['super-admin-priorities', activeCategory, searchQuery],
    queryFn: () => superAdminApi.getPriorities(activeCategory, searchQuery || undefined),
  });

  // Sync server items to local state for live reordering
  useEffect(() => {
    if (serverItems) {
      const sorted = [...serverItems].sort((a, b) => {
        if ((a.priority ?? 100) !== (b.priority ?? 100)) {
          return (a.priority ?? 100) - (b.priority ?? 100);
        }
        return (a.name || '').localeCompare(b.name || '');
      });
      setLocalItems(sorted);
      setHasUnsavedChanges(false);
    }
  }, [serverItems]);

  // Mutation to persist priorities
  const updateMutation = useMutation({
    mutationFn: (payload: Array<{ id?: string; slug?: string; priority: number }>) =>
      superAdminApi.updatePriorities(activeCategory, payload),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['super-admin-priorities'] });
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['hospitals'] });
      queryClient.invalidateQueries({ queryKey: ['approved-labs-homepage'] });
      queryClient.invalidateQueries({ queryKey: ['approved-labs'] });
      toast.success(
        'Priorities Saved Successfully',
        `Display priority order updated for ${res.updatedCount} ${activeCategory}. Changes reflect live on patient dashboard.`
      );
      setHasUnsavedChanges(false);
    },
    onError: (err: any) => {
      toast.error('Priority Update Failed', err.message || 'Could not update priorities');
    },
  });

  // Handle single priority input change
  const handlePriorityChange = (index: number, newPriority: number) => {
    const safeVal = Math.max(1, Math.floor(newPriority) || 1);
    const updated = [...localItems];
    updated[index] = { ...updated[index], priority: safeVal };
    setLocalItems(updated);
    setHasUnsavedChanges(true);
  };

  // Move item up (swap priorities)
  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...localItems];
    const prev = updated[index - 1];
    const curr = updated[index];

    // Swap positions and ensure higher item gets lower rank number (1 comes before 2)
    const prevPriority = prev.priority ?? (index);
    const currPriority = curr.priority ?? (index + 1);

    if (currPriority >= prevPriority) {
      curr.priority = prevPriority;
      prev.priority = Math.max(currPriority, prevPriority + 1);
    } else {
      const temp = curr.priority;
      curr.priority = prev.priority;
      prev.priority = temp;
    }

    updated[index - 1] = curr;
    updated[index] = prev;

    setLocalItems(updated);
    setHasUnsavedChanges(true);
  };

  // Move item down (swap priorities)
  const handleMoveDown = (index: number) => {
    if (index >= localItems.length - 1) return;
    const updated = [...localItems];
    const next = updated[index + 1];
    const curr = updated[index];

    const nextPriority = next.priority ?? (index + 2);
    const currPriority = curr.priority ?? (index + 1);

    if (currPriority <= nextPriority) {
      curr.priority = nextPriority;
      next.priority = Math.min(currPriority, nextPriority - 1);
    } else {
      const temp = curr.priority;
      curr.priority = next.priority;
      next.priority = temp;
    }

    updated[index + 1] = curr;
    updated[index] = next;

    setLocalItems(updated);
    setHasUnsavedChanges(true);
  };

  // Auto-normalize priorities to clean 1..N sequence
  const handleAutoNormalize = () => {
    const updated = localItems.map((item, idx) => ({
      ...item,
      priority: idx + 1,
    }));
    setLocalItems(updated);
    setHasUnsavedChanges(true);
    toast.success('Sequence Re-Indexed', 'Items ordered sequentially 1 to ' + updated.length + '. Click Save to persist.');
  };

  // Save all priorities
  const handleSaveAll = () => {
    const payload = localItems.map((item) => ({
      id: item.id,
      slug: item.slug,
      priority: item.priority ?? 100,
    }));
    updateMutation.mutate(payload);
  };

  // Category labels and icons
  const categories: Array<{ id: PriorityCategory; label: string; icon: React.ReactNode }> = [
    { id: 'departments', label: 'Clinical Departments', icon: <Layers className="w-4 h-4 text-royal-600" /> },
    { id: 'hospitals', label: 'Partner Hospitals', icon: <Building2 className="w-4 h-4 text-emerald-600" /> },
    { id: 'labs', label: 'Diagnostic Laboratories', icon: <FlaskConical className="w-4 h-4 text-purple-600" /> },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Sliders className="w-6 h-6 text-royal-600" />
              Priority Management
            </h2>
            <Badge variant="purple" className="text-xs font-bold">
              Super Admin Exclusive
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Configure display ordering across the patient homepage and listings. Items with higher priority (Rank 1, 2, 3...) appear first. When priorities match, secondary alphabetical or rating sort order applies.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAutoNormalize}
            className="text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border-slate-300"
            title="Sequentially re-index visible items as 1, 2, 3..."
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1 text-slate-500" /> Auto-Sequence (1..N)
          </Button>

          <Button
            size="sm"
            onClick={handleSaveAll}
            disabled={!hasUnsavedChanges || updateMutation.isPending}
            className="bg-royal-600 hover:bg-royal-700 text-white font-extrabold text-xs shadow-md"
          >
            <Save className="w-3.5 h-3.5 mr-1" />
            {updateMutation.isPending ? 'Saving...' : 'Save Priority Changes'}
          </Button>
        </div>
      </div>

      {/* CATEGORY SWITCHER & SEARCH */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="inline-flex bg-slate-100 p-1 rounded-2xl border border-slate-200 shadow-2xs">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                setSearchQuery('');
              }}
              className={`flex items-center gap-2 py-2 px-4 rounded-xl text-xs font-bold transition-all ${
                activeCategory === cat.id
                  ? 'bg-white text-royal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input (Case-Insensitive) */}
        <div className="relative min-w-[280px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder={`Search ${activeCategory} (case-insensitive)...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-royal-500 bg-white"
          />
        </div>
      </div>

      {hasUnsavedChanges && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-800 animate-pulse">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>You have unsaved priority adjustments. Click <strong>"Save Priority Changes"</strong> to persist them to the database.</span>
          </div>
          <Button
            size="sm"
            onClick={handleSaveAll}
            isLoading={updateMutation.isPending}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
          >
            Save Now
          </Button>
        </div>
      )}

      {/* ITEMS TABLE */}
      <Card className="rounded-2xl border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 w-16 text-center">Order</th>
                <th className="px-5 py-3.5 w-36">Priority (1 = Top)</th>
                <th className="px-5 py-3.5">
                  {activeCategory === 'departments' ? 'Department' : activeCategory === 'hospitals' ? 'Hospital' : 'Laboratory'}
                </th>
                <th className="px-5 py-3.5">Details</th>
                <th className="px-5 py-3.5 text-center">Association</th>
                <th className="px-5 py-3.5 text-right">Reorder Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    Loading priority records...
                  </td>
                </tr>
              ) : localItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    No matching records found for "{searchQuery}".
                  </td>
                </tr>
              ) : (
                localItems.map((item, idx) => {
                  const displayRank = idx + 1;
                  const itemPriority = item.priority ?? 100;

                  return (
                    <tr key={item.id || item.slug || idx} className="hover:bg-slate-50/80 transition-colors">
                      {/* Visual Position Badge */}
                      <td className="px-5 py-3.5 text-center">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-black text-xs">
                          #{displayRank}
                        </span>
                      </td>

                      {/* Direct Priority Input */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            max="999"
                            value={itemPriority}
                            onChange={(e) => handlePriorityChange(idx, Number(e.target.value))}
                            className="w-16 px-2 py-1.5 rounded-lg border border-slate-300 font-mono font-bold text-center text-xs text-royal-700 focus:outline-none focus:ring-2 focus:ring-royal-500 bg-white"
                          />
                          <span className="text-[10px] text-slate-400 font-semibold">Rank</span>
                        </div>
                      </td>

                      {/* Title & Slug */}
                      <td className="px-5 py-3.5">
                        <div className="font-bold text-slate-900 text-sm">{item.name}</div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {item.slug || item.code || item.id}
                        </div>
                      </td>

                      {/* Details / City / Type */}
                      <td className="px-5 py-3.5 text-slate-600">
                        {activeCategory === 'departments' && (
                          <span className="text-slate-500 truncate max-w-xs block text-xs">
                            {item.code ? `Code: ${item.code}` : 'Clinical Specialty'}
                          </span>
                        )}
                        {activeCategory === 'hospitals' && (
                          <div className="text-xs">
                            <span className="font-semibold text-slate-800">{item.city || 'N/A'}</span>
                            {item.rating && (
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-bold text-[10px]">
                                ★ {item.rating}
                              </span>
                            )}
                          </div>
                        )}
                        {activeCategory === 'labs' && (
                          <div className="text-xs">
                            <span className="font-semibold text-slate-800">{item.city || 'N/A'}</span>
                            <span className="ml-2 text-slate-400">({item.type || 'HOSPITAL'})</span>
                          </div>
                        )}
                      </td>

                      {/* Count / Associations */}
                      <td className="px-5 py-3.5 text-center">
                        {activeCategory === 'departments' && (
                          <Badge variant="info" className="text-[10px] font-bold">
                            {(item._count?.doctors ?? 0)} Active Doctor(s)
                          </Badge>
                        )}
                        {activeCategory === 'hospitals' && (
                          <Badge variant="success" className="text-[10px] font-bold">
                            {(item._count?.doctors ?? 0)} Doctors
                          </Badge>
                        )}
                        {activeCategory === 'labs' && (
                          <Badge variant="purple" className="text-[10px] font-bold">
                            {(item._count?.tests ?? 0)} Tests
                          </Badge>
                        )}
                      </td>

                      {/* Quick Move Up/Down Controls */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveUp(idx)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-royal-600 hover:bg-royal-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                            title="Move Up (Increase Priority)"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx >= localItems.length - 1}
                            onClick={() => handleMoveDown(idx)}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-royal-600 hover:bg-royal-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                            title="Move Down (Decrease Priority)"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
