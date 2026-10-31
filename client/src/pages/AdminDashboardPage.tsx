import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  RefreshCw,
  MapPin,
  ExternalLink,
  Eye,
  Filter
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBarriers } from '../context/BarrierContext';
import { barrierApi } from '../services/api';

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { barriers, refreshBarriers, updateBarrierStatus } = useBarriers();

  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-xs text-muted space-y-4">
        <ShieldCheck className="w-12 h-12 text-barrier mx-auto" />
        <h2 className="text-xl font-serif font-bold text-charcoal">Admin Access Required</h2>
        <p>This portal is reserved for accessibility auditors and platform moderators.</p>
        <Link
          to="/login"
          className="inline-block px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
        >
          Sign in as Admin
        </Link>
      </div>
    );
  }

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    setActionLoadingId(id);
    const newStatus = currentStatus === 'active' ? 'resolved' : 'active';
    try {
      await updateBarrierStatus(id, newStatus);
    } catch (e) {
      console.error(e);
      alert('Failed to update status.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this barrier report?')) return;
    setActionLoadingId(id);
    try {
      await barrierApi.delete(id);
      await refreshBarriers();
    } catch (e) {
      console.error(e);
      alert('Failed to delete barrier.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = barriers.filter((b) => {
    if (filterStatus === 'all') return true;
    return b.status === filterStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              City Infrastructure & Moderation Portal
            </span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-charcoal">
            Accessibility Moderation Dashboard
          </h1>
          <p className="text-sm text-muted">
            Audit ground reports, verify municipal repair resolutions, and manage duplicate obstacles.
          </p>
        </div>

        <button
          onClick={() => refreshBarriers()}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-softborder text-xs font-semibold text-charcoal hover:bg-slate-50 transition shadow-subtle"
        >
          <RefreshCw className="w-3.5 h-3.5 text-primary" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {['all', 'active', 'resolved'].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize transition ${
              filterStatus === s
                ? 'bg-primary text-white shadow-subtle'
                : 'bg-white border border-softborder text-charcoal hover:bg-sage/30'
            }`}
          >
            {s} ({barriers.filter((b) => (s === 'all' ? true : b.status === s)).length})
          </button>
        ))}
      </div>

      {/* Moderation Table */}
      <div className="bg-white rounded-3xl border border-softborder shadow-elevated overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-background border-b border-softborder text-muted uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4">Category & Details</th>
                <th className="py-3.5 px-4">Coordinates / Address</th>
                <th className="py-3.5 px-4">Severity</th>
                <th className="py-3.5 px-4">Reported By</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Moderator Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-softborder">
              {filtered.map((b) => {
                const isResolved = b.status === 'resolved';
                return (
                  <tr key={b.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-bold text-charcoal">{b.category}</div>
                      <p className="text-muted line-clamp-2 mt-0.5">{b.description}</p>
                      {b.imageUrl && (
                        <a
                          href={b.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] text-primary underline mt-1"
                        >
                          <Eye className="w-3 h-3" /> View Photo
                        </a>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[11px] text-charcoal">
                      <p>{b.lat.toFixed(5)}, {b.lng.toFixed(5)}</p>
                      <p className="font-sans text-[10px] text-muted truncate max-w-[180px]">{b.address || 'Corridor'}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="capitalize font-semibold text-charcoal px-2 py-0.5 rounded-full bg-slate-100 text-[10px]">
                        {b.severity}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-charcoal">{b.userName}</p>
                      <p className="text-[10px] text-muted">{new Date(b.createdAt).toLocaleDateString()}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          isResolved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleToggleStatus(b.id, b.status)}
                        disabled={actionLoadingId === b.id}
                        className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition ${
                          isResolved
                            ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {isResolved ? 'Re-activate' : 'Mark Resolved'}
                      </button>

                      <button
                        onClick={() => handleDelete(b.id)}
                        disabled={actionLoadingId === b.id}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
                        title="Delete Report"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

