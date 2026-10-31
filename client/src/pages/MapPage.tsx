import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Compass,
  MapPin,
  Search,
  AlertTriangle,
  Layers,
  Locate,
  RotateCcw,
  PlusCircle,
  Sparkles,
  ShieldAlert,
  Navigation,
  ArrowRight,
  Globe
} from 'lucide-react';
import { MapView } from '../components/MapView';
import { BarrierModal } from '../components/BarrierModal';
import { RouteComparisonCard } from '../components/RouteComparisonCard';
import { MobilityProfileSelector } from '../components/MobilityProfileSelector';
import { WeatherPanel } from '../components/WeatherPanel';
import { useBarriers } from '../context/BarrierContext';
import { useAuth } from '../context/AuthContext';
import { routingApi } from '../services/api';
import { RoutePlanResponse, MobilityProfileType, GeocodeResult, Barrier } from '../types';

export const MapPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { barriers, focusedBarrier, setFocusedBarrier, verifyBarrier } = useBarriers();
  const { user } = useAuth();

  // Mode and points
  const [selectionMode, setSelectionMode] = useState<'none' | 'origin' | 'destination' | 'barrier'>('none');
  
  // Starting reference: OpenStreetMap reference coordinates https://www.openstreetmap.org/#map=4/21.84/82.79
  const [mapCenter, setMapCenter] = useState<[number, number]>([21.84, 82.79]);
  const [mapZoom, setMapZoom] = useState<number>(4);

  // Active Origin and Destination (defaults to demo corridor crossing barrier bar-in-ref-001)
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

  const [selectedPoint, setSelectedPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  // Search input states
  const [originQuery, setOriginQuery] = useState('Central Corridor South, India');
  const [destQuery, setDestQuery] = useState('Central Corridor North, India');
  const [originResults, setOriginResults] = useState<GeocodeResult[]>([]);
  const [destResults, setDestResults] = useState<GeocodeResult[]>([]);

  // Mobility profile
  const [mobilityProfile, setMobilityProfile] = useState<MobilityProfileType>(
    user?.mobilityProfile || 'manual_wheelchair'
  );

  // Routing state
  const [routePlan, setRoutePlan] = useState<RoutePlanResponse | null>(null);
  const [isPlanningRoute, setIsPlanningRoute] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Handle focus from URL query (e.g. ?focus=bar-123&lat=37.78&lng=-122.4)
  useEffect(() => {
    const focusId = searchParams.get('focus');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    if (focusId && lat && lng) {
      const match = barriers.find((b) => b.id === focusId);
      if (match) {
        setFocusedBarrier(match);
      }
    }
  }, [searchParams, barriers, setFocusedBarrier]);

  // Search autocomplete for origin
  useEffect(() => {
    if (originQuery.trim().length > 2 && origin?.name !== originQuery) {
      const timer = setTimeout(() => {
        routingApi.geocode(originQuery).then(setOriginResults).catch(() => setOriginResults([]));
      }, 350);
      return () => clearTimeout(timer);
    } else {
      setOriginResults([]);
    }
  }, [originQuery, origin]);

  // Search autocomplete for destination
  useEffect(() => {
    if (destQuery.trim().length > 2 && destination?.name !== destQuery) {
      const timer = setTimeout(() => {
        routingApi.geocode(destQuery).then(setDestResults).catch(() => setDestResults([]));
      }, 350);
      return () => clearTimeout(timer);
    } else {
      setDestResults([]);
    }
  }, [destQuery, destination]);

  // Calculate route between Origin and Destination
  const handleCalculateRoute = async () => {
    if (!origin || !destination) {
      setErrorMessage('Please specify both a Pickup and Destination location.');
      return;
    }

    setErrorMessage('');
    setIsPlanningRoute(true);

    try {
      const result = await routingApi.planRoute({
        origin: { lat: origin.lat, lng: origin.lng },
        destination: { lat: destination.lat, lng: destination.lng },
        mobilityProfile,
        includeAiExplanation: true,
      });

      setRoutePlan(result);
    } catch (err: any) {
      console.error('Routing calculation error:', err);
      setErrorMessage(err.response?.data?.error || 'Failed to compute route.');
    } finally {
      setIsPlanningRoute(false);
    }
  };

  // Auto-calculate route on initial mount
  useEffect(() => {
    if (origin && destination && !routePlan) {
      handleCalculateRoute();
    }
  }, []);

  // Handle Map Clicks for Exact Coordinate Selection
  const handlePointSelect = (coords: { lat: number; lng: number }) => {
    if (selectionMode === 'origin') {
      routingApi.reverseGeocode(coords.lat, coords.lng).then((res) => {
        setOrigin({ lat: coords.lat, lng: coords.lng, name: res.displayName.split(',')[0] });
        setOriginQuery(res.displayName.split(',')[0]);
        setSelectionMode('none');
      });
      return;
    }

    if (selectionMode === 'destination') {
      routingApi.reverseGeocode(coords.lat, coords.lng).then((res) => {
        setDestination({ lat: coords.lat, lng: coords.lng, name: res.displayName.split(',')[0] });
        setDestQuery(res.displayName.split(',')[0]);
        setSelectionMode('none');
      });
      return;
    }

    // Default or 'barrier' mode: select point with glowing pulsing circle
    setSelectedPoint(coords);
  };

  // GPS Locate Current Location
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        routingApi.reverseGeocode(coords.lat, coords.lng).then((res) => {
          setOrigin({ ...coords, name: res.displayName.split(',')[0] || 'My GPS Position' });
          setOriginQuery(res.displayName.split(',')[0] || 'My GPS Position');
        });
      },
      (err) => {
        alert('Could not retrieve your GPS location. Please check browser permissions.');
      }
    );
  };

  // Quick preset regional corridors matching OpenStreetMap reference and major hubs
  const loadPresetCorridor = (preset: 'osm_ref' | 'bengaluru' | 'delhi' | 'san_francisco') => {
    if (preset === 'osm_ref') {
      setMapCenter([21.84, 82.79]);
      setMapZoom(14);
      setOrigin({ lat: 21.8380, lng: 82.7870, name: 'Central Corridor South, India' });
      setOriginQuery('Central Corridor South, India');
      setDestination({ lat: 21.8450, lng: 82.7960, name: 'Central Corridor North, India' });
      setDestQuery('Central Corridor North, India');
    } else if (preset === 'bengaluru') {
      setMapCenter([12.9740, 77.6070]);
      setMapZoom(16);
      setOrigin({ lat: 12.9716, lng: 77.6050, name: 'Brigade Road Junction, Bengaluru' });
      setOriginQuery('Brigade Road Junction, Bengaluru');
      setDestination({ lat: 12.9760, lng: 77.6100, name: 'MG Road Metro Boulevard, Bengaluru' });
      setDestQuery('MG Road Metro Boulevard, Bengaluru');
    } else if (preset === 'delhi') {
      setMapCenter([28.6315, 77.2167]);
      setMapZoom(16);
      setOrigin({ lat: 28.6290, lng: 77.2140, name: 'Janpath Crossing, New Delhi' });
      setOriginQuery('Janpath Crossing, New Delhi');
      setDestination({ lat: 28.6335, lng: 77.2190, name: 'Connaught Circle Inner, New Delhi' });
      setDestQuery('Connaught Circle Inner, New Delhi');
    } else {
      setMapCenter([37.7858, -122.4065]);
      setMapZoom(16);
      setOrigin({ lat: 37.7840, lng: -122.4080, name: 'Powell St Station, SF' });
      setOriginQuery('Powell St Station, SF');
      setDestination({ lat: 37.7890, lng: -122.4020, name: 'Montgomery Plaza Corridor, SF' });
      setDestQuery('Montgomery Plaza Corridor, SF');
    }
    setRoutePlan(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-1">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-secondary" />
              OpenStreetMap Geographical Cartography
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal tracking-tight">
            Interactive OpenStreetMap Navigation
          </h1>
        </div>

        {/* Quick Regional Corridors */}
        <div className="flex-shrink-0 flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-softborder shadow-subtle overflow-x-auto scrollbar-none max-w-full">
          <span className="text-xs text-muted font-medium px-2 whitespace-nowrap">Corridors:</span>
          <button
            type="button"
            onClick={() => loadPresetCorridor('osm_ref')}
            className="text-xs px-3 py-1.5 rounded-xl hover:bg-sage/40 text-charcoal font-semibold transition whitespace-nowrap"
          >
            OSM Ref (21.84, 82.79)
          </button>
          <button
            type="button"
            onClick={() => loadPresetCorridor('bengaluru')}
            className="text-xs px-3 py-1.5 rounded-xl hover:bg-sage/40 text-charcoal font-semibold transition whitespace-nowrap"
          >
            Bengaluru
          </button>
          <button
            type="button"
            onClick={() => loadPresetCorridor('delhi')}
            className="text-xs px-3 py-1.5 rounded-xl hover:bg-sage/40 text-charcoal font-semibold transition whitespace-nowrap"
          >
            New Delhi
          </button>
          <button
            type="button"
            onClick={() => loadPresetCorridor('san_francisco')}
            className="text-xs px-3 py-1.5 rounded-xl hover:bg-sage/40 text-charcoal font-semibold transition whitespace-nowrap"
          >
            San Francisco
          </button>
        </div>
      </div>

      {/* Weather-Aware Accessibility Panel (Open-Meteo Integration) */}
      <WeatherPanel
        latitude={destination?.lat || mapCenter[0]}
        longitude={destination?.lng || mapCenter[1]}
        locationName={destination?.name || (mapCenter[0] === 21.84 ? 'Central Corridor Reference, India' : 'Active Map Area')}
        selectedMobilityProfile={mobilityProfile}
      />

      {/* Main Map & Planning Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Journey Control Panel (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-5 shadow-elevated border border-softborder space-y-4">
            <h2 className="text-base font-serif font-bold text-charcoal flex items-center gap-2">
              <Compass className="w-5 h-5 text-primary" />
              <span>Pedestrian Journey Explorer</span>
            </h2>

            {errorMessage && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {errorMessage}
              </div>
            )}

            {/* Origin Input */}
            <div className="relative">
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-primary">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  Pickup Point (A)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectionMode(selectionMode === 'origin' ? 'none' : 'origin')}
                  className={`text-[10px] font-semibold underline ${selectionMode === 'origin' ? 'text-barrier' : 'text-primary'}`}
                >
                  {selectionMode === 'origin' ? 'Click map now' : 'Pick on map'}
                </button>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={originQuery}
                  onChange={(e) => setOriginQuery(e.target.value)}
                  placeholder="Enter starting street or landmark"
                  className="w-full text-xs p-2.5 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                />
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="p-2.5 rounded-xl border border-softborder hover:bg-sage/30 text-primary transition"
                  title="Use My GPS Position"
                >
                  <Locate className="w-4 h-4" />
                </button>
              </div>

              {originResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-softborder rounded-xl shadow-elevated max-h-48 overflow-y-auto">
                  {originResults.map((item) => (
                    <button
                      key={item.placeId}
                      type="button"
                      onClick={() => {
                        setOrigin({ lat: item.lat, lng: item.lng, name: item.displayName });
                        setOriginQuery(item.displayName.split(',')[0]);
                        setOriginResults([]);
                      }}
                      className="w-full p-2.5 text-left text-xs text-charcoal hover:bg-sage/30 border-b border-softborder last:border-b-0 truncate block"
                    >
                      {item.displayName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Destination Input */}
            <div className="relative">
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-secondary">
                  <span className="w-2 h-2 rounded-full bg-secondary" />
                  Destination (B)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectionMode(selectionMode === 'destination' ? 'none' : 'destination')}
                  className={`text-[10px] font-semibold underline ${selectionMode === 'destination' ? 'text-barrier' : 'text-secondary'}`}
                >
                  {selectionMode === 'destination' ? 'Click map now' : 'Pick on map'}
                </button>
              </label>
              <input
                type="text"
                value={destQuery}
                onChange={(e) => setDestQuery(e.target.value)}
                placeholder="Enter destination location"
                className="w-full text-xs p-2.5 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />

              {destResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-softborder rounded-xl shadow-elevated max-h-48 overflow-y-auto">
                  {destResults.map((item) => (
                    <button
                      key={item.placeId}
                      type="button"
                      onClick={() => {
                        setDestination({ lat: item.lat, lng: item.lng, name: item.displayName });
                        setDestQuery(item.displayName.split(',')[0]);
                        setDestResults([]);
                      }}
                      className="w-full p-2.5 text-left text-xs text-charcoal hover:bg-sage/30 border-b border-softborder last:border-b-0 truncate block"
                    >
                      {item.displayName}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mobility Profile */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
                Mobility Requirement Profile
              </label>
              <MobilityProfileSelector
                compact
                selected={mobilityProfile}
                onChange={(p) => {
                  setMobilityProfile(p);
                  setRoutePlan(null);
                }}
              />
            </div>

            {/* Calculate Button */}
            <button
              onClick={handleCalculateRoute}
              disabled={isPlanningRoute}
              className="w-full py-3 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Navigation className={`w-4 h-4 ${isPlanningRoute ? 'animate-spin' : ''}`} />
              <span>{isPlanningRoute ? 'Evaluating Route & Barriers...' : 'Plan Barrier-Free Path'}</span>
            </button>

            {/* Interactive Barrier Reporting Trigger */}
            <div className="pt-3 border-t border-softborder">
              <div className="bg-rose-50/70 p-3 rounded-xl border border-rose-200/60 space-y-2">
                <div className="flex items-center gap-2 text-rose-800 text-xs font-bold">
                  <AlertTriangle className="w-4 h-4 text-barrier" />
                  <span>Report Barrier Along Route</span>
                </div>
                <p className="text-[11px] text-charcoal-muted leading-relaxed">
                  Click any point on the OpenStreetMap layer to drop an exact target pin:
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (!selectedPoint) {
                      alert('Please click on the map first to pick the exact geographical point where the obstacle exists.');
                      setSelectionMode('barrier');
                    } else {
                      setIsReportModalOpen(true);
                    }
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-barrier text-white text-xs font-bold shadow-subtle hover:bg-barrier-hover transition flex items-center justify-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>
                    {selectedPoint ? 'Report Barrier at Selected Point' : 'Click Map to Select Point'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Route Comparison Panel when route is planned */}
          {routePlan && (
            <RouteComparisonCard
              planData={routePlan}
              originName={origin?.name || 'Pickup Point'}
              destName={destination?.name || 'Destination'}
              onClear={() => setRoutePlan(null)}
            />
          )}
        </div>

        {/* Right Side: OpenStreetMap Canvas (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <MapView
            center={mapCenter}
            zoom={mapZoom}
            barriers={barriers}
            selectedPoint={selectedPoint}
            onPointSelect={handlePointSelect}
            onOpenReportModal={(coords) => {
              setSelectedPoint(coords);
              setIsReportModalOpen(true);
            }}
            origin={origin}
            destination={destination}
            originalRoute={routePlan?.originalRoute}
            alternativeRoute={routePlan?.alternativeRoute}
            focusedBarrier={focusedBarrier}
            selectionMode={selectionMode}
            onVerifyBarrier={verifyBarrier}
            className="h-[680px] w-full"
          />
        </div>
      </div>

      {/* Barrier Reporting Modal */}
      <BarrierModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        coordinates={selectedPoint}
        onBarrierCreated={(newBarrier) => {
          setSelectedPoint(null);
          // Recalculate route to demonstrate instant dynamic rerouting!
          if (origin && destination) {
            handleCalculateRoute();
          }
        }}
      />
    </div>
  );
};
