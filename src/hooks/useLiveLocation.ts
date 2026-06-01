import { useEffect, useRef, useState, useCallback } from 'react';

export interface LiveCoords {
  lat: number;
  lng: number;
  accuracy?: number;
  heading?: number | null;
  speed?: number | null;
  updatedAt: number;
}

export type GpsStatus =
  | 'idle'
  | 'loading'
  | 'watching'
  | 'denied'
  | 'unavailable'
  | 'unsupported';

function mapGeoError(code: number): string {
  switch (code) {
    case 1:
      return 'Location permission denied. Browser settings se Allow karein.';
    case 2:
      return 'Location unavailable. GPS / network check karein.';
    case 3:
      return 'Location request timed out. Dobara try karein.';
    default:
      return 'Could not get your location.';
  }
}

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 3000,
  timeout: 20000,
};

/**
 * Production GPS via navigator.geolocation.watchPosition.
 * HTTPS required in production (localhost OK for dev).
 */
export function useLiveLocation(enabled: boolean) {
  const [coords, setCoords] = useState<LiveCoords | null>(null);
  const [status, setStatus] = useState<GpsStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastEmitRef = useRef<number>(0);

  const stop = useCallback(() => {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (status === 'watching') setStatus('idle');
  }, [status]);

  const applyPosition = useCallback((pos: GeolocationPosition) => {
    const now = Date.now();
    if (now - lastEmitRef.current < 800) return;
    lastEmitRef.current = now;

    setCoords({
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy,
      heading: pos.coords.heading,
      speed: pos.coords.speed,
      updatedAt: now,
    });
    setError(null);
    setStatus('watching');
  }, []);

  const handleError = useCallback((err: GeolocationPositionError) => {
    const msg = mapGeoError(err.code);
    setError(msg);
    setStatus(err.code === 1 ? 'denied' : 'unavailable');
    stop();
  }, [stop]);

  const requestOnce = useCallback((): Promise<LiveCoords | null> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setStatus('unsupported');
        setError('GPS is not supported on this device.');
        resolve(null);
        return;
      }
      setStatus('loading');
      setError(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyPosition(pos);
          const c: LiveCoords = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            heading: pos.coords.heading,
            speed: pos.coords.speed,
            updatedAt: Date.now(),
          };
          lastEmitRef.current = Date.now();
          resolve(c);
        },
        (err) => {
          handleError(err);
          resolve(null);
        },
        GEO_OPTIONS
      );
    });
  }, [applyPosition, handleError]);

  const start = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus('unsupported');
      setError('GPS is not supported on this device.');
      return;
    }
    stop();
    setStatus('loading');
    setError(null);
    watchIdRef.current = navigator.geolocation.watchPosition(
      applyPosition,
      handleError,
      GEO_OPTIONS
    );
  }, [applyPosition, handleError, stop]);

  useEffect(() => {
    if (!enabled) {
      stop();
      return;
    }
    start();
    return () => stop();
  }, [enabled, start, stop]);

  return {
    coords,
    status,
    error,
    watching: status === 'watching',
    loading: status === 'loading',
    start,
    stop,
    requestOnce,
  };
}
