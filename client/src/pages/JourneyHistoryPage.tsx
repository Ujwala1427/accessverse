import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Compass,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { journeyApi } from '../services/api';
import { SavedJourney } from '../types';
import { useAuth } from '../context/AuthContext';

export const JourneyHistoryPage: React.FC = () => {
  const { user } = useAuth();
  const [journeys, setJourneys] = useState<SavedJourney[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    journeyApi
      .getAll()
      .then(setJourneys)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Clock className="w-5 h-5 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Personal Navigational Memory
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          Journey History
        </h1>
        <p className="text-sm text-muted">
          Review your past accessible routes, distance covered, and obstacles successfully navigated around.
        </p>
      </div>

      {!user ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-softborder space-y-3">
          <Compass className="w-12 h-12 text-muted mx-auto" />
          <h2 className="text-xl font-serif font-bold text-charcoal">Sign In to View History</h2>
          <p className="text-xs text-muted max-w-sm mx-auto">
            Log in to your ACCESSVERSE account to preserve and reopen your accessible travel records.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition"
          >
            Sign In
          </Link>
        </div>
      ) : loading ? (
        <div className="text-center py-12 text-xs text-muted">Loading journey archives...</div>
      ) : journeys.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-softborder space-y-3">
          <MapPin className="w-12 h-12 text-muted mx-auto" />
          <h2 className="text-xl font-serif font-bold text-charcoal">No Journeys Recorded Yet</h2>
          <p className="text-xs text-muted max-w-sm mx-auto">
            When you plan a journey and click "Save Journey", it will be archived here for one-click reopening.
          </p>
          <Link
            to="/planner"
            className="inline-block px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition"
          >
            Plan Your First Journey
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {journeys.map((j) => (
            <div
              key={j.id}
              className="bg-white p-6 rounded-3xl border border-softborder shadow-subtle hover:border-secondary transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sage text-primary capitalize">
                    {j.mobilityProfile.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] text-muted">
                    {new Date(j.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-lg font-serif font-bold text-charcoal">{j.title}</h3>

                <div className="space-y-1.5 text-xs text-charcoal-muted">
                  <p className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                    <strong>From:</strong> {j.originName}
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-secondary flex-shrink-0" />
                    <strong>To:</strong> {j.destName}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-background border border-softborder flex items-center justify-between text-xs">
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted">Distance</p>
                    <p className="font-bold text-charcoal">{(j.distanceMeters / 1000).toFixed(2)} km</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted">Est. Time</p>
                    <p className="font-bold text-charcoal">~{Math.round(j.durationSeconds / 60)} mins</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-semibold text-muted">Bypassed</p>
                    <p className="font-bold text-emerald-700">🛡️ {j.barriersAvoidedCount} barriers</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-softborder">
                <Link
                  to={`/map?originLat=${j.originLat}&originLng=${j.originLng}&destLat=${j.destLat}&destLng=${j.destLng}`}
                  className="w-full py-2 px-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover flex items-center justify-center gap-1.5 transition"
                >
                  <span>Reopen on Live Map</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

