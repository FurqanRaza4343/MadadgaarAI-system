import { Provider } from '../types';

const API_BASE = import.meta.env.VITE_FASTAPI_URL || '';

/** Production: same-origin Node proxy (/api/...) — alag FastAPI URL optional */
function matchUrl(): string {
  if (import.meta.env.DEV || !API_BASE) return '/api/match-providers';
  return `${API_BASE.replace(/\/$/, '')}/api/v1/match`;
}

function searchUrl(query: string): string {
  if (import.meta.env.DEV || !API_BASE) return `/api/search-providers?${query}`;
  return `${API_BASE.replace(/\/$/, '')}/api/v1/search/providers?${query}`;
}

export interface MatchResult {
  intent: Record<string, unknown>;
  providers: Provider[];
  best_match: Provider | null;
  explanation_ur: string;
}

function mapProvider(p: Record<string, unknown>): Provider {
  const address = p.address ? String(p.address) : undefined;
  const location = String(p.location ?? address?.split(',')[0] ?? p.city ?? '');
  const distKm = p.distance_km != null ? Number(p.distance_km) : undefined;
  return {
    id: String(p.id ?? ''),
    name: String(p.name ?? ''),
    category: String(p.category ?? p.category_display ?? 'General Service'),
    categorySlug: p.category_slug ? String(p.category_slug) : undefined,
    location,
    area: location,
    address,
    city: String(p.city ?? ''),
    distance: String(p.distance ?? (distKm != null ? `${distKm.toFixed(1)}km` : 'N/A')),
    distanceKm: distKm,
    rating: Number(p.rating ?? 4),
    reviewCount: Number(p.review_count ?? 0),
    completedJobs: Number(p.completed_jobs ?? p.review_count ?? 0),
    status: (p.status === 'Busy' ? 'Busy' : 'Available') as Provider['status'],
    lat: p.lat != null ? Number(p.lat) : undefined,
    lng: p.lng != null ? Number(p.lng) : undefined,
    phone: p.phone ? String(p.phone) : undefined,
    whatsapp: p.phone ? String(p.phone) : undefined,
    website: p.website ? String(p.website) : undefined,
    priceRange: String(p.price_range ?? 'Rs. 1,000–3,000'),
  };
}

export async function matchProvidersFromDb(
  query: string,
  city: string,
  userCoords?: { lat: number; lng: number } | null
): Promise<MatchResult> {
  const res = await fetch(matchUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      city,
      lat: userCoords?.lat,
      lng: userCoords?.lng,
      limit: 12,
    }),
  });

  if (!res.ok) {
    throw new Error(`Match API failed: ${res.status}`);
  }

  const data = await res.json();
  return {
    intent: data.intent ?? {},
    providers: (data.providers ?? []).map(mapProvider),
    best_match: data.best_match ? mapProvider(data.best_match) : null,
    explanation_ur: data.explanation_ur ?? '',
  };
}

export async function searchProvidersApi(params: {
  city?: string;
  category?: string;
  lat?: number;
  lng?: number;
  limit?: number;
}): Promise<Provider[]> {
  const qs = new URLSearchParams();
  if (params.city) qs.set('city', params.city);
  if (params.category) qs.set('category', params.category);
  if (params.lat != null) qs.set('lat', String(params.lat));
  if (params.lng != null) qs.set('lng', String(params.lng));
  if (params.limit) qs.set('limit', String(params.limit));

  const res = await fetch(searchUrl(qs.toString()));
  if (!res.ok) return [];
  const data = await res.json();
  return (data ?? []).map(mapProvider);
}
