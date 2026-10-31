import React, { useState, useEffect } from 'react';
import {
  CloudRain,
  Sun,
  AlertTriangle,
  ShieldCheck,
  Thermometer,
  Wind,
  Droplets,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MapPin,
  RefreshCw
} from 'lucide-react';
import { weatherApi } from '../services/api';
import { RouteWeatherImpact } from '../types';

interface RouteWeatherSummaryProps {
  origin: { lat: number; lng: number; name?: string };
  destination: { lat: number; lng: number; name?: string };
  className?: string;
}

export const RouteWeatherSummary: React.FC<RouteWeatherSummaryProps> = ({
  origin,
  destination,
  className = ''
}) => {
  const [data, setData] = useState<RouteWeatherImpact | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const fetchRouteWeather = async () => {
    if (!origin || !destination) return;
    setLoading(true);
    setError(null);
    try {
      const result = await weatherApi.getRouteWeather({
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng }
      });
      setData(result);
    } catch (err: any) {
      console.error('[RouteWeatherSummary] Error:', err);
      setError(err.response?.data?.error || err.message || 'Route weather unavailable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (origin && destination) {
      fetchRouteWeather();
    }
  }, [origin?.lat, origin?.lng, destination?.lat, destination?.lng]);

  if (loading && !data) {
    return (
      <div className={`p-3 rounded-xl bg-sage/20 border border-softborder text-xs text-muted flex items-center gap-2 ${className}`}>
        <RefreshCw className="w-3.5 h-3.5 animate-spin text-primary" />
        <span>Evaluating atmospheric hazards along path...</span>
      </div>
    );
  }

  if (error || !data) {
    return null; // Silently omit or show subtle retry if unavailable
  }

  const { corridorSummary, combinedRisks, originSample, destinationSample, attribution, disclaimer } = data;
  const isHighRisk = corridorSummary.overallRiskLevel === 'high' || corridorSummary.overallRiskLevel === 'severe';
  const isModerateRisk = corridorSummary.overallRiskLevel === 'moderate';

  return (
    <div className={`p-3.5 rounded-2xl border transition-all ${
      isHighRisk
        ? 'bg-rose-50/90 border-rose-200 text-rose-950'
        : isModerateRisk
        ? 'bg-amber-50/90 border-amber-200 text-amber-950'
        : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
    } ${className}`}>
      {/* Top Banner Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {corridorSummary.hasActiveRisks ? (
            <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${isHighRisk ? 'text-rose-600' : 'text-amber-600'}`} />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          )}
          <div className="truncate">
            <span className="font-bold text-xs">
              Corridor Weather: {corridorSummary.averageTemp}°C · {corridorSummary.originCondition}
            </span>
            <span className="text-[11px] block text-muted truncate">
              {corridorSummary.hasActiveRisks
                ? `${combinedRisks.length} weather accessibility risk(s) identified along route`
                : 'Favourable weather along route corridor'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDetailsOpen(!detailsOpen)}
          className="text-xs font-semibold px-2 py-1 rounded-lg bg-white/80 hover:bg-white text-charcoal border border-softborder flex items-center gap-1 flex-shrink-0"
        >
          <span>{detailsOpen ? 'Hide' : 'Inspect'}</span>
          {detailsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {/* Collapsible Corridor Details */}
      {detailsOpen && (
        <div className="mt-3 pt-3 border-t border-black/10 space-y-3 text-xs">
          {/* Segment Comparison (Origin vs Destination) */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 bg-white/90 rounded-xl border border-softborder space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                <MapPin className="w-3 h-3 text-primary" />
                Pickup Location
              </span>
              <p className="font-bold text-charcoal font-serif">
                {originSample.current.temperature.toFixed(1)}°C · {originSample.current.weatherCondition}
              </p>
              <p className="text-[10px] text-muted">
                Precip: {originSample.current.precipitation}mm · Wind: {originSample.current.windSpeed} km/h
              </p>
            </div>

            <div className="p-2.5 bg-white/90 rounded-xl border border-softborder space-y-0.5">
              <span className="text-[10px] font-bold uppercase text-muted flex items-center gap-1">
                <MapPin className="w-3 h-3 text-secondary" />
                Destination
              </span>
              <p className="font-bold text-charcoal font-serif">
                {destinationSample.current.temperature.toFixed(1)}°C · {destinationSample.current.weatherCondition}
              </p>
              <p className="text-[10px] text-muted">
                Precip: {destinationSample.current.precipitation}mm · Wind: {destinationSample.current.windSpeed} km/h
              </p>
            </div>
          </div>

          {/* Active Risks Detail */}
          {combinedRisks.length > 0 && (
            <div className="space-y-1.5">
              <span className="font-bold text-[11px] uppercase tracking-wider block">
                Atmospheric Risks Impacting This Journey:
              </span>
              {combinedRisks.map((risk, i) => (
                <div key={i} className="p-2 rounded-lg bg-white/90 border border-softborder text-[11px]">
                  <p className="font-bold text-charcoal">{risk.title}</p>
                  <p className="text-muted leading-relaxed mt-0.5">{risk.description}</p>
                </div>
              ))}
            </div>
          )}

          {/* Regulatory Disclaimer */}
          <p className="text-[9px] text-muted italic leading-normal pt-1">
            *{disclaimer}
          </p>

          {/* Attribution */}
          <div className="flex justify-end pt-1">
            <a
              href={attribution.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] text-secondary hover:underline"
            >
              <span>{attribution.text}</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

