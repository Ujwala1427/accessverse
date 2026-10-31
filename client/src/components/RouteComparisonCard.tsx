import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Sparkles,
  BookmarkCheck,
  ChevronRight,
  ShieldCheck,
  Info
} from 'lucide-react';
import { RoutePlanResponse } from '../types';
import { aiApi, journeyApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { RouteWeatherSummary } from './RouteWeatherSummary';

interface RouteComparisonCardProps {
  planData: RoutePlanResponse;
  originName: string;
  destName: string;
  onClear: () => void;
}

export const RouteComparisonCard: React.FC<RouteComparisonCardProps> = ({
  planData,
  originName,
  destName,
  onClear,
}) => {
  const { user } = useAuth();
  const [aiExplanation, setAiExplanation] = useState<string | null>(
    planData.aiExplanation?.explanation || null
  );
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { originalRoute, alternativeRoute, blockingBarriers, isBlocked, mobilityProfile } = planData;

  const originalDistanceKm = (originalRoute.distance / 1000).toFixed(2);
  const originalTimeMin = Math.round(originalRoute.duration / 60);

  const altDistanceKm = alternativeRoute ? (alternativeRoute.distance / 1000).toFixed(2) : originalDistanceKm;
  const altTimeMin = alternativeRoute ? Math.round(alternativeRoute.duration / 60) : originalTimeMin;

  const diffDistanceM = alternativeRoute ? Math.round(alternativeRoute.distance - originalRoute.distance) : 0;
  const diffTimeMin = alternativeRoute ? Math.round((alternativeRoute.duration - originalRoute.duration) / 60) : 0;

  const handleAskAiExplanation = async () => {
    if (aiExplanation) return;
    setIsLoadingAi(true);
    try {
      const res = await aiApi.explainRoute({
        originalRoute,
        alternativeRoute,
        blockingBarriers,
        mobilityProfile,
      });
      setAiExplanation(res.explanation);
    } catch (err) {
      console.error('Failed to get AI explanation:', err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleSaveJourney = async () => {
    if (!user) {
      alert('Please sign in to save your journey history.');
      return;
    }
    setIsSaving(true);
    try {
      await journeyApi.save({
        title: `${originName.split(',')[0]} to ${destName.split(',')[0]}`,
        originName,
        originLat: originalRoute.geometry.coordinates[0][1],
        originLng: originalRoute.geometry.coordinates[0][0],
        destName,
        destLat: originalRoute.geometry.coordinates[originalRoute.geometry.coordinates.length - 1][1],
        destLng: originalRoute.geometry.coordinates[originalRoute.geometry.coordinates.length - 1][0],
        mobilityProfile,
        distanceMeters: alternativeRoute ? alternativeRoute.distance : originalRoute.distance,
        durationSeconds: alternativeRoute ? alternativeRoute.duration : originalRoute.duration,
        barriersAvoidedCount: blockingBarriers.length,
        originalRoute,
        alternativeRoute,
      });
      setIsSaved(true);
    } catch (err) {
      console.error('Error saving journey:', err);
      alert('Could not save journey.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-elevated border border-softborder p-4 sm:p-5 space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-softborder">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Route Comparison & Barrier Analysis
          </span>
          <h3 className="text-base sm:text-lg font-serif font-bold text-charcoal">
            {isBlocked ? 'Accessibility Obstacles Detected — Safe Detour Active' : 'Path Clear & Accessible'}
          </h3>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-muted hover:text-charcoal px-2.5 py-1 rounded-md hover:bg-slate-100 transition"
        >
          Reset Route
        </button>
      </div>

      {/* Atmospheric & Weather Hazard Analysis along Route (Open-Meteo) */}
      <RouteWeatherSummary
        origin={{
          lat: originalRoute.geometry.coordinates[0][1],
          lng: originalRoute.geometry.coordinates[0][0],
          name: originName
        }}
        destination={{
          lat: originalRoute.geometry.coordinates[originalRoute.geometry.coordinates.length - 1][1],
          lng: originalRoute.geometry.coordinates[originalRoute.geometry.coordinates.length - 1][0],
          name: destName
        }}
      />

      {/* Comparison Grid (Mandatory Section 9) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Original Route (Red) */}
        <div
          className={`p-4 rounded-xl border transition-all ${
            isBlocked
              ? 'bg-rose-50/60 border-barrier/40 ring-1 ring-barrier/30'
              : 'bg-emerald-50/60 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isBlocked
                  ? 'bg-barrier text-white'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              {isBlocked ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Original Route (Blocked)
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Direct Clear Route
                </>
              )}
            </span>
            <span className="text-xs font-semibold text-muted">Red Route</span>
          </div>

          <div className="flex items-baseline gap-3 my-2">
            <div className="text-2xl font-bold font-serif text-charcoal">
              {originalDistanceKm} <span className="text-sm font-sans font-normal text-muted">km</span>
            </div>
            <div className="flex items-center gap-1 text-sm font-medium text-muted">
              <Clock className="w-4 h-4 text-muted" />
              ~{originalTimeMin} mins
            </div>
          </div>

          {isBlocked ? (
            <div className="mt-3 pt-2.5 border-t border-rose-200/60 space-y-1.5">
              <p className="text-xs font-semibold text-rose-900 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-barrier" />
                {blockingBarriers.length} active obstacle(s) along this path:
              </p>
              <div className="space-y-1">
                {blockingBarriers.map((b) => (
                  <div key={b.id} className="text-xs text-rose-800 bg-white/70 p-1.5 rounded-md border border-rose-200/50">
                    <span className="font-semibold text-barrier">[{b.category}]</span> {b.description}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-emerald-800 mt-2 flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Zero known barriers reported along this corridor.
            </p>
          )}
        </div>

        {/* Alternative Route (Green) */}
        {alternativeRoute && (
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-300 ring-1 ring-emerald-400/30">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-route-green text-white">
                <ShieldCheck className="w-3.5 h-3.5" />
                New Alternative Route (Safe)
              </span>
              <span className="text-xs font-semibold text-emerald-700">Green Route</span>
            </div>

            <div className="flex items-baseline gap-3 my-2">
              <div className="text-2xl font-bold font-serif text-emerald-950">
                {altDistanceKm} <span className="text-sm font-sans font-normal text-muted">km</span>
              </div>
              <div className="flex items-center gap-1 text-sm font-medium text-emerald-800">
                <Clock className="w-4 h-4 text-emerald-700" />
                ~{altTimeMin} mins
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-emerald-200 space-y-1.5 text-xs text-emerald-900">
              <p className="font-semibold flex items-center gap-1 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-route-green" />
                Bypasses all {blockingBarriers.length} reported barriers safely!
              </p>
              <p className="text-[11px] text-emerald-700">
                Trade-off: {diffDistanceM > 0 ? `+${diffDistanceM}m` : '0m'} ({diffTimeMin > 0 ? `+${diffTimeMin} min` : 'same time'}) for an uninterrupted, dignity-preserving journey.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* AI Accessibility Insight Section */}
      <div className="bg-sage-light/60 rounded-xl p-3.5 border border-sage">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-primary text-sage flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Gemini AI Accessibility Insight
            </span>
          </div>

          {!aiExplanation && (
            <button
              onClick={handleAskAiExplanation}
              disabled={isLoadingAi}
              className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1 transition"
            >
              {isLoadingAi ? 'Analyzing Path...' : 'Explain Route with AI'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {aiExplanation ? (
          <div className="text-xs text-charcoal leading-relaxed space-y-1 pt-1 border-t border-sage/60">
            <p className="whitespace-pre-line">{aiExplanation}</p>
          </div>
        ) : (
          <p className="text-xs text-muted">
            Click "Explain Route with AI" to receive a tailored pedestrian analysis detailing why this alternative route was chosen for your profile.
          </p>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-muted">
          Profile: <strong className="text-charcoal capitalize">{mobilityProfile.replace('_', ' ')}</strong>
        </span>

        <button
          onClick={handleSaveJourney}
          disabled={isSaved || isSaving}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
            isSaved
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-primary text-white hover:bg-primary-hover shadow-subtle'
          }`}
        >
          <BookmarkCheck className="w-4 h-4" />
          {isSaved ? 'Journey Saved to History' : isSaving ? 'Saving...' : 'Save Journey'}
        </button>
      </div>
    </div>
  );
};

