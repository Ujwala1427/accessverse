export type MobilityProfileType =
  | 'all'
  | 'manual_wheelchair'
  | 'power_wheelchair'
  | 'walker_cane'
  | 'stroller'
  | 'visual_guide';

export type BarrierCategory =
  | 'Broken Footpath'
  | 'Blocked Footpath'
  | 'Construction'
  | 'Stairs'
  | 'Inaccessible Ramp'
  | 'Uneven Surface'
  | 'Road Blockage'
  | 'Missing Tactile Path'
  | 'Unsafe Crossing'
  | 'Other';

export type BarrierSeverity = 'low' | 'medium' | 'high' | 'critical';
export type BarrierStatus = 'active' | 'resolved';

export interface Barrier {
  id: string;
  userId: string;
  userName: string;
  category: BarrierCategory;
  description: string;
  lat: number;
  lng: number;
  address?: string;
  imageUrl?: string;
  status: BarrierStatus;
  severity: BarrierSeverity;
  verificationCount: number;
  resolvedAt?: string;
  resolvedBy?: string;
  duplicateOfId?: string;
  isDemo?: number;
  createdAt: string;
  updatedAt: string;
  verifications?: BarrierVerification[];
}

export interface BarrierVerification {
  id: string;
  barrierId: string;
  userId: string;
  userName: string;
  vote: 'confirm' | 'resolved' | 'duplicate';
  comment?: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  mobilityProfile: MobilityProfileType;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RouteGeometry {
  type: string;
  coordinates: [number, number][]; // [lng, lat]
}

export interface RouteData {
  geometry: RouteGeometry;
  distance: number; // meters
  duration: number; // seconds
  label: string;
  color: string;
  status: 'clear' | 'blocked' | 'safe';
  barriersAvoided?: Barrier[];
  legs?: any[];
}

export interface RoutePlanResponse {
  isBlocked: boolean;
  mobilityProfile: MobilityProfileType;
  originalRoute: RouteData;
  alternativeRoute: RouteData | null;
  blockingBarriers: Barrier[];
  aiExplanation?: {
    explanation: string;
    modelUsed: string;
  };
}

export interface SavedJourney {
  id: string;
  userId: string;
  title: string;
  originName: string;
  originLat: number;
  originLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  mobilityProfile: MobilityProfileType;
  distanceMeters: number;
  durationSeconds: number;
  barriersAvoidedCount: number;
  originalRoute: RouteData;
  alternativeRoute?: RouteData | null;
  createdAt: string;
}

export interface GeocodeResult {
  placeId: number;
  displayName: string;
  lat: number;
  lng: number;
  type?: string;
}

export interface DeepMemoryStats {
  summary: {
    totalBarriers: number;
    activeBarriers: number;
    resolvedBarriers: number;
    resolutionRatePercent: number;
    totalVerifications: number;
    totalUsers: number;
    totalJourneys: number;
  };
  categoryStats: {
    category: BarrierCategory;
    count: number;
    activeCount: number;
    resolvedCount: number;
  }[];
  severityStats: {
    severity: BarrierSeverity;
    count: number;
  }[];
  recentBarriers: Barrier[];
  recentVerifications: {
    id: string;
    barrierId: string;
    userName: string;
    vote: string;
    comment?: string;
    createdAt: string;
    category: string;
  }[];
  topContributors: {
    id: string;
    name: string;
    mobilityProfile: MobilityProfileType;
    reportsCount: number;
    verificationsCount: number;
  }[];
}

export interface AiModelStatus {
  provider: string;
  model: string;
  configured: boolean;
  connected: boolean;
  status: 'ready' | 'unconfigured' | 'error';
  lastTested: string | null;
  latencyMs: number | null;
  error: string | null;
  stats?: {
    successfulRequests: number;
    failedRequests: number;
  };
  capabilities: string[];
}

export interface WeatherRisk {
  type: 'slippery_surfaces' | 'extreme_heat' | 'high_wind' | 'thunderstorm' | string;
  level: 'low' | 'moderate' | 'high' | 'severe';
  title: string;
  description: string;
  affectedProfiles: string[];
}

export interface HourlyWeatherStep {
  time: string;
  temperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  condition: string;
  icon: string;
}

export interface LiveWeatherData {
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    precipitation: number;
    rain: number;
    weatherCode: number;
    weatherCondition: string;
    icon: string;
    windSpeed: number;
    windGusts: number;
    units: {
      temperature: string;
      windSpeed: string;
      precipitation: string;
    };
    time: string;
  };
  hourly: HourlyWeatherStep[];
  accessibility: {
    risks: WeatherRisk[];
    overallRiskLevel: 'low' | 'moderate' | 'high' | 'severe';
    advisories: {
      manual_wheelchair: string[];
      power_wheelchair: string[];
      walker_cane: string[];
      stroller: string[];
      visual_guide: string[];
    };
    hasActiveRisks: boolean;
    disclaimer: string;
  };
  lastUpdated: string;
  attribution: {
    text: string;
    url: string;
  };
}

export interface RouteWeatherImpact {
  corridorSummary: {
    originCondition: string;
    originTemp: number;
    destCondition: string;
    destTemp: number;
    averageTemp: string;
    maxPrecipitation: number;
    overallRiskLevel: 'low' | 'moderate' | 'high' | 'severe';
    hasActiveRisks: boolean;
  };
  combinedRisks: WeatherRisk[];
  originSample: {
    lat: number;
    lng: number;
    current: LiveWeatherData['current'];
    risks: WeatherRisk[];
  };
  destinationSample: {
    lat: number;
    lng: number;
    current: LiveWeatherData['current'];
    risks: WeatherRisk[];
  };
  mobilityAdvisories: {
    manual_wheelchair?: string[];
    power_wheelchair?: string[];
    walker_cane?: string[];
    stroller?: string[];
    visual_guide?: string[];
  };
  disclaimer: string;
  attribution: {
    text: string;
    url: string;
  };
  checkedAt: string;
}



