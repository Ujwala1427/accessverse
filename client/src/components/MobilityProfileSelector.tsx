import React from 'react';
import { MobilityProfileType } from '../types';
import {
  Users,
  Accessibility,
  BatteryCharging,
  Eye,
  Baby,
  Footprints
} from 'lucide-react';

interface MobilityProfileSelectorProps {
  selected: MobilityProfileType;
  onChange: (profile: MobilityProfileType) => void;
  compact?: boolean;
}

export const mobilityProfiles = [
  {
    id: 'all' as MobilityProfileType,
    name: 'All Profiles',
    description: 'General pedestrian view showing all active accessibility reports.',
    icon: Users,
    avoidances: 'Standard overview',
  },
  {
    id: 'manual_wheelchair' as MobilityProfileType,
    name: 'Manual Wheelchair',
    description: 'Prioritizes zero stairs, smooth curb drops, gentle slopes, and paved pathways.',
    icon: Accessibility,
    avoidances: 'Stairs, steep slopes > 6%, broken pavement',
  },
  {
    id: 'power_wheelchair' as MobilityProfileType,
    name: 'Power Wheelchair',
    description: 'Requires wider curb cuts, elevator alternatives, and clear passage widths.',
    icon: BatteryCharging,
    avoidances: 'Narrow sidewalk gaps, high curbs, deep gravel',
  },
  {
    id: 'walker_cane' as MobilityProfileType,
    name: 'Walker & Cane',
    description: 'Focuses on smooth footpaths, minimal loose cobbles, and nearby rest spots.',
    icon: Footprints,
    avoidances: 'Uneven surfaces, slippery ramps, long stairwells',
  },
  {
    id: 'stroller' as MobilityProfileType,
    name: 'Stroller / Pram',
    description: 'Favours step-free crossings, wide sidewalk corridors, and ramp connections.',
    icon: Baby,
    avoidances: 'Flights of stairs, barricaded crosswalks',
  },
  {
    id: 'visual_guide' as MobilityProfileType,
    name: 'Visual Guide',
    description: 'Highlights continuous tactile paving, audio signals, and obstacle-free corridors.',
    icon: Eye,
    avoidances: 'Missing tactile paving, unexpected construction poles',
  },
];

export const MobilityProfileSelector: React.FC<MobilityProfileSelectorProps> = ({
  selected,
  onChange,
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {mobilityProfiles.map((p) => {
          const Icon = p.icon;
          const isSelected = selected === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(p.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-primary text-white shadow-subtle'
                  : 'bg-white text-charcoal hover:bg-sage/40 border border-softborder'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-sage' : 'text-secondary'}`} />
              {p.name}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {mobilityProfiles.map((p) => {
        const Icon = p.icon;
        const isSelected = selected === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            className={`p-3.5 rounded-xl text-left border transition-all ${
              isSelected
                ? 'bg-sage/20 border-primary ring-1 ring-primary shadow-subtle'
                : 'bg-white border-softborder hover:border-secondary/50 hover:bg-slate-50/50'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-1.5">
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isSelected ? 'bg-primary text-white' : 'bg-sage/50 text-primary'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-charcoal">{p.name}</p>
                <span className="text-[10px] text-muted block truncate max-w-[160px]">
                  {p.avoidances}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted leading-relaxed line-clamp-2">
              {p.description}
            </p>
          </button>
        );
      })}
    </div>
  );
};

