import React, { useState, useEffect } from 'react';
import {
  X,
  AlertTriangle,
  Camera,
  MapPin,
  Sparkles,
  Send,
  Loader2,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { BarrierCategory, BarrierSeverity } from '../types';
import { barrierApi, routingApi, aiApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface BarrierModalProps {
  isOpen: boolean;
  onClose: () => void;
  coordinates: { lat: number; lng: number } | null;
  onBarrierCreated: (newBarrier: any) => void;
}

const CATEGORIES: { label: BarrierCategory; icon: string; description: string }[] = [
  { label: 'Broken Footpath', icon: '🚧', description: 'Cracks, deep holes, sunken slabs' },
  { label: 'Blocked Footpath', icon: '🛑', description: 'Parked scooters, bins, encroached path' },
  { label: 'Construction', icon: '🏗️', description: 'Scaffolding, trench, no safe bypass' },
  { label: 'Stairs', icon: '🪜', description: 'Steps without an elevator or adjoining ramp' },
  { label: 'Inaccessible Ramp', icon: '⚠️', description: 'Gradient > 8%, missing handrails, slippery' },
  { label: 'Uneven Surface', icon: '🧱', description: 'Cobblestones, tree roots, steep cross-slopes' },
  { label: 'Road Blockage', icon: '⛔', description: 'Pedestrian crossing barricaded or closed' },
  { label: 'Missing Tactile Path', icon: '🦯', description: 'Lack of blister pavers for blind pedestrians' },
  { label: 'Unsafe Crossing', icon: '🚦', description: 'No curb cut, lack of audio signals, fast turns' },
  { label: 'Other', icon: '📍', description: 'Other accessibility impediments' },
];

export const BarrierModal: React.FC<BarrierModalProps> = ({
  isOpen,
  onClose,
  coordinates,
  onBarrierCreated,
}) => {
  const { user } = useAuth();
  const [category, setCategory] = useState<BarrierCategory>('Broken Footpath');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<BarrierSeverity>('high');
  const [address, setAddress] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reverse geocode when coordinates change
  useEffect(() => {
    if (coordinates) {
      routingApi
        .reverseGeocode(coordinates.lat, coordinates.lng)
        .then((res) => {
          setAddress(res.displayName);
        })
        .catch(() => {
          setAddress(`${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`);
        });
    }
  }, [coordinates]);

  if (!isOpen || !coordinates) return null;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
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
      if (result.category) {
        setCategory(result.category as BarrierCategory);
      }
      if (result.severity) {
        setSeverity(result.severity as BarrierSeverity);
      }
    } catch (err) {
      console.error('AI categorization error:', err);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!description.trim()) {
      setErrorMsg('Please provide a descriptive explanation of the barrier.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description.trim());
      // Append both naming conventions to guarantee compatibility
      formData.append('lat', coordinates.lat.toString());
      formData.append('latitude', coordinates.lat.toString());
      formData.append('lng', coordinates.lng.toString());
      formData.append('longitude', coordinates.lng.toString());
      formData.append('address', address);
      formData.append('severity', severity);
      formData.append('status', 'active');
      formData.append('userId', user?.id || 'usr-community');
      formData.append('userName', user?.name || 'Community Member');
      formData.append('timestamp', new Date().toISOString());

      if (photo) {
        formData.append('photo', photo);
      }

      console.log('[Submitting Barrier Report]:', {
        category,
        description: description.trim(),
        latitude: coordinates.lat,
        longitude: coordinates.lng,
        severity,
        hasPhoto: !!photo
      });

      const created = await barrierApi.create(formData);

      // Trigger celebration confetti
      try {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch (e) {}

      onBarrierCreated(created);
      onClose();
    } catch (err: any) {
      console.error('[BarrierModal Submission Error]:', {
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
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-charcoal/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-floating border border-softborder relative my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-muted hover:text-charcoal rounded-xl hover:bg-slate-100 transition"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-barrier-light text-barrier flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-bold text-charcoal">
              Report Accessibility Barrier
            </h2>
            <p className="text-xs text-muted">
              Your report immediately protects other pedestrians & wheelchair users.
            </p>
          </div>
        </div>

        {/* Captured Coordinates Pinout */}
        <div className="bg-sage-light/70 p-3 rounded-xl border border-sage flex items-start gap-2.5 mb-5">
          <MapPin className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
          <div className="text-xs text-charcoal min-w-0">
            <p className="font-semibold text-primary">Exact Geographical Coordinates Selected:</p>
            <p className="font-mono text-[11px] text-charcoal-muted">
              Latitude: {coordinates.lat.toFixed(6)} | Longitude: {coordinates.lng.toFixed(6)}
            </p>
            {address && <p className="text-muted truncate mt-0.5">{address}</p>}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Barrier Category Grid */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-2">
              Select Barrier Category <span className="text-barrier">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto p-1 border border-softborder rounded-xl">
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
                    <span className="text-base">{cat.icon}</span>
                    <span className="font-medium truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description & AI Button */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-charcoal">
                Barrier Description <span className="text-barrier">*</span>
              </label>
              <button
                type="button"
                onClick={handleAiAutoCategorize}
                disabled={isAiAnalyzing}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-primary-hover bg-sage/50 px-2.5 py-1 rounded-md transition"
              >
                {isAiAnalyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-warning" />
                )}
                {isAiAnalyzing ? 'Analyzing...' : 'Auto-Categorize with AI'}
              </button>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Deep pothole and sunken concrete slab. Manual wheelchair wheels would get trapped. No ramp available."
              rows={3}
              required
              className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none transition"
            />
          </div>

          {/* Severity Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Severity Level
            </label>
            <div className="grid grid-cols-4 gap-2 text-xs">
              {(['low', 'medium', 'high', 'critical'] as BarrierSeverity[]).map((sev) => {
                const active = severity === sev;
                const colors = {
                  low: active ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  medium: active ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-800 border-amber-200',
                  high: active ? 'bg-rose-500 text-white' : 'bg-rose-50 text-rose-800 border-rose-200',
                  critical: active ? 'bg-rose-700 text-white' : 'bg-rose-100 text-rose-950 border-rose-300',
                };
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverity(sev)}
                    className={`py-2 rounded-lg text-center font-semibold capitalize border transition ${colors[sev]}`}
                  >
                    {sev}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photograph Upload (Optional) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Photograph (Optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-primary/40 hover:bg-sage/20 text-xs font-medium text-primary transition">
                <Camera className="w-4 h-4" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-softborder">
                  <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setPhoto(null);
                      setPhotoPreview(null);
                    }}
                    className="absolute top-0 right-0 bg-black/60 text-white p-0.5 rounded-bl"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-softborder">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-muted hover:text-charcoal rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-barrier hover:bg-barrier-hover text-white text-xs font-bold shadow-subtle transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {isSubmitting ? 'Recording Barrier...' : 'Publish Barrier Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

