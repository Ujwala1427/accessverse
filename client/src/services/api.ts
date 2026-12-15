import axios from 'axios';
import {
  User,
  Barrier,
  RoutePlanResponse,
  SavedJourney,
  GeocodeResult,
  DeepMemoryStats,
  MobilityProfileType,
  AiModelStatus,
  LiveWeatherData,
  RouteWeatherImpact
} from '../types';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 12000,
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessverse_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auth Endpoints
export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await api.post<{ user: User; token: string }>('/auth/login', credentials);
    return res.data;
  },
  register: async (userData: {
    name: string;
    email: string;
    password: string;
    mobilityProfile?: MobilityProfileType;
    bio?: string;
  }) => {
    const res = await api.post<{ user: User; token: string }>('/auth/register', userData);
    return res.data;
  },
  getMe: async () => {
    const res = await api.get<{
      user: User;
      stats: {
        barriersReported: number;
        journeysPlanned: number;
        verificationsGiven: number;
      };
    }>('/auth/me');
    return res.data;
  },
  updateProfile: async (updates: Partial<User>) => {
    const res = await api.put<{ user: User }>('/auth/profile', updates);
    return res.data;
  },
};

// Barriers Endpoints
export const barrierApi = {
  getAll: async (params?: {
    status?: string;
    category?: string;
    search?: string;
    minLat?: number;
    maxLat?: number;
    minLng?: number;
    maxLng?: number;
  }) => {
    const res = await api.get<Barrier[]>('/barriers', { params });
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get<Barrier>(`/barriers/${id}`);
    return res.data;
  },
  create: async (data: FormData | Record<string, any>) => {
    // When sending FormData, omit manual Content-Type header so browser/Axios generates boundary automatically
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    const config = isFormData ? {} : { headers: { 'Content-Type': 'application/json' } };
    const res = await api.post<Barrier>('/barriers', data, config);
    return res.data;
  },
  verify: async (id: string, vote: 'confirm' | 'resolved' | 'duplicate', comment?: string) => {
    const res = await api.post<{ success: boolean; barrier: Barrier }>(`/barriers/${id}/verify`, {
      vote,
      comment,
    });
    return res.data;
  },
  updateStatus: async (id: string, status: 'active' | 'resolved') => {
    const res = await api.patch<Barrier>(`/barriers/${id}/status`, { status });
    return res.data;
  },
  delete: async (id: string) => {
    const res = await api.delete<{ success: boolean }>(`/barriers/${id}`);
    return res.data;
  },
};

// Routing Endpoints
export const routingApi = {
  geocode: async (query: string) => {
    const res = await api.get<GeocodeResult[]>('/routing/geocode', { params: { q: query } });
    return res.data;
  },
  reverseGeocode: async (lat: number, lng: number) => {
    const res = await api.get<{ displayName: string }>('/routing/reverse-geocode', {
      params: { lat, lng },
    });
    return res.data;
  },
  planRoute: async (payload: {
    origin: { lat: number; lng: number };
    destination: { lat: number; lng: number };
    mobilityProfile?: MobilityProfileType;
    includeAiExplanation?: boolean;
  }) => {
    const res = await api.post<RoutePlanResponse>('/routing/plan', payload);
    return res.data;
  },
  checkRoute: async (geometry: any, mobilityProfile?: MobilityProfileType) => {
    const res = await api.post<{ isAffected: boolean; blockingBarriers: Barrier[] }>(
      '/routing/check',
      { geometry, mobilityProfile }
    );
    return res.data;
  },
};

// Journeys Endpoints
export const journeyApi = {
  save: async (journeyData: any) => {
    const res = await api.post<SavedJourney>('/journeys', journeyData);
    return res.data;
  },
  getAll: async () => {
    const res = await api.get<SavedJourney[]>('/journeys');
    return res.data;
  },
  getById: async (id: string) => {
    const res = await api.get<SavedJourney>(`/journeys/${id}`);
    return res.data;
  },
};

// Deep Memory & Analytics Endpoints
export const analyticsApi = {
  getDeepMemory: async () => {
    const res = await api.get<DeepMemoryStats>('/analytics/deep-memory');
    return res.data;
  },
};

// Google Gemma 4 AI Endpoints
export const aiApi = {
  getStatus: async (refresh = false) => {
    const res = await api.get<AiModelStatus>('/ai/status', {
      params: refresh ? { refresh: 'true' } : undefined
    });
    return res.data;
  },
  testConnection: async () => {
    const res = await api.post<{
      success: boolean;
      provider: string;
      model: string;
      reply?: string;
      error?: string;
      latencyMs: number;
      testedAt: string;
    }>('/ai/test');
    return res.data;
  },
  analyzeNaturalLanguage: async (text: string) => {
    const res = await api.post<{
      intent: string;
      urgency: string;
      entities: { locations: string[]; barriersMentioned: string[]; mobilityAids: string[] };
      summary: string;
      model: string;
      provider: string;
      latencyMs: number;
    }>('/ai/analyze', { text });
    return res.data;
  },
  voiceAssist: async (transcript: string) => {
    const res = await api.post<{
      cleanedTranscript: string;
      action: string;
      confidence: number;
      model: string;
      provider: string;
    }>('/ai/voice-assist', { transcript });
    return res.data;
  },
  extractJourney: async (query: string) => {
    const res = await api.post<{
      originQuery: string;
      destinationQuery: string;
      avoidancePreferences: string[];
      isComplete: boolean;
      model: string;
      provider: string;
    }>('/ai/extract-journey', { query });
    return res.data;
  },
  identifyMobility: async (description: string) => {
    const res = await api.post<{
      suggestedProfile: string;
      keyRequirements: string[];
      explanation: string;
      model: string;
      provider: string;
    }>('/ai/mobility-identify', { description });
    return res.data;
  },
  categorize: async (text: string) => {
    const res = await api.post<{
      category: string;
      severity: string;
      confidence: number;
      suggestedTitle: string;
      accessibilityImpact: string;
      model?: string;
      provider?: string;
    }>('/ai/categorize', { text });
    return res.data;
  },
  summarizeBarrier: async (description: string) => {
    const res = await api.post<{
      title: string;
      shortSummary: string;
      recommendedAction: string;
      model?: string;
      provider?: string;
    }>('/ai/summarize-barrier', { description });
    return res.data;
  },
  explainRoute: async (payload: {
    originalRoute: any;
    alternativeRoute: any;
    blockingBarriers: Barrier[];
    mobilityProfile: MobilityProfileType;
  }) => {
    const res = await api.post<{
      explanation: string;
      model: string;
      provider: string;
      latencyMs: number;
    }>('/ai/explain-route', payload);
    return res.data;
  },
  chat: async (payload: {
    message: string;
    conversationHistory?: { role: 'user' | 'model'; content: string }[];
    userLocation?: { lat: number; lng: number } | null;
  }) => {
    const res = await api.post<{
      reply: string;
      model: string;
      provider: string;
      latencyMs: number;
      barrierContextCount: number;
    }>('/ai/assistant', payload);
    return res.data;
  },
  communitySummary: async (corridorName: string, barriersList: any[]) => {
    const res = await api.post<{
      summary: string;
      model: string;
      provider: string;
      latencyMs: number;
    }>('/ai/community-summary', { corridorName, barriersList });
    return res.data;
  },
};

// Weather-Aware Accessibility Endpoints (Open-Meteo)
export const weatherApi = {
  getCurrent: async (lat: number, lng: number) => {
    const res = await api.get<LiveWeatherData>('/weather/current', {
      params: { lat, lng }
    });
    return res.data;
  },
  getRouteWeather: async (payload: {
    origin: { lat: number; lng: number };
    destination: { lat: number; lng: number };
  }) => {
    const res = await api.post<RouteWeatherImpact>('/weather/route', payload);
    return res.data;
  }
};

export default api;

