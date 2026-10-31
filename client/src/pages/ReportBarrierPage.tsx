import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  MapPin,
  Camera,
  Sparkles,
  Send,
  Loader2,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { MapView } from '../components/MapView';
import { BarrierCategory, BarrierSeverity } from '../types';
import { barrierApi, routingApi, aiApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBarriers } from '../context/BarrierContext';

const CATEGORIES: { label: BarrierCategory; icon: string; description: string }[] = [
  { label: 'Broken Footpath', icon: '🚧', description: 'Cracks, deep potholes, sunken slabs' },
  { label: 'Blocked Footpath', icon: '🛑', description: 'Parked scooters, trash piles, encroached path' },
  { label: 'Construction', icon: '🏗️', description: 'Scaffolding, trenches, no safe pedestrian bypass' },
  { label: 'Stairs', icon: '🪜', description: 'Steps without an elevator or adjoining ramp' },
  { label: 'Inaccessible Ramp', icon: '⚠️', description: 'Gradient > 8%, slippery surface, no handrails' },
  { label: 'Uneven Surface', icon: '🧱', description: 'Cobblestones, tree roots, steep cross-slopes' },
  { label: 'Road Blockage', icon: '⛔', description: 'Pedestrian crossing barricaded or closed' },
  { label: 'Missing Tactile Path', icon: '🦯', description: 'Lack of blister pavers for blind pedestrians' },
  { label: 'Unsafe Crossing', icon: '🚦', description: 'No curb cut, lack of audio signals, fast turns' },
  { label: 'Other', icon: '📍', description: 'Other accessibility impediments' },
];

export const ReportBarrierPage: React.FC = () => {
  const { user } = useAuth();
  const { barriers } = useBarriers();
  const navigate = useNavigate();

  const [selectedPoint, setSelectedPoint] = useState<{ lat: number; lng: number } | null>({
    lat: 21.8420,
    lng: 82.7925,
  });
  const [address, setAddress] = useState('Central OpenStreetMap Corridor, India');
  const [category, setCategory] = useState<BarrierCategory>('Broken Footpath');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<BarrierSeverity>('high');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  const handlePointSelect = (coords: { lat: number; lng: number }) => {
    setSelectedPoint(coords);
    routingApi
      .reverseGeocode(coords.lat, coords.lng)
      .then((res) => setAddress(res.displayName))
      .catch(() => setAddress(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`));
  };

  const handleAiAutoCategorize = async () => {
    if (!description || description.trim().length < 5) {
      setErrorMsg('Please type a brief description first for Gemini AI to analyze.');
      return;
    }
    setErrorMsg('');
    setIsAiAnalyzing(true);
    try {
      const result = await aiApi.categorize(description);
      if (result.category) setCategory(result.category as BarrierCategory);
      if (result.severity) setSeverity(result.severity as BarrierSeverity);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPoint) {
      setErrorMsg('Please click on the map to choose the exact barrier location.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please enter a description for the barrier.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description.trim());
      // Append both naming conventions to guarantee compatibility
      formData.append('lat', selectedPoint.lat.toString());
      formData.append('latitude', selectedPoint.lat.toString());
      formData.append('lng', selectedPoint.lng.toString());
      formData.append('longitude', selectedPoint.lng.toString());
      formData.append('address', address);
      formData.append('severity', severity);
      formData.append('status', 'active');
      formData.append('userId', user?.id || 'usr-community');
      formData.append('userName', user?.name || 'Community Member');
      formData.append('timestamp', new Date().toISOString());

      if (photo) formData.append('photo', photo);

      console.log('[ReportBarrierPage Submitting]:', {
        category,
        description: description.trim(),
        latitude: selectedPoint.lat,
        longitude: selectedPoint.lng,
        severity,
        hasPhoto: !!photo
      });

      const created = await barrierApi.create(formData);
      try {
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
      } catch (e) {}

      setSuccess(true);
      setTimeout(() => {
        navigate(`/map?focus=${created.id}&lat=${created.lat}&lng=${created.lng}`);
      }, 1500);
    } catch (err: any) {
      console.error('[ReportBarrierPage Submission Error]:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      const specificError = err.response?.data?.error || err.message;
      setErrorMsg(specificError ? `Error: ${specificError}` : 'Failed to submit barrier report. Please check coordinates and network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle className="w-5 h-5 text-barrier" />
          <span className="text-xs font-bold uppercase tracking-wider text-barrier">
            Community Safety Contribution
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          Report an Accessibility Barrier
        </h1>
        <p className="text-sm text-muted max-w-2xl">
          Pinpoint the exact location on the map below. Once published, your report automatically alerts other navigators and updates pedestrian routing.
        </p>
      </div>

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
          <div>
            <p className="font-bold text-sm">Barrier Successfully Reported & Synced Globally!</p>
            <p className="text-xs text-emerald-700">Redirecting to live map view...</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Side: Map Coordinate Picker (7 Cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-charcoal flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary" />
              1. Click exact location on the map
            </span>
            {selectedPoint && (
              <span className="text-xs font-mono text-muted">
                {selectedPoint.lat.toFixed(5)}, {selectedPoint.lng.toFixed(5)}
              </span>
            )}
          </div>

          <MapView
            center={[21.84, 82.79]}
            zoom={4}
            barriers={barriers}
            selectedPoint={selectedPoint}
            onPointSelect={handlePointSelect}
            className="h-[520px] w-full"
            selectionMode="barrier"
          />

          <div className="p-3 rounded-xl bg-white border border-softborder text-xs text-muted flex items-center justify-between">
            <span>Location: <strong className="text-charcoal">{address}</strong></span>
            <span className="text-primary font-medium">Click map to move pin</span>
          </div>
        </div>

        {/* Right Side: Barrier Details Form (5 Cols) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-softborder shadow-elevated">
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-base font-serif font-bold text-charcoal">
              2. Describe the Obstacle
            </h2>

            {/* Category Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
                Barrier Category <span className="text-barrier">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 border border-softborder rounded-xl">
                {CATEGORIES.map((cat) => {
                  const isSelected = category === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => setCategory(cat.label)}
                      className={`p-2 rounded-lg text-left text-xs transition border flex items-center gap-2 ${
                        isSelected
                          ? 'bg-primary text-white border-primary shadow-subtle'
                          : 'bg-white hover:bg-sage/30 text-charcoal border-transparent'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span className="truncate font-medium">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Description & AI */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-charcoal">
                  Description <span className="text-barrier">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleAiAutoCategorize}
                  disabled={isAiAnalyzing}
                  className="text-[11px] font-semibold text-primary hover:text-primary-hover bg-sage/50 px-2 py-0.5 rounded flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-warning" />
                  {isAiAnalyzing ? 'Analyzing...' : 'AI Auto-Detect'}
                </button>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the impediment: e.g. Three 15cm steps without an adjacent ramp or elevator."
                rows={3}
                required
                className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>

            {/* Severity */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
                Severity
              </label>
              <div className="grid grid-cols-4 gap-2 text-xs">
                {(['low', 'medium', 'high', 'critical'] as BarrierSeverity[]).map((sev) => {
                  const active = severity === sev;
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev)}
                      className={`py-2 rounded-lg text-center font-semibold capitalize border transition ${
                        active
                          ? 'bg-barrier text-white border-barrier'
                          : 'bg-background hover:bg-slate-100 text-charcoal border-softborder'
                      }`}
                    >
                      {sev}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Photo upload */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
                Photo (Optional)
              </label>
              <label className="cursor-pointer flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-primary/40 hover:bg-sage/20 text-xs font-medium text-primary transition">
                <Camera className="w-4 h-4" />
                <span>{photo ? photo.name : 'Upload Barrier Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setPhoto(e.target.files[0]);
                      setPhotoPreview(URL.createObjectURL(e.target.files[0]));
                    }
                  }}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <div className="mt-2 w-16 h-16 rounded-xl overflow-hidden border border-softborder">
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-barrier text-white text-xs font-bold shadow-subtle hover:bg-barrier-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{isSubmitting ? 'Recording Barrier...' : 'Publish Community Report'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

