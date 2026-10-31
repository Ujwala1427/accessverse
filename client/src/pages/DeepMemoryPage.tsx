import React, { useEffect, useState } from 'react';
import {
  Brain,
  AlertTriangle,
  CheckCircle2,
  Users,
  MapPin,
  TrendingUp,
  Activity,
  Award,
  Clock,
  Layers
} from 'lucide-react';
import { analyticsApi } from '../services/api';
import { DeepMemoryStats } from '../types';

export const DeepMemoryPage: React.FC = () => {
  const [data, setData] = useState<DeepMemoryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .getDeepMemory()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-muted">
        Loading Deep Accessibility Memory...
      </div>
    );
  }

  const { summary, categoryStats, severityStats, recentBarriers, recentVerifications, topContributors } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Brain className="w-5 h-5 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Collective Spatial Intelligence
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          Deep Memory & City Accessibility Analytics
        </h1>
        <p className="text-sm text-muted max-w-2xl">
          Aggregated accessibility intelligence compiled from ground-level community observations and city mobility audits.
        </p>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-2">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Barriers Mapped</span>
            <Layers className="w-4 h-4 text-primary" />
          </div>
          <p className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
            {summary.totalBarriers}
          </p>
          <span className="text-xs text-muted">Permanent shared memory</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-2">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Active Obstacles</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-3xl sm:text-4xl font-serif font-bold text-barrier">
            {summary.activeBarriers}
          </p>
          <span className="text-xs text-muted">Active avoidance triggers</span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-2">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Resolved Paths</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-3xl sm:text-4xl font-serif font-bold text-route-green">
            {summary.resolvedBarriers}
          </p>
          <span className="text-xs text-emerald-700 font-semibold">
            {summary.resolutionRatePercent}% Resolution Rate
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-2">
          <div className="flex items-center justify-between text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Total Verifications</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
            {summary.totalVerifications}
          </p>
          <span className="text-xs text-muted">Peer-confirmed records</span>
        </div>
      </div>

      {/* Category Breakdown & Severity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Category Breakdown Bars (7 Cols) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-serif font-bold text-charcoal">
              Barrier Frequency by Category
            </h2>
            <span className="text-xs text-muted">Real database records</span>
          </div>

          <div className="space-y-4">
            {categoryStats.map((item) => {
              const maxCount = Math.max(...categoryStats.map((c) => c.count), 1);
              const percentage = Math.round((item.count / maxCount) * 100);
              return (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-charcoal">{item.category}</span>
                    <span className="text-muted font-mono">
                      {item.count} total ({item.activeCount} active, {item.resolvedCount} resolved)
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      style={{ width: `${(item.activeCount / item.count) * percentage}%` }}
                      className="bg-barrier h-full transition-all duration-500"
                      title="Active"
                    />
                    <div
                      style={{ width: `${(item.resolvedCount / item.count) * percentage}%` }}
                      className="bg-route-green h-full transition-all duration-500"
                      title="Resolved"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Severity Distribution & Top Contributors (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Top Community Contributors */}
          <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-warning" />
              <h2 className="text-lg font-serif font-bold text-charcoal">
                Community Mobility Champions
              </h2>
            </div>

            <div className="space-y-3">
              {topContributors.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-background border border-softborder text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-charcoal">{c.name}</p>
                      <p className="text-[10px] text-muted capitalize">{c.mobilityProfile.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <span className="font-bold text-primary">{c.reportsCount}</span> reports •{' '}
                    <span className="font-bold text-secondary">{c.verificationsCount}</span> votes
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Community Activity Stream */}
      <div className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-serif font-bold text-charcoal">
            Recent Ground Observations & Verification Activity
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Latest Obstacles Reported</h3>
            {recentBarriers.slice(0, 4).map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-background border border-softborder text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-barrier">[{b.category}]</span>
                  <span className="text-[10px] text-muted">{new Date(b.createdAt).toLocaleTimeString()}</span>
                </div>
                <p className="text-charcoal leading-snug line-clamp-2">{b.description}</p>
                <p className="text-[10px] text-muted">📍 {b.address || 'Corridor'}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Recent Community Verifications</h3>
            {recentVerifications.slice(0, 4).map((v) => (
              <div key={v.id} className="p-3 rounded-xl bg-background border border-softborder text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-800">
                    {v.userName} voted "{v.vote}"
                  </span>
                  <span className="text-[10px] text-muted">{new Date(v.createdAt).toLocaleTimeString()}</span>
                </div>
                <p className="text-charcoal-muted text-[11px]">On barrier: {v.category}</p>
                {v.comment && <p className="italic text-[11px] text-charcoal">"{v.comment}"</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

