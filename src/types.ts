import type { TutorLevel } from './constants/tutor';

export interface Provider {
  id: string;
  name: string;
  category: string;
  categorySlug?: string;
  location: string;
  area?: string;
  address?: string;
  city: string;
  distance: string;
  distanceKm?: number;
  rating: number;
  reviewCount?: number;
  completedJobs: number;
  status: 'Available' | 'Busy';
  lat?: number;
  lng?: number;
  priceRange?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  imageUrl?: string;
  /** Tutor: which levels they teach */
  tutorLevels?: TutorLevel[];
  tutorEducation?: string;
  teachesUpTo?: string;
  tutorSubjects?: string;
  isDemoNearby?: boolean;
}

export type { TutorLevel };

export type ScreenId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/** Professional account linked to Clerk user */
export interface WorkerProfile extends Provider {
  clerkUserId: string;
  email?: string;
  experienceYears?: number;
  bio?: string;
  skills?: string;
  priceRange: string;
  updatedAt?: string;
}


export interface ParsedIntent {
  service: string;
  location: string;
  time: string;
  urgency: 'Standard' | 'Urgent';
  isFallback: boolean;
  antigravityData?: any;
  providerSource?: string;
}


export interface AgentLog {
  timestamp: string;
  agent: string;
  action: string;
  status: 'success' | 'error' | 'processing' | 'warning';
  details?: string;
}

export interface RouteInfo {
  distanceText: string;
  durationText: string;
  distanceMeters: number;
  durationSeconds: number;
  routeName: string;
  polyline?: string;
}
