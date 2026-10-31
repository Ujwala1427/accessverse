import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Compass,
  ArrowRight,
  Shield,
  Users,
  Sparkles,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  Accessibility,
  BatteryCharging,
  Eye,
  Baby,
  Footprints,
  Activity,
  Layers,
  Radio
} from 'lucide-react';
import { analyticsApi } from '../services/api';
import { DeepMemoryStats } from '../types';

export const LandingPage: React.FC = () => {
  const [stats, setStats] = useState<DeepMemoryStats | null>(null);

  useEffect(() => {
    analyticsApi.getDeepMemory().then(setStats).catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
        {/* Soft Background Accents */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-sage/40 rounded-full blur-3xl pointer-events-none -z-10" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Pill Banner */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-softborder shadow-subtle text-xs font-semibold text-primary"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>AI-Powered Urban Accessibility Network</span>
              <span className="text-muted">•</span>
              <span className="text-secondary font-medium">Real-Time Sync</span>
            </motion.div>

            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold text-charcoal tracking-tight leading-[1.12]"
            >
              Every Path Deserves to Be Accessible.
            </motion.h1>

            {/* Supporting Text */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg sm:text-xl text-muted font-normal max-w-2xl mx-auto leading-relaxed"
            >
              Navigate with confidence. Share accessibility barriers. Help everyone discover safer, more inclusive paths.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4"
            >
              <Link
                to="/map"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-primary text-white font-semibold text-base shadow-elevated hover:bg-primary-hover flex items-center justify-center gap-2 group transition"
              >
                <span>Explore Interactive Map</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/report"
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white text-charcoal font-semibold text-base border border-softborder shadow-subtle hover:bg-sage/20 flex items-center justify-center gap-2 transition"
              >
                <AlertTriangle className="w-4 h-4 text-barrier" />
                <span>Report an Obstacle</span>
              </Link>
            </motion.div>
          </div>

          {/* Animated Route Visualization Hero Card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-14 max-w-5xl mx-auto"
          >
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-floating border border-softborder relative overflow-hidden">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-softborder">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-sage/60 text-primary flex items-center justify-center font-bold">
                    <Compass className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-charcoal">
                      The ACCESSVERSE Core Innovation
                    </h3>
                    <p className="text-xs text-muted">
                      One person's barrier report becomes everyone's navigation advantage.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                    <span className="w-2.5 h-0.5 bg-barrier rounded-full" />
                    Blocked Route (Avoided)
                  </span>
                  <span className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    <span className="w-2.5 h-1 bg-route-green rounded-full" />
                    Safe Alternative Route
                  </span>
                </div>
              </div>

              {/* Graphic Flow Visualizer */}
              <div className="py-8 grid grid-cols-1 md:grid-cols-3 gap-6 relative">
                {/* Step 1 */}
                <div className="p-5 rounded-2xl bg-background border border-softborder space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-secondary uppercase tracking-wider">Step 1</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary">Community Input</span>
                  </div>
                  <h4 className="text-base font-serif font-bold text-charcoal">User A Discovers a Barrier</h4>
                  <p className="text-xs text-muted leading-relaxed">
                    A wheelchair user encounters a broken footpath and cracked curb at 768 Market St. They select the exact coordinate on the map and submit the report.
                  </p>
                  <div className="p-2 rounded-lg bg-rose-50 text-rose-800 text-xs flex items-center gap-2 border border-rose-100">
                    <AlertTriangle className="w-4 h-4 text-barrier flex-shrink-0" />
                    <span className="truncate">Saved to Shared Spatial Memory</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="p-5 rounded-2xl bg-background border border-softborder space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-secondary uppercase tracking-wider">Step 2</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">Real-Time Sync</span>
                  </div>
                  <h4 className="text-base font-serif font-bold text-charcoal">Instant Global Propagation</h4>
                  <p className="text-xs text-muted leading-relaxed">
                    Via WebSockets, the barrier coordinates and buffer radius are instantly broadcast across every active user and routing session.
                  </p>
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2 border border-emerald-100">
                    <Radio className="w-4 h-4 text-emerald-600 animate-pulse flex-shrink-0" />
                    <span className="truncate">Database & Socket Synced (0ms lag)</span>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="p-5 rounded-2xl bg-background border border-softborder space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-secondary uppercase tracking-wider">Step 3</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-primary text-white">Dynamic Reroute</span>
                  </div>
                  <h4 className="text-base font-serif font-bold text-charcoal">User B Automatically Detoured</h4>
                  <p className="text-xs text-muted leading-relaxed">
                    User B requests the same route. ACCESSVERSE identifies the obstacle and automatically renders the green alternative route avoiding the hazard.
                  </p>
                  <div className="p-2 rounded-lg bg-sage-light text-primary text-xs flex items-center gap-2 border border-sage">
                    <CheckCircle2 className="w-4 h-4 text-route-green flex-shrink-0" />
                    <span className="truncate">Red route blocked, Green route safe</span>
                  </div>
                </div>
              </div>

              {/* Bottom Quick Action */}
              <div className="pt-4 flex items-center justify-center">
                <Link
                  to="/planner"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-hover group"
                >
                  <span>Experience Dynamic Barrier-Aware Routing in the Journey Planner</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6 MOBILITY PROFILES SECTION */}
      <section className="py-16 bg-white border-y border-softborder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-secondary">
              Tailored Urban Mobility
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal mt-2">
              Every Disability Has Unique Routing Needs
            </h2>
            <p className="text-sm text-muted mt-2">
              ACCESSVERSE adapts obstacle avoidance based on the selected mobility requirement.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Manual Wheelchair',
                icon: Accessibility,
                desc: 'Strictly avoids stairs, steep inclines > 6%, drop-offs, and broken pavement that cause tipping.',
              },
              {
                title: 'Power Wheelchair',
                icon: BatteryCharging,
                desc: 'Prioritizes wide curb cuts, level ground transitions, accessible elevator links, and continuous corridors.',
              },
              {
                title: 'Walker & Cane Pedestrians',
                icon: Footprints,
                desc: 'Minimizes uneven cobblestone surfaces, eliminates high-step thresholds, and factors in safe resting zones.',
              },
              {
                title: 'Stroller & Prams',
                icon: Baby,
                desc: 'Provides seamless step-free navigation for parents and caregivers with smooth curb ramps.',
              },
              {
                title: 'Visual Guide Navigation',
                icon: Eye,
                desc: 'Highlights tactile blister paving, audible signal intersections, and warns against unexpected overhead scaffolds.',
              },
              {
                title: 'Community Memory Engine',
                icon: Users,
                desc: 'A permanent, collective memory where reports are preserved, verified, and continuously refined.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-2xl bg-background border border-softborder hover:border-secondary transition-all hover:shadow-subtle space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-sage flex items-center justify-center text-primary font-bold">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="text-lg font-serif font-bold text-charcoal">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE COMMUNITY IMPACT STATS */}
      <section className="py-16 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-primary text-white rounded-3xl p-8 sm:p-12 shadow-floating relative overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center relative z-10">
              <div>
                <p className="text-3xl sm:text-5xl font-serif font-bold text-sage">
                  {stats?.summary.totalBarriers ?? 28}
                </p>
                <p className="text-xs sm:text-sm text-sage/80 mt-1 uppercase tracking-wider font-semibold">
                  Barriers Mapped
                </p>
              </div>
              <div>
                <p className="text-3xl sm:text-5xl font-serif font-bold text-warning">
                  {stats?.summary.activeBarriers ?? 21}
                </p>
                <p className="text-xs sm:text-sm text-sage/80 mt-1 uppercase tracking-wider font-semibold">
                  Active Hazards Guarded
                </p>
              </div>
              <div>
                <p className="text-3xl sm:text-5xl font-serif font-bold text-emerald-300">
                  {stats?.summary.resolvedBarriers ?? 7}
                </p>
                <p className="text-xs sm:text-sm text-sage/80 mt-1 uppercase tracking-wider font-semibold">
                  Barriers Cleared
                </p>
              </div>
              <div>
                <p className="text-3xl sm:text-5xl font-serif font-bold text-white">
                  100%
                </p>
                <p className="text-xs sm:text-sm text-sage/80 mt-1 uppercase tracking-wider font-semibold">
                  Shared Open Memory
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="py-20 bg-sage-light/50 border-t border-softborder text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-charcoal">
            Ready to Map a More Inclusive World?
          </h2>
          <p className="text-base text-muted max-w-xl mx-auto">
            Join hundreds of urban walkers, wheelchair advocates, and city planners mapping barrier-free paths across the globe.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/register"
              className="px-8 py-3.5 rounded-xl bg-primary text-white font-semibold text-sm shadow-subtle hover:bg-primary-hover transition"
            >
              Create Free Account
            </Link>
            <Link
              to="/map"
              className="px-8 py-3.5 rounded-xl bg-white text-charcoal font-semibold text-sm border border-softborder hover:bg-sage/20 transition"
            >
              Open Live Map
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

