import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Compass,
  MapPin,
  AlertOctagon,
  Users,
  Brain,
  Sparkles,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  ChevronDown,
  User as UserIcon,
  MoreHorizontal
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Primary 6 Navigation Links
  const navLinks = [
    { name: 'Explore Map', path: '/map', icon: Compass },
    { name: 'Report Barrier', path: '/report', icon: AlertOctagon },
    { name: 'Community', path: '/community', icon: Users },
    { name: 'Planner', path: '/planner', icon: MapPin },
    { name: 'Deep Memory', path: '/deep-memory', icon: Brain },
    { name: 'AI Assistant', path: '/ai-assistant', icon: Sparkles },
  ];

  const isActive = (path: string) => location.pathname === path;

  // Split links for intermediate tablet screens (4 primary + 2 in More dropdown)
  const primaryTabletLinks = navLinks.slice(0, 4);
  const secondaryTabletLinks = navLinks.slice(4);
  const isSecondaryActive = secondaryTabletLinks.some((l) => isActive(l.path));

  return (
    <nav className="sticky top-0 z-50 bg-[#F7F6F0]/95 backdrop-blur-md border-b border-softborder">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Consistent Desktop Height: 78px (between 76px and 84px) */}
        <div className="flex items-center justify-between h-[78px] gap-2 lg:gap-4">
          
          {/* ======================================================== */}
          {/* LEFT SECTION — Brand Logo & Subtitle                      */}
          {/* ======================================================== */}
          <div className="flex-shrink-0 flex items-center">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-subtle group-hover:scale-105 transition-transform duration-200">
                <Compass className="w-5 h-5 text-sage" />
              </div>
              <div className="flex flex-col justify-center">
                <span className="text-xl font-bold font-serif tracking-tight text-primary leading-tight">
                  ACCESSVERSE
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase text-secondary leading-none mt-0.5">
                  Inclusive Mobility
                </span>
              </div>
            </Link>
          </div>

          {/* ======================================================== */}
          {/* CENTER SECTION — Main Navigation Links                     */}
          {/* ======================================================== */}
          {/* Full Desktop Navigation (>= 1180px): All 6 items in one row */}
          <div className="hidden xl:flex items-center justify-center flex-1 min-w-0 px-2">
            <div className="flex items-center gap-1 2xl:gap-1.5">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-[13px] 2xl:text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                      active
                        ? 'bg-primary text-white shadow-subtle'
                        : 'text-charcoal/80 hover:text-primary hover:bg-sage/40'
                    }`}
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 ${active ? 'text-sage' : 'text-secondary'}`} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Tablet / Medium Desktop Navigation (900px - 1179px): 4 items + "More" */}
          <div className="hidden md:flex xl:hidden items-center justify-center flex-1 min-w-0 px-1">
            <div className="flex items-center gap-1">
              {primaryTabletLinks.map((link) => {
                const Icon = link.icon;
                const active = isActive(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      active
                        ? 'bg-primary text-white shadow-subtle'
                        : 'text-charcoal/80 hover:text-primary hover:bg-sage/40'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-sage' : 'text-secondary'}`} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}

              {/* More dropdown for secondary items */}
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    isSecondaryActive
                      ? 'bg-primary text-white shadow-subtle'
                      : 'text-charcoal/80 hover:text-primary hover:bg-sage/40'
                  }`}
                >
                  <MoreHorizontal className="w-3.5 h-3.5" />
                  <span>More</span>
                  <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
                </button>

                {moreMenuOpen && (
                  <div className="absolute left-0 mt-2 w-44 bg-white rounded-xl shadow-elevated border border-softborder p-1.5 z-50 space-y-0.5">
                    {secondaryTabletLinks.map((link) => {
                      const Icon = link.icon;
                      const active = isActive(link.path);
                      return (
                        <Link
                          key={link.path}
                          to={link.path}
                          onClick={() => setMoreMenuOpen(false)}
                          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition ${
                            active
                              ? 'bg-primary text-white'
                              : 'text-charcoal hover:bg-sage/30'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${active ? 'text-sage' : 'text-secondary'}`} />
                          <span>{link.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* RIGHT SECTION — Live Sync Indicator & User Controls        */}
          {/* ======================================================== */}
          <div className="hidden md:flex items-center justify-end gap-3 flex-shrink-0">
            {/* Live Sync Status Indicator */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/80 whitespace-nowrap shadow-sm"
              title={isConnected ? 'Real-Time OpenStreetMap Sync Active' : 'Connecting to Real-Time Network...'}
            >
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span className="text-[11px] font-semibold">
                {isConnected ? 'Live Sync' : 'Connecting'}
              </span>
            </div>

            {/* User Profile Dropdown or Auth Actions */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2.5 p-1.5 pr-2.5 rounded-xl hover:bg-white border border-transparent hover:border-softborder transition-all duration-150"
                  aria-expanded={userMenuOpen}
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs border border-primary/20 flex-shrink-0">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left text-xs hidden lg:block">
                    <p className="font-bold text-charcoal leading-tight truncate max-w-[110px]">
                      {user.name.split(' ')[0]}
                    </p>
                    <p className="text-[10px] text-muted capitalize leading-none mt-0.5 truncate max-w-[110px]">
                      {user.role === 'admin' ? 'Auditor' : user.mobilityProfile.replace('_', ' ')}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-muted opacity-70" />
                </button>

                {/* Dropdown Menu */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-elevated border border-softborder p-1.5 z-50 space-y-0.5 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-2.5 border-b border-softborder mb-1">
                      <p className="text-[11px] text-muted">Signed in as</p>
                      <p className="text-xs font-bold text-charcoal truncate">{user.name}</p>
                      <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sage/60 text-primary capitalize">
                        {user.mobilityProfile.replace('_', ' ')}
                      </span>
                    </div>

                    <Link
                      to="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg transition"
                    >
                      Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg transition"
                    >
                      Profile & Mobility Mode
                    </Link>
                    <Link
                      to="/history"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg transition"
                    >
                      Journey History
                    </Link>

                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-primary hover:bg-sage/30 rounded-lg transition border-t border-softborder pt-2"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                        Admin Moderation
                      </Link>
                    )}

                    <div className="border-t border-softborder my-1" />
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-xs font-semibold text-primary hover:bg-sage/40 rounded-xl transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs font-bold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-subtle transition whitespace-nowrap"
                >
                  Join Community
                </Link>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* MOBILE MENU TRIGGER BUTTON (< 768px)                       */}
          {/* ======================================================== */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-charcoal hover:bg-sage/40 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================== */}
      {/* MOBILE DRAWER / DROPDOWN VIEW                              */}
      {/* ========================================================== */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-softborder bg-white px-4 pt-3 pb-6 space-y-2 shadow-elevated">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                  active ? 'bg-primary text-white shadow-subtle' : 'text-charcoal hover:bg-sage/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-sage' : 'text-secondary'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}

          <div className="pt-3 border-t border-softborder">
            {user ? (
              <div className="space-y-2">
                <div className="px-3.5 py-2.5 bg-sage/20 rounded-xl">
                  <p className="text-xs font-bold text-charcoal">{user.name}</p>
                  <p className="text-[10px] text-muted capitalize">{user.mobilityProfile.replace('_', ' ')}</p>
                </div>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg"
                >
                  Dashboard
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg"
                >
                  Profile & Preferences
                </Link>
                <Link
                  to="/history"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-charcoal hover:bg-sage/30 rounded-lg"
                >
                  Journey History
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3.5 py-2 text-xs font-semibold text-primary hover:bg-sage/30 rounded-lg"
                  >
                    Admin Moderation
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 text-xs font-semibold text-primary border border-primary/20 rounded-xl"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 text-xs font-bold text-white bg-primary rounded-xl shadow-subtle"
                >
                  Join Community
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
