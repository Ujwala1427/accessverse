import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  MapPin,
  AlertTriangle,
  PlusCircle,
  Clock,
  CheckCircle2,
  Users,
  Brain,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useBarriers } from '../context/BarrierContext';
import { journeyApi, analyticsApi } from '../services/api';
import { SavedJourney, DeepMemoryStats } from '../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { barriers } = useBarriers();
  const [journeys, setJourneys] = useState<SavedJourney[]>([]);
  const [stats, setStats] = useState<DeepMemoryStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      journeyApi.getAll().catch(() => []),
      analyticsApi.getDeepMemory().catch(() => null),
    ]).then(([jList, deepStats]) => {
      setJourneys(jList);
      setStats(deepStats);
      setLoading(false);
    });
  }, []);

  const activeBarriers = barriers.filter((b) => b.status === 'active');
  const resolvedBarriers = barriers.filter((b) => b.status === 'resolved');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-elevated border border-softborder flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-secondary">
              Community Navigator Hub
            </span>
            <span className="text-muted">•</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-sage font-semibold text-primary capitalize">
              {user?.mobilityProfile.replace('_', ' ') || 'All Profiles'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-charcoal">
            Welcome back, {user?.name || 'Explorer'}
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-xl">
            You are helping shape safe, barrier-free pedestrian navigation for everyone in your city.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/report"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-barrier text-white text-xs font-bold shadow-subtle hover:bg-barrier-hover transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Barrier</span>
          </Link>
          <Link
            to="/planner"
            className="flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition"
          >
            <Compass className="w-4 h-4" />
            <span>Plan Journey</span>
          </Link>
        </div>
      </div>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-softborder shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Active Barriers</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            {stats?.summary.activeBarriers ?? activeBarriers.length}
          </p>
          <span className="text-[11px] text-muted">Protected in real-time</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-softborder shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Resolved Paths</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            {stats?.summary.resolvedBarriers ?? resolvedBarriers.length}
          </p>
          <span className="text-[11px] text-emerald-700 font-medium">Verified cleared</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-softborder shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">My Journeys</span>
            <MapPin className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            {journeys.length}
          </p>
          <span className="text-[11px] text-muted">Recorded journeys</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-softborder shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-primary">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Verifications</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            {stats?.summary.totalVerifications ?? 35}
          </p>
          <span className="text-[11px] text-muted">Community votes</span>
        </div>
      </div>

      {/* Main Content Layout: Active Barriers vs Recent Journeys */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): Nearby Reported Barriers */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-barrier" />
              <h2 className="text-xl font-serif font-bold text-charcoal">
                Active Community Barriers
              </h2>
            </div>
            <Link
              to="/community"
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1"
            >
              <span>View All Barriers</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {activeBarriers.slice(0, 5).map((barrier) => (
              <div
                key={barrier.id}
                className="bg-white p-4 rounded-2xl border border-softborder hover:border-secondary transition shadow-subtle flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
                      {barrier.category}
                    </span>
                    <span className="text-[11px] text-muted capitalize font-medium">
                      {barrier.severity} severity
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-charcoal leading-snug">
                    {barrier.description}
                  </p>
                  <p className="text-[11px] text-muted truncate">
                    📍 {barrier.address || `Coords (${barrier.lat.toFixed(4)}, ${barrier.lng.toFixed(4)})`}
                  </p>
                </div>

                <div className="text-right flex-shrink-0 space-y-2">
                  <span className="inline-block text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                    ✓ {barrier.verificationCount} verified
                  </span>
                  <div>
                    <Link
                      to={`/map?focus=${barrier.id}&lat=${barrier.lat}&lng=${barrier.lng}`}
                      className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 justify-end"
                    >
                      <span>Show on Map</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Recent Journeys & AI Shortcut */}
        <div className="space-y-6">
          {/* AI Assistant Quick Card */}
          <div className="bg-sage-light/70 p-5 rounded-2xl border border-sage space-y-3">
            <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-warning" />
              <span>Gemini Accessibility AI</span>
            </div>
            <h3 className="text-lg font-serif font-bold text-charcoal">
              Unsure if a path is step-free?
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              Ask ACCESSVERSE AI about route steepness, curb status, and elevator reliability.
            </p>
            <Link
              to="/ai-assistant"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition"
            >
              <span>Consult Assistant</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Recent Journeys */}
          <div className="bg-white p-5 rounded-2xl border border-softborder shadow-subtle space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-bold text-charcoal">
                My Recent Journeys
              </h3>
              <Link to="/history" className="text-xs text-primary font-semibold hover:underline">
                History
              </Link>
            </div>

            {journeys.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted space-y-2">
                <p>No saved journeys recorded yet.</p>
                <Link
                  to="/planner"
                  className="inline-block text-xs font-semibold text-primary hover:underline"
                >
                  Plan your first accessible trip →
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {journeys.slice(0, 3).map((j) => (
                  <div key={j.id} className="p-3 rounded-xl bg-background border border-softborder space-y-1">
                    <p className="text-xs font-bold text-charcoal truncate">{j.title}</p>
                    <div className="flex items-center justify-between text-[11px] text-muted">
                      <span>{(j.distanceMeters / 1000).toFixed(2)} km</span>
                      <span className="text-emerald-700 font-medium">
                        🛡️ {j.barriersAvoidedCount} obstacle(s) avoided
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

