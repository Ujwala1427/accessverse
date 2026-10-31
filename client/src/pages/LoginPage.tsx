import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Lock, Mail, ArrowRight, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setLoading(true);

    try {
      await login(demoEmail, demoPass);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to sign in with demo credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-floating border border-softborder space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-sage mx-auto flex items-center justify-center text-primary shadow-subtle">
            <Compass className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-charcoal">
            Welcome Back
          </h1>
          <p className="text-xs text-muted">
            Sign in to access your saved journeys and community barrier memory.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-3.5" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@accessverse.org"
                required
                className="w-full text-xs pl-10 pr-4 py-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-charcoal mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3.5" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full text-xs pl-10 pr-4 py-3 rounded-xl border border-softborder focus:border-primary focus:ring-1 focus:ring-primary outline-none transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary text-white text-xs font-bold shadow-subtle hover:bg-primary-hover transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Logins for instant evaluation */}
        <div className="pt-4 border-t border-softborder space-y-2">
          <p className="text-[11px] font-semibold text-muted text-center uppercase tracking-wider">
            Quick One-Click Test Accounts
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickLogin('demo@accessverse.org', 'access1234')}
              className="p-2.5 rounded-xl border border-softborder bg-sage/20 hover:bg-sage/40 text-left transition flex items-center gap-2"
            >
              <UserCheck className="w-4 h-4 text-primary flex-shrink-0" />
              <div className="text-[11px] leading-tight">
                <p className="font-bold text-charcoal">Maya Chen</p>
                <p className="text-muted text-[10px]">Wheelchair Advocate</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('admin@accessverse.org', 'AdminAccess2026!')}
              className="p-2.5 rounded-xl border border-softborder bg-emerald-50 hover:bg-emerald-100/70 text-left transition flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
              <div className="text-[11px] leading-tight">
                <p className="font-bold text-charcoal">Admin Auditor</p>
                <p className="text-muted text-[10px]">City Coordinator</p>
              </div>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-muted">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Join the community
          </Link>
        </p>
      </div>
    </div>
  );
};

