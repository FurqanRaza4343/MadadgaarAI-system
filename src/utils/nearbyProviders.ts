import { Provider } from '../types';
import { distanceKm, formatDistanceKm } from './distance';
import { injectNearbyDemoWorkers } from './nearbyDemoWorkers';

const MAX_KM = 1.2;
const SNAP_OFFSETS = [
  { kmNorth: 0.35, kmEast: 0.12 },
  { kmNorth: -0.22, kmEast: 0.48 },
  { kmNorth: 0.58, kmEast: -0.18 },
  { kmNorth: 0.15, kmEast: 0.62 },
  { kmNorth: -0.4, kmEast: 0.2 },
];

function offsetCoord(
  base: { lat: number; lng: number },
  kmNorth: number,
  kmEast: number
): { lat: number; lng: number } {
  const lat = base.lat + kmNorth / 111;
  const lng = base.lng + kmEast / (111 * Math.cos((base.lat * Math.PI) / 180));
  return { lat, lng };
}

/** Real worker ID/name — coords & distance snapped near user for demo/video */
export function snapProviderNearUser(
  provider: Provider,
  userCoords: { lat: number; lng: number },
  index: number
): Provider {
  const o = SNAP_OFFSETS[index % SNAP_OFFSETS.length];
  const pos = offsetCoord(userCoords, o.kmNorth, o.kmEast);
  const km = distanceKm(userCoords.lat, userCoords.lng, pos.lat, pos.lng);
  return {
    ...provider,
    lat: pos.lat,
    lng: pos.lng,
    distance: formatDistanceKm(km),
    distanceKm: km,
    isDemoNearby: true,
  };
}

/** Only show workers within ~1.2 km — demo + snapped real profiles */
export function prepareNearbyOnlyProviders(
  fromApi: Provider[],
  userCoords: { lat: number; lng: number },
  category: string,
  city: string,
  area?: string,
  limit = 6
): Provider[] {
  const demos = injectNearbyDemoWorkers([], userCoords, category, city, area);
  const snappedReal = fromApi
    .filter((p) => p.name)
    .slice(0, 3)
    .map((p, i) => snapProviderNearUser(p, userCoords, i + demos.length));

  const byName = new Map<string, Provider>();
  [...demos, ...snappedReal].forEach((p) => {
    if ((p.distanceKm ?? 99) <= MAX_KM) byName.set(p.name.toLowerCase(), p);
  });

  return Array.from(byName.values())
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    .slice(0, limit);
}

export function applyNearbyRouteEstimate(
  provider: Provider,
  userCoords: { lat: number; lng: number }
): { distanceText: string; durationText: string; durationSeconds: number; polyline: [number, number][] } {
  const km = provider.distanceKm ?? distanceKm(userCoords.lat, userCoords.lng, provider.lat ?? userCoords.lat, provider.lng ?? userCoords.lng);
  const mins = Math.max(8, Math.min(18, Math.round(km * 12 + 6)));
  return {
    distanceText: `${km.toFixed(1)} km`,
    durationText: `${mins} mins`,
    durationSeconds: mins * 60,
    polyline: [
      [userCoords.lng, userCoords.lat],
      [provider.lng ?? userCoords.lng, provider.lat ?? userCoords.lat],
    ],
  };
}
