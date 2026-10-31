import React, { useState } from 'react';
import {
  User,
  Shield,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Save,
  Loader2,
  HeartHandshake
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MobilityProfileSelector } from '../components/MobilityProfileSelector';
import { MobilityProfileType } from '../types';

export const UserProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [mobilityProfile, setMobilityProfile] = useState<MobilityProfileType>(
    user?.mobilityProfile || 'manual_wheelchair'
  );
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-xs text-muted">
        Please sign in to view and customize your mobility profile.
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      await updateUser({
        name,
        mobilityProfile,
        bio,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error(e);
      alert('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <User className="w-5 h-5 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Accessibility Profile
          </span>
        </div>
        <h1 className="text-3xl font-serif font-bold text-charcoal">
          My Mobility Preferences
        </h1>
        <p className="text-sm text-muted">
          Customize your routing parameters and mobility requirements to receive personalized barrier avoidance.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Profile and routing preferences updated successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white p-6 sm:p-8 rounded-3xl border border-softborder shadow-elevated space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full text-xs p-3 rounded-xl border border-softborder bg-slate-50 text-muted cursor-not-allowed"
            />
          </div>
        </div>

        {/* Mobility Profile */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-2">
            Active Mobility Mode
          </label>
          <MobilityProfileSelector
            selected={mobilityProfile}
            onChange={setMobilityProfile}
          />
        </div>

        {/* Bio */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
            Personal Navigation Notes & Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="e.g. Navigating with a standard manual wheelchair; requires smooth curb transitions."
            className="w-full text-xs p-3 rounded-xl border border-softborder focus:border-primary outline-none"
          />
        </div>

        {/* Account Metadata */}
        <div className="p-4 rounded-xl bg-background border border-softborder flex items-center justify-between text-xs text-muted">
          <span>Account Role: <strong className="text-charcoal capitalize">{user.role}</strong></span>
          <span>Joined: {new Date(user.createdAt).toLocaleDateString()}</span>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? 'Saving Preferences...' : 'Save Mobility Profile'}</span>
        </button>
      </form>
    </div>
  );
};

