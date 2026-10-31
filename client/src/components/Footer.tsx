import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Heart, Shield, Accessibility, Sparkles, Github } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-primary text-white pt-16 pb-12 border-t border-primary-hover">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-primary-light/40">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sage flex items-center justify-center text-primary font-bold">
                <Compass className="w-5 h-5 text-primary" />
              </div>
              <span className="text-2xl font-serif font-bold tracking-tight text-white">
                ACCESSVERSE
              </span>
            </div>
            <p className="text-sage text-sm leading-relaxed max-w-md">
              An AI-powered, community-driven accessibility navigation platform designed to ensure every city path is discoverable, dignified, and safe for all mobility requirements.
            </p>
            <div className="pt-2">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-sage text-xs border border-white/10">
                <Sparkles className="w-3.5 h-3.5 text-warning" />
                "One person's barrier report becomes everyone's navigation advantage."
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold tracking-wider uppercase text-sage mb-4">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/map" className="hover:text-white transition">Interactive Map</Link>
              </li>
              <li>
                <Link to="/report" className="hover:text-white transition">Report an Obstacle</Link>
              </li>
              <li>
                <Link to="/community" className="hover:text-white transition">Community Database</Link>
              </li>
              <li>
                <Link to="/planner" className="hover:text-white transition">Accessible Journey Planner</Link>
              </li>
              <li>
                <Link to="/deep-memory" className="hover:text-white transition">Deep Memory & Analytics</Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-white transition">Gemini AI Assistant</Link>
              </li>
            </ul>
          </div>

          {/* Mobility Profiles */}
          <div>
            <h4 className="text-sm font-semibold tracking-wider uppercase text-sage mb-4">
              Mobility Support
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-light"></span>
                Manual & Power Wheelchairs
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-light"></span>
                Walker & Cane Pedestrians
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-light"></span>
                Strollers & Parents
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-light"></span>
                Visual Guide & Tactile Seekers
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-light"></span>
                Shared Spatial Memory Engine
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-sage/80 gap-4">
          <p>© {new Date().getFullYear()} ACCESSVERSE. Built for inclusive urban mobility.</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1 text-white">
              <Accessibility className="w-4 h-4 text-secondary-light" />
              WCAG 2.1 AA Compliant Design
            </span>
            <span>Real-time Geo-Spatial Sync Enabled</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

