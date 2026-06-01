import { useMemo } from 'react';
import { Provider } from '../types';
import { distanceKm, formatDistanceKm } from '../utils/distance';
import type { LiveCoords } from './useLiveLocation';

/** Recompute worker distances when user GPS moves (no API cost) */
export function useLiveDistances(
  providers: Provider[],
  userCoords: { lat: number; lng: number } | LiveCoords | null | undefined
): Provider[] {
  return useMemo(() => {
    if (!userCoords) return providers;

    return providers.map((p) => {
      if (p.lat == null || p.lng == null) return p;
      const km = distanceKm(userCoords.lat, userCoords.lng, p.lat, p.lng);
      return {
        ...p,
        distance: formatDistanceKm(km),
        distanceKm: km,
      };
    });
  }, [providers, userCoords?.lat, userCoords?.lng, (userCoords as LiveCoords)?.updatedAt]);
}
