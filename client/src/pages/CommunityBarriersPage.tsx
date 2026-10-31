import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  ThumbsUp,
  MapPin,
  ArrowRight,
  ShieldAlert,
  Clock
} from 'lucide-react';
import { useBarriers } from '../context/BarrierContext';
import { useAuth } from '../context/AuthContext';
import { BarrierCategory } from '../types';

export const CommunityBarriersPage: React.FC = () => {
  const {
    barriers,
    selectedCategory,
    selectedStatus,
    searchQuery,
    setSelectedCategory,
    setSelectedStatus,
    setSearchQuery,
    verifyBarrier,
  } = useBarriers();
  const { user } = useAuth();

  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const handleVote = async (id: string, vote: 'confirm' | 'resolved') => {
    if (!user) {
      alert('Please sign in to verify community reports.');
      return;
    }
    setVerifyingId(id);
    try {
      await verifyBarrier(id, vote);
    } catch (e: any) {
      alert(e.response?.data?.error || 'Could not record vote.');
    } finally {
      setVerifyingId(null);
    }
  };

  const categories: BarrierCategory[] = [
    'Broken Footpath',
    'Blocked Footpath',
    'Construction',
    'Stairs',
    'Inaccessible Ramp',
    'Uneven Surface',
    'Road Blockage',
    'Missing Tactile Path',
    'Unsafe Crossing',
    'Other',
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-5 h-5 text-secondary" />
            <span className="text-xs font-bold uppercase tracking-wider text-secondary">
              Shared Collective Memory
            </span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-charcoal">
            Community Accessibility Reports
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Explore, verify, and monitor obstacles reported by fellow citizens in real time.
          </p>
        </div>

        <Link
          to="/report"
          className="px-5 py-2.5 rounded-xl bg-barrier text-white text-xs font-bold shadow-subtle hover:bg-barrier-hover transition"
        >
          + Report New Barrier
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-softborder shadow-subtle space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by street name, obstacle category, or keyword..."
              className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-softborder w-full sm:w-auto">
            {['all', 'active', 'resolved'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedStatus(s)}
                className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                  selectedStatus === s
                    ? 'bg-primary text-white shadow-subtle'
                    : 'text-charcoal hover:bg-white'
                }`}
              >
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition ${
              selectedCategory === 'all'
                ? 'bg-secondary text-white'
                : 'bg-background hover:bg-sage/40 text-charcoal border border-softborder'
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition ${
                selectedCategory === c
                  ? 'bg-secondary text-white'
                  : 'bg-background hover:bg-sage/40 text-charcoal border border-softborder'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Barrier Cards Grid */}
      {barriers.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-softborder space-y-2">
          <ShieldAlert className="w-10 h-10 text-muted mx-auto" />
          <h3 className="text-lg font-serif font-bold text-charcoal">No Barriers Match Filter</h3>
          <p className="text-xs text-muted">Try resetting your search query or selecting a different category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {barriers.map((b) => {
            const isResolved = b.status === 'resolved';
            return (
              <div
                key={b.id}
                className="bg-white rounded-2xl p-5 border border-softborder shadow-subtle hover:border-secondary transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isResolved
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isResolved ? 'Resolved' : 'Active Hazard'}
                    </span>
                    <span className="text-[10px] font-semibold text-muted capitalize">
                      {b.severity} Severity
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-serif font-bold text-charcoal">{b.category}</h3>
                    <p className="text-xs text-muted mt-1 leading-relaxed line-clamp-3">
                      {b.description}
                    </p>
                  </div>

                  {b.imageUrl && (
                    <div className="rounded-xl overflow-hidden border border-softborder h-36">
                      <img src={b.imageUrl} alt={b.category} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="text-[11px] text-muted space-y-1 pt-1">
                    <p className="truncate">📍 {b.address || 'Reported along corridor'}</p>
                    <p className="font-mono text-[10px]">
                      {b.lat.toFixed(5)}, {b.lng.toFixed(5)}
                    </p>
                    <p className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Reported by {b.userName} • {new Date(b.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-softborder space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {b.verificationCount} verifications
                    </span>
                    <Link
                      to={`/map?focus=${b.id}&lat=${b.lat}&lng=${b.lng}`}
                      className="font-semibold text-primary hover:underline flex items-center gap-1"
                    >
                      <span>Show on Map</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  {!isResolved && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={verifyingId === b.id}
                        onClick={() => handleVote(b.id, 'confirm')}
                        className="py-1.5 px-2 rounded-lg bg-sage/40 hover:bg-sage text-primary text-xs font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <ThumbsUp className="w-3 h-3" /> Still Present
                      </button>
                      <button
                        type="button"
                        disabled={verifyingId === b.id}
                        onClick={() => handleVote(b.id, 'resolved')}
                        className="py-1.5 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Cleared
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

