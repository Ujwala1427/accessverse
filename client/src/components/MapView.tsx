import React, { useEffect, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import {
  Maximize2,
  Minimize2,
  Locate,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  ThumbsUp,
  MapPin,
  Compass,
  PlusCircle,
  Navigation,
  Layers,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { Barrier, RouteData } from '../types';

export interface TileProviderConfig {
  id: string;
  name: string;
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string[];
}

// Configurable Tile Providers with OpenStreetMap as primary default
export const TILE_PROVIDERS: Record<string, TileProviderConfig> = {
  osmStandard: {
    id: 'osmStandard',
    name: 'OpenStreetMap Standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  osmHot: {
    id: 'osmHot',
    name: 'OpenStreetMap Humanitarian (HOT)',
    url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors, Tiles style by Humanitarian OpenStreetMap Team',
    maxZoom: 19,
    subdomains: ['a', 'b', 'c'],
  },
  cartoLight: {
    id: 'cartoLight',
    name: 'CartoDB Positron (OSM Data)',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
  },
};

interface MapViewProps {
  center?: [number, number];
  zoom?: number;
  barriers: Barrier[];
  selectedPoint: { lat: number; lng: number } | null;
  onPointSelect?: (coords: { lat: number; lng: number }) => void;
  onOpenReportModal?: (coords: { lat: number; lng: number }) => void;
  origin?: { lat: number; lng: number; name?: string } | null;
  destination?: { lat: number; lng: number; name?: string } | null;
  originalRoute?: RouteData | null;
  alternativeRoute?: RouteData | null;
  onVerifyBarrier?: (id: string, vote: 'confirm' | 'resolved') => void;
  focusedBarrier?: Barrier | null;
  className?: string;
  selectionMode?: 'none' | 'origin' | 'destination' | 'barrier';
}

// Custom Leaflet Icons using DivIcon for accessibility and high contrast
const createCustomMarker = (color: string, iconHtml: string, isPulsing = false, size = 32) => {
  return L.divIcon({
    className: 'custom-leaflet-icon',
    html: `
      <div style="
        position: relative;
        background-color: ${color};
        color: white;
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 14px rgba(0,0,0,0.28);
        border: 2px solid white;
        font-weight: bold;
        font-size: 13px;
      ">
        ${iconHtml}
        ${isPulsing ? `<div style="
          position: absolute;
          top: -6px;
          left: -6px;
          right: -6px;
          bottom: -6px;
          border-radius: 50%;
          border: 2px solid ${color};
          animation: ringExpand 2s infinite;
        "></div>` : ''}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 2)],
  });
};

const activeBarrierIcon = createCustomMarker(
  '#E45B56',
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  true,
  32
);

const resolvedBarrierIcon = createCustomMarker(
  '#279B65',
  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
  false,
  30
);

const originIcon = createCustomMarker('#245C4A', 'A', false, 32);
const destIcon = createCustomMarker('#398C83', 'B', false, 32);

// User Current Location GPS Marker (Pulsing Electric Blue Beacon)
const userLocationIcon = L.divIcon({
  className: 'custom-leaflet-icon',
  html: `
    <div style="position: relative; width: 22px; height: 22px; background: #2563EB; border: 3px solid white; border-radius: 50%; box-shadow: 0 0 15px rgba(37, 99, 235, 0.7);">
      <div style="position: absolute; top: -10px; left: -10px; width: 36px; height: 36px; border-radius: 50%; border: 2px solid #2563EB; animation: ringExpand 1.8s infinite;"></div>
    </div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const selectedPointIcon = L.divIcon({
  className: 'custom-leaflet-icon',
  html: '<div class="selected-point-pulse"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

// Map Controller for auto-fitting journey bounds, centering, and fly-to
const MapController: React.FC<{
  origin?: { lat: number; lng: number } | null;
  destination?: { lat: number; lng: number } | null;
  selectedPoint?: { lat: number; lng: number } | null;
  focusedBarrier?: Barrier | null;
  originalRoute?: RouteData | null;
  alternativeRoute?: RouteData | null;
  resetSignal?: number;
  initialCenter: [number, number];
  initialZoom: number;
}> = ({
  origin,
  destination,
  selectedPoint,
  focusedBarrier,
  originalRoute,
  alternativeRoute,
  resetSignal,
  initialCenter,
  initialZoom
}) => {
  const map = useMap();

  useEffect(() => {
    if (focusedBarrier) {
      map.flyTo([focusedBarrier.lat, focusedBarrier.lng], 16, { duration: 1.2 });
      return;
    }

    if (origin && destination) {
      const bounds = L.latLngBounds(
        [origin.lat, origin.lng],
        [destination.lat, destination.lng]
      );

      if (originalRoute?.geometry?.coordinates) {
        originalRoute.geometry.coordinates.forEach(([lng, lat]) => {
          bounds.extend([lat, lng]);
        });
      }
      if (alternativeRoute?.geometry?.coordinates) {
        alternativeRoute.geometry.coordinates.forEach(([lng, lat]) => {
          bounds.extend([lat, lng]);
        });
      }

      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
    }
  }, [map, origin, destination, focusedBarrier, originalRoute, alternativeRoute]);

  // Handle explicit reset button click
  useEffect(() => {
    if (resetSignal && resetSignal > 0) {
      if (origin && destination) {
        const bounds = L.latLngBounds([origin.lat, origin.lng], [destination.lat, destination.lng]);
        map.fitBounds(bounds, { padding: [50, 50] });
      } else {
        map.flyTo(initialCenter, initialZoom, { duration: 1 });
      }
    }
  }, [resetSignal, map, initialCenter, initialZoom, origin, destination]);

  return null;
};

// Map click listener for exact coordinate selection
const MapClickHandler: React.FC<{
  onPointSelect?: (coords: { lat: number; lng: number }) => void;
}> = ({ onPointSelect }) => {
  useMapEvents({
    click: (e) => {
      if (onPointSelect) {
        onPointSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
};

// Sub-component for interactive Zoom Buttons inside map context
const MapZoomButtons: React.FC = () => {
  const map = useMap();
  return (
    <div className="flex flex-col gap-1 bg-white rounded-xl shadow-subtle border border-softborder p-1">
      <button
        type="button"
        onClick={() => map.zoomIn()}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-charcoal hover:bg-slate-100 transition"
        title="Zoom In"
        aria-label="Zoom In"
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      <div className="h-px bg-softborder mx-1" />
      <button
        type="button"
        onClick={() => map.zoomOut()}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-charcoal hover:bg-slate-100 transition"
        title="Zoom Out"
        aria-label="Zoom Out"
      >
        <ZoomOut className="w-4 h-4" />
      </button>
    </div>
  );
};

export const MapView: React.FC<MapViewProps> = ({
  // Default Initial Center & Zoom from Reference Link: https://www.openstreetmap.org/#map=4/21.84/82.79
  center = [21.84, 82.79],
  zoom = 4,
  barriers,
  selectedPoint,
  onPointSelect,
  onOpenReportModal,
  origin,
  destination,
  originalRoute,
  alternativeRoute,
  onVerifyBarrier,
  focusedBarrier,
  className = 'h-[600px] w-full',
  selectionMode = 'none',
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTileId, setActiveTileId] = useState<string>('osmStandard');
  const [showLayerMenu, setShowLayerMenu] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [resetCount, setResetCount] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const activeTileConfig = TILE_PROVIDERS[activeTileId] || TILE_PROVIDERS.osmStandard;

  // Toggle fullscreen mode
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  // GPS Locate Current Location
  const handleLocatePosition = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        if (onPointSelect) {
          onPointSelect(coords);
        }
      },
      (err) => {
        console.warn('Geolocation warning:', err.message);
        alert('Could not access your location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Convert GeoJSON coordinates [lng, lat] to Leaflet [lat, lng]
  const parsePolyline = (route?: RouteData | null): [number, number][] => {
    if (!route || !route.geometry || !route.geometry.coordinates) return [];
    return route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  };

  const originalCoords = parsePolyline(originalRoute);
  const altCoords = parsePolyline(alternativeRoute);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border border-softborder shadow-elevated ${className}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        dragging={true}
        touchZoom={true}
        zoomControl={false} // Use custom accessible zoom controls
        className="w-full h-full"
      >
        {/* OpenStreetMap Configurable Tile Layer */}
        <TileLayer
          key={activeTileConfig.id}
          url={activeTileConfig.url}
          attribution={activeTileConfig.attribution}
          maxZoom={activeTileConfig.maxZoom}
          subdomains={activeTileConfig.subdomains || ['a', 'b', 'c']}
        />

        <MapClickHandler onPointSelect={onPointSelect} />
        <MapController
          origin={origin}
          destination={destination}
          selectedPoint={selectedPoint}
          focusedBarrier={focusedBarrier}
          originalRoute={originalRoute}
          alternativeRoute={alternativeRoute}
          resetSignal={resetCount}
          initialCenter={center}
          initialZoom={zoom}
        />

        {/* 1. ORIGINAL ROUTE (RED) - Dash pattern, Coral Red #E45B56 */}
        {originalCoords.length > 0 && (
          <Polyline
            positions={originalCoords}
            pathOptions={{
              color: '#E45B56',
              weight: alternativeRoute ? 5 : 6,
              opacity: alternativeRoute ? 0.85 : 0.95,
              dashArray: alternativeRoute ? '8, 8' : undefined,
              lineCap: 'round',
            }}
          />
        )}

        {/* 2. ALTERNATIVE ROUTE (GREEN) - Solid prominent Forest Green #279B65 */}
        {altCoords.length > 0 && (
          <Polyline
            positions={altCoords}
            pathOptions={{
              color: '#279B65',
              weight: 7,
              opacity: 0.95,
              lineCap: 'round',
              lineJoin: 'round',
            }}
          />
        )}

        {/* User Current Location Marker (Distinct Blue GPS Pin) */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lng]} icon={userLocationIcon}>
            <Popup>
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-blue-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                  Your Current GPS Location
                </span>
                <p className="text-xs font-mono text-charcoal mt-1">
                  {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                </p>
                {onOpenReportModal && (
                  <button
                    onClick={() => onOpenReportModal(userLocation)}
                    className="w-full mt-2 py-1 px-2.5 rounded bg-barrier text-white text-[11px] font-bold"
                  >
                    Report Barrier at My Position
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Origin Marker ('A') */}
        {origin && (
          <Marker position={[origin.lat, origin.lng]} icon={originIcon}>
            <Popup>
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-primary">Pickup Location (A)</span>
                <p className="text-xs font-semibold text-charcoal">{origin.name || 'Start Point'}</p>
                <p className="text-[10px] text-muted font-mono">{origin.lat.toFixed(5)}, {origin.lng.toFixed(5)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Destination Marker ('B') */}
        {destination && (
          <Marker position={[destination.lat, destination.lng]} icon={destIcon}>
            <Popup>
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-secondary">Destination (B)</span>
                <p className="text-xs font-semibold text-charcoal">{destination.name || 'End Point'}</p>
                <p className="text-[10px] text-muted font-mono">{destination.lat.toFixed(5)}, {destination.lng.toFixed(5)}</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Selected Point Marker (Temporary Pulsing Target Ring) */}
        {selectedPoint && (
          <Marker position={[selectedPoint.lat, selectedPoint.lng]} icon={selectedPointIcon}>
            <Popup autoPan={false}>
              <div className="p-3 min-w-[210px]">
                <span className="text-[10px] uppercase font-bold text-primary">Selected Coordinate</span>
                <p className="text-xs font-mono text-charcoal my-1">
                  Latitude: {selectedPoint.lat.toFixed(5)}<br />
                  Longitude: {selectedPoint.lng.toFixed(5)}
                </p>
                {onOpenReportModal && (
                  <button
                    onClick={() => onOpenReportModal(selectedPoint)}
                    className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-barrier text-white text-xs font-bold shadow-subtle hover:bg-barrier-hover transition"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    Report Barrier Here
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Community Barrier Markers (Red Active, Green Resolved) */}
        {barriers.map((b) => {
          const isResolved = b.status === 'resolved';
          return (
            <Marker
              key={b.id}
              position={[b.lat, b.lng]}
              icon={isResolved ? resolvedBarrierIcon : activeBarrierIcon}
            >
              <Popup>
                <div className="p-3.5 min-w-[240px] max-w-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isResolved
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isResolved ? 'Resolved' : 'Active Barrier'}
                    </span>
                    <span className="text-[10px] font-semibold text-muted capitalize">
                      {b.severity} Severity
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm font-serif font-bold text-charcoal">{b.category}</h4>
                    <p className="text-xs text-charcoal-muted mt-1 leading-relaxed">{b.description}</p>
                  </div>

                  {b.imageUrl && (
                    <div className="rounded-lg overflow-hidden border border-softborder my-1 max-h-32">
                      <img src={b.imageUrl} alt={b.category} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className="pt-2 border-t border-softborder text-[11px] text-muted space-y-0.5">
                    <p className="font-mono">Lat: {b.lat.toFixed(5)} | Lng: {b.lng.toFixed(5)}</p>
                    <p>Reported: {new Date(b.createdAt).toLocaleDateString()} by <strong className="text-charcoal">{b.userName}</strong></p>
                    <p className="text-emerald-700 font-medium">✓ Verified by {b.verificationCount} users</p>
                  </div>

                  {!isResolved && onVerifyBarrier && (
                    <div className="pt-2 flex items-center gap-1.5">
                      <button
                        onClick={() => onVerifyBarrier(b.id, 'confirm')}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-sage/50 hover:bg-sage text-primary text-[11px] font-semibold transition"
                      >
                        <ThumbsUp className="w-3 h-3" /> Still Present
                      </button>
                      <button
                        onClick={() => onVerifyBarrier(b.id, 'resolved')}
                        className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition"
                      >
                        <CheckCircle className="w-3 h-3" /> Mark Cleared
                      </button>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Custom Map Zoom Controls */}
        <div className="leaflet-top leaflet-left !top-4 !left-4 z-[500] pointer-events-auto">
          <MapZoomButtons />
        </div>
      </MapContainer>

      {/* Floating Map Controls Overlay (Top-Right) */}
      <div className="absolute top-4 right-4 z-[500] flex flex-col gap-2">
        {/* GPS Locate Me Button */}
        <button
          onClick={handleLocatePosition}
          className="w-9 h-9 rounded-xl bg-white shadow-subtle border border-softborder flex items-center justify-center text-primary hover:bg-slate-50 transition"
          title="Locate Current GPS Position"
          aria-label="Locate Current GPS Position"
        >
          <Locate className="w-4 h-4 text-primary" />
        </button>

        {/* Reset Map View Button */}
        <button
          onClick={() => setResetCount((c) => c + 1)}
          className="w-9 h-9 rounded-xl bg-white shadow-subtle border border-softborder flex items-center justify-center text-charcoal hover:bg-slate-50 transition"
          title="Reset Map View"
          aria-label="Reset Map View"
        >
          <RotateCcw className="w-4 h-4 text-charcoal" />
        </button>

        {/* Tile Provider Layer Switcher Toggle */}
        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="w-9 h-9 rounded-xl bg-white shadow-subtle border border-softborder flex items-center justify-center text-charcoal hover:bg-slate-50 transition"
            title="Configure OpenStreetMap Tile Layer"
            aria-label="Configure Map Layer"
          >
            <Layers className="w-4 h-4 text-secondary" />
          </button>

          {showLayerMenu && (
            <div
              className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-elevated border border-softborder p-2 z-50 space-y-1"
              onMouseLeave={() => setShowLayerMenu(false)}
            >
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted border-b border-softborder mb-1">
                OpenStreetMap Tile Providers
              </div>
              {Object.values(TILE_PROVIDERS).map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => {
                    setActiveTileId(tp.id);
                    setShowLayerMenu(false);
                  }}
                  className={`w-full text-left p-2 rounded-lg text-xs transition flex items-center justify-between ${
                    activeTileId === tp.id
                      ? 'bg-sage/40 text-primary font-bold'
                      : 'hover:bg-slate-50 text-charcoal'
                  }`}
                >
                  <span>{tp.name}</span>
                  {activeTileId === tp.id && <span className="text-primary font-bold">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Fullscreen Toggle Button */}
        <button
          onClick={handleToggleFullscreen}
          className="w-9 h-9 rounded-xl bg-white shadow-subtle border border-softborder flex items-center justify-center text-charcoal hover:bg-slate-50 transition"
          title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          aria-label="Fullscreen toggle"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Map Legend Overlay (Bottom-Left) */}
      <div className="absolute bottom-4 left-4 z-[500] bg-white/95 backdrop-blur-sm p-3 rounded-xl border border-softborder shadow-subtle text-[11px] text-charcoal flex flex-col gap-1.5 max-w-[210px]">
        <div className="font-bold text-[10px] uppercase tracking-wider text-muted mb-0.5">
          Map Legend & Navigation
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-barrier shadow-sm flex items-center justify-center text-[9px] text-white font-bold">!</span>
          <span>Active Barrier (Obstacle)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-route-green shadow-sm flex items-center justify-center text-[9px] text-white font-bold">✓</span>
          <span>Resolved Barrier (Safe)</span>
        </div>
        {userLocation && (
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-600 shadow-sm" />
            <span>My Current Location</span>
          </div>
        )}
        {originalRoute && (
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-barrier"></span>
            <span>Blocked Route (Red)</span>
          </div>
        )}
        {alternativeRoute && (
          <div className="flex items-center gap-2">
            <span className="w-4 h-1 bg-route-green rounded-full"></span>
            <span>Alternative Route (Green)</span>
          </div>
        )}
      </div>

      {/* Active Selection Mode Hint Banner */}
      {selectionMode !== 'none' && (
        <div className="absolute top-4 left-16 z-[500] bg-primary text-white text-xs px-3.5 py-2 rounded-xl shadow-elevated flex items-center gap-2">
          <Navigation className="w-3.5 h-3.5 text-sage animate-spin" />
          <span>
            {selectionMode === 'origin' && 'Click anywhere on the map to set Pickup (A)'}
            {selectionMode === 'destination' && 'Click anywhere on the map to set Destination (B)'}
            {selectionMode === 'barrier' && 'Click the exact spot along the route to place barrier'}
          </span>
        </div>
      )}
    </div>
  );
};
