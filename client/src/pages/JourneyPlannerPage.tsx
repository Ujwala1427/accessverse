import React, { useState } from 'react';
import {
  Compass,
  MapPin,
  Navigation,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  BookmarkCheck,
  ChevronRight
} from 'lucide-react';
import { MapView } from '../components/MapView';
import { RouteComparisonCard } from '../components/RouteComparisonCard';
import { MobilityProfileSelector } from '../components/MobilityProfileSelector';
import { useBarriers } from '../context/BarrierContext';
import { useAuth } from '../context/AuthContext';
import { routingApi } from '../services/api';
import { RoutePlanResponse, MobilityProfileType, GeocodeResult } from '../types';

export const JourneyPlannerPage: React.FC = () => {
  const { barriers } = useBarriers();
  const { user } = useAuth();

  const [originQuery, setOriginQuery] = useState('Central Corridor South, India');
  const [destQuery, setDestQuery] = useState('Central Corridor North, India');
  const [origin, setOrigin] = useState<{ lat: number; lng: number; name: string } | null>({
    lat: 21.8380,
    lng: 82.7870,
    name: 'Central Corridor South, India',
  });
  const [destination, setDestination] = useState<{ lat: number; lng: number; name: string } | null>({
    lat: 21.8450,
    lng: 82.7960,
    name: 'Central Corridor North, India',
  });

  const [originResults, setOriginResults] = useState<GeocodeResult[]>([]);
  const [destResults, setDestResults] = useState<GeocodeResult[]>([]);
  const [mobilityProfile, setMobilityProfile] = useState<MobilityProfileType>(
    user?.mobilityProfile || 'manual_wheelchair'
  );

  const [planResult, setPlanResult] = useState<RoutePlanResponse | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handlePlanJourney = async () => {
    if (!origin || !destination) {
      setErrorMessage('Please specify origin and destination.');
      return;
    }

    setErrorMessage('');
    setIsCalculating(true);

    try {
      const res = await routingApi.planRoute({
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        mobilityProfile,
        includeAiExplanation: true,
      });

      setPlanResult(res);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.error || 'Unable to compute route.');
    } finally {
      setIsCalculating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Navigation className="w-5 h-5 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Intelligent Barrier-Free Routing
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          Accessible Journey Planner
        </h1>
        <p className="text-sm text-muted max-w-2xl">
          Plan pedestrian journeys that proactively bypass known broken footpaths, steps, and inaccessible ramps using collective community memory.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {errorMessage}
        </div>
      )}

      {/* Origin, Destination & Profile Inputs */}
      <div className="bg-white p-6 rounded-3xl border border-softborder shadow-elevated space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-primary mb-1">
              Starting Location (A)
            </label>
            <input
              type="text"
              value={originQuery}
              onChange={(e) => setOriginQuery(e.target.value)}
              placeholder="Enter pickup point"
              className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-secondary mb-1">
              Destination Location (B)
            </label>
            <input
              type="text"
              value={destQuery}
              onChange={(e) => setDestQuery(e.target.value)}
              placeholder="Enter destination"
              className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
            />
          </div>
        </div>

        {/* Mobility Profile Cards */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-2">
            Select Your Mobility Mode
          </label>
          <MobilityProfileSelector
            selected={mobilityProfile}
            onChange={(p) => {
              setMobilityProfile(p);
              setPlanResult(null);
            }}
          />
        </div>

        <button
          onClick={handlePlanJourney}
          disabled={isCalculating}
          className="w-full py-3.5 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Compass className={`w-4 h-4 ${isCalculating ? 'animate-spin' : ''}`} />
          <span>{isCalculating ? 'Calculating Barrier-Free Path...' : 'Compute Accessible Journey'}</span>
        </button>
      </div>

      {/* Route Results & Map Display */}
      {planResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            <RouteComparisonCard
              planData={planResult}
              originName={origin?.name || originQuery}
              destName={destination?.name || destQuery}
              onClear={() => setPlanResult(null)}
            />
          </div>

          <div className="lg:col-span-7">
            <MapView
              center={[21.84, 82.79]}
              zoom={4}
              barriers={barriers}
              selectedPoint={null}
              origin={origin}
              destination={destination}
              originalRoute={planResult.originalRoute}
              alternativeRoute={planResult.alternativeRoute}
              className="h-[580px] w-full"
            />
          </div>
        </div>
      )}
    </div>
  );
};

