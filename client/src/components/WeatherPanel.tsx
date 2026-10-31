import React, { useState, useEffect } from 'react';
import {
  Cloud,
  Sun,
  CloudSun,
  CloudRain,
  CloudDrizzle,
  CloudSnow,
  CloudLightning,
  CloudFog,
  Wind,
  Droplets,
  Thermometer,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Info,
  Clock,
  Compass
} from 'lucide-react';
import { weatherApi } from '../services/api';
import { LiveWeatherData, MobilityProfileType } from '../types';

interface WeatherPanelProps {
  latitude: number;
  longitude: number;
  locationName?: string;
  selectedMobilityProfile?: MobilityProfileType;
  className?: string;
  onRefresh?: () => void;
}

export const WeatherPanel: React.FC<WeatherPanelProps> = ({
  latitude,
  longitude,
  locationName,
  selectedMobilityProfile = 'manual_wheelchair',
  className = '',
  onRefresh
}) => {
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'hourly' | 'advisories'>('overview');

  const fetchWeather = async (lat: number, lng: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await weatherApi.getCurrent(lat, lng);
      setWeather(data);
      onRefresh?.();
    } catch (err: any) {
      console.error('[WeatherPanel] Failed to fetch weather:', err);
      setError(err.response?.data?.error || err.message || 'Unable to connect to Open-Meteo');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isNaN(latitude) && !isNaN(longitude)) {
      fetchWeather(latitude, longitude);
    }
  }, [latitude, longitude]);

  // Helper to render matching Lucide icon
  const renderWeatherIcon = (iconName: string, className = 'w-6 h-6') => {
    switch (iconName) {
      case 'Sun':
        return <Sun className={`${className} text-amber-500`} />;
      case 'CloudSun':
        return <CloudSun className={`${className} text-amber-500`} />;
      case 'Cloud':
        return <Cloud className={`${className} text-muted`} />;
      case 'CloudRain':
        return <CloudRain className={`${className} text-teal-600`} />;
      case 'CloudDrizzle':
        return <CloudDrizzle className={`${className} text-teal-500`} />;
      case 'CloudSnow':
        return <CloudSnow className={`${className} text-sky-400`} />;
      case 'CloudLightning':
        return <CloudLightning className={`${className} text-purple-600`} />;
      case 'CloudFog':
        return <CloudFog className={`${className} text-gray-400`} />;
      default:
        return <CloudSun className={`${className} text-amber-500`} />;
    }
  };

  if (loading && !weather) {
    return (
      <div className={`bg-white rounded-2xl border border-softborder p-4 shadow-subtle ${className}`}>
        <div className="flex items-center gap-2.5 text-xs text-muted">
          <RefreshCw className="w-4 h-4 animate-spin text-primary" />
          <span>Retrieving live atmospheric conditions from Open-Meteo...</span>
        </div>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <div className={`bg-white rounded-2xl border border-rose-200 p-4 shadow-subtle text-xs ${className}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-700 font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>Weather Unavailable: {error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchWeather(latitude, longitude)}
            className="p-1 rounded hover:bg-rose-50 text-rose-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  const { current, accessibility, lastUpdated, attribution, hourly } = weather;
  const isHighRisk = accessibility.overallRiskLevel === 'high' || accessibility.overallRiskLevel === 'severe';
  const isModerateRisk = accessibility.overallRiskLevel === 'moderate';

  return (
    <div className={`bg-white rounded-2xl border border-softborder p-4 sm:p-5 shadow-subtle space-y-4 ${className}`}>
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-softborder">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sage-light flex items-center justify-center flex-shrink-0 shadow-subtle">
            {renderWeatherIcon(current.icon, 'w-6 h-6')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-charcoal">
                Weather-Aware Accessibility
              </h3>
              {/* Risk Level Badge */}
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isHighRisk
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : isModerateRisk
                    ? 'bg-amber-100 text-amber-900 border border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isHighRisk
                      ? 'bg-rose-500 animate-pulse'
                      : isModerateRisk
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                />
                {accessibility.overallRiskLevel} environmental hazard
              </span>
            </div>
            <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
              <span>{locationName || `Coordinates (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`}</span>
              <span className="opacity-50">·</span>
              <Clock className="w-3 h-3 text-muted/80" />
              <span>Updated {new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </p>
          </div>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => fetchWeather(latitude, longitude)}
            disabled={loading}
            className="p-2 rounded-xl text-charcoal hover:bg-sage/40 border border-softborder transition text-xs flex items-center gap-1"
            title="Refresh weather from Open-Meteo"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="px-3 py-1.5 rounded-xl border border-softborder hover:bg-sage/30 text-xs font-semibold text-charcoal flex items-center gap-1.5 transition"
          >
            <span>{expanded ? 'Less Details' : 'Full Forecast'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Meteorological Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Temperature & Feels Like */}
        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Thermometer className="w-3 h-3 text-secondary" />
            Temperature
          </p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg font-bold text-charcoal font-serif">
              {current.temperature.toFixed(1)}°C
            </span>
            <span className="text-[11px] text-muted">
              (Feels {current.apparentTemperature.toFixed(1)}°)
            </span>
          </div>
          <p className="text-[11px] font-medium text-secondary truncate mt-0.5">
            {current.weatherCondition}
          </p>
        </div>

        {/* Precipitation / Rain */}
        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Droplets className="w-3 h-3 text-secondary" />
            Precipitation
          </p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-lg font-bold text-charcoal font-serif">
              {current.precipitation.toFixed(1)}
            </span>
            <span className="text-xs text-muted">mm</span>
          </div>
          <p className="text-[11px] font-medium text-muted mt-0.5">
            {current.rain > 0 ? `${current.rain}mm rain` : current.precipitation > 0 ? 'Surface moisture' : 'No rain recorded'}
          </p>
        </div>

        {/* Wind Speed & Gusts */}
        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Wind className="w-3 h-3 text-secondary" />
            Wind Velocity
          </p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-lg font-bold text-charcoal font-serif">
              {current.windSpeed.toFixed(1)}
            </span>
            <span className="text-xs text-muted">km/h</span>
          </div>
          <p className="text-[11px] font-medium text-muted mt-0.5">
            Gusts up to {current.windGusts.toFixed(1)} km/h
          </p>
        </div>

        {/* Relative Humidity */}
        <div className="p-3 bg-background rounded-xl border border-softborder">
          <p className="text-[10px] uppercase font-bold text-muted flex items-center gap-1">
            <Droplets className="w-3 h-3 text-secondary" />
            Humidity
          </p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-lg font-bold text-charcoal font-serif">
              {current.humidity}
            </span>
            <span className="text-xs text-muted">%</span>
          </div>
          <p className="text-[11px] font-medium text-muted mt-0.5">
            {current.humidity > 70 ? 'High atmospheric damp' : current.humidity < 35 ? 'Dry conditions' : 'Moderate ambient'}
          </p>
        </div>
      </div>

      {/* Accessibility Risk Warnings Banner */}
      {accessibility.hasActiveRisks ? (
        <div className="space-y-2">
          {accessibility.risks.map((risk, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                risk.level === 'severe' || risk.level === 'high'
                  ? 'bg-rose-50 border-rose-200/80 text-rose-950'
                  : 'bg-amber-50/90 border-amber-200 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${
                    risk.level === 'severe' || risk.level === 'high' ? 'text-rose-600' : 'text-amber-600'
                  }`} />
                  <span>{risk.title}</span>
                </div>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-white/70 border border-black/10">
                  {risk.level} alert
                </span>
              </div>
              <p className="text-[11px] leading-relaxed">
                {risk.description}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>
            <strong>Favourable Atmospheric Weather:</strong> No active precipitation, heat stress, or excessive wind detected in this sector.
          </span>
        </div>
      )}

      {/* Expanded Sections (Hourly Forecast & Profile Advisories) */}
      {expanded && (
        <div className="pt-2 border-t border-softborder space-y-4">
          {/* Subtabs */}
          <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-softborder">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === 'overview' ? 'bg-primary text-white shadow-subtle' : 'text-charcoal hover:bg-sage/40'
              }`}
            >
              Mobility Guidance
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('hourly')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition ${
                activeTab === 'hourly' ? 'bg-primary text-white shadow-subtle' : 'text-charcoal hover:bg-sage/40'
              }`}
            >
              Hourly Trend (Open-Meteo)
            </button>
          </div>

          {/* Tab 1: Mobility Guidance */}
          {activeTab === 'overview' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {/* Wheelchair Advisory */}
                <div className="p-3 bg-white rounded-xl border border-softborder space-y-1">
                  <span className="font-bold text-primary flex items-center gap-1">
                    ♿ Wheelchair Navigators
                  </span>
                  <ul className="text-[11px] text-muted space-y-1 list-disc pl-4">
                    {accessibility.advisories.manual_wheelchair.length > 0 ? (
                      accessibility.advisories.manual_wheelchair.map((adv, i) => <li key={i}>{adv}</li>)
                    ) : (
                      <li>Pavement grip and ambient temperature are within normal operational thresholds.</li>
                    )}
                  </ul>
                </div>

                {/* Cane / Walker Advisory */}
                <div className="p-3 bg-white rounded-xl border border-softborder space-y-1">
                  <span className="font-bold text-secondary flex items-center gap-1">
                    🦯 Cane & Walker Pedestrians
                  </span>
                  <ul className="text-[11px] text-muted space-y-1 list-disc pl-4">
                    {accessibility.advisories.walker_cane.length > 0 ? (
                      accessibility.advisories.walker_cane.map((adv, i) => <li key={i}>{adv}</li>)
                    ) : (
                      <li>Crosswalk surface friction and balance conditions are stable.</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Hourly Forecast Strip */}
          {activeTab === 'hourly' && (
            <div className="space-y-2">
              <p className="text-[11px] text-muted">
                Upcoming conditions along this corridor sampled from Open-Meteo:
              </p>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {hourly.map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-background border border-softborder flex flex-col items-center min-w-[76px] space-y-1 flex-shrink-0"
                  >
                    <span className="text-[10px] text-muted font-mono">
                      {new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {renderWeatherIcon(h.icon, 'w-5 h-5')}
                    <span className="text-xs font-bold text-charcoal font-serif">
                      {h.temperature.toFixed(0)}°C
                    </span>
                    <span className="text-[9px] text-secondary font-semibold">
                      {h.precipitationProbability}% rain
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mandatory Regulatory Disclaimer & Open-Meteo Attribution */}
      <div className="pt-2 border-t border-softborder flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-muted">
        <p className="flex items-start sm:items-center gap-1 leading-tight">
          <Info className="w-3 h-3 text-muted flex-shrink-0 mt-0.5 sm:mt-0" />
          <span>{accessibility.disclaimer}</span>
        </p>

        {/* Required Open-Meteo Attribution Link */}
        <a
          href={attribution.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-secondary hover:underline flex-shrink-0"
        >
          <span>{attribution.text}</span>
          <ExternalLink className="w-2.5 h-2.5" />
        </a>
      </div>
    </div>
  );
};

