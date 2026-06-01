import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Loader2 } from 'lucide-react';
import { Provider } from '../types';
import { RouteInfo } from '../services/geocoding';
import type { GpsStatus } from '../hooks/useLiveLocation';
import { GpsStatusBanner } from './GpsStatusBanner';

export interface LiveMapProps {
  userPosition: { lat: number; lng: number };
  workers: Provider[];
  selectedWorker?: Provider | null;
  routePolyline?: Array<[number, number]> | null;
  gpsStatus?: GpsStatus;
  gpsError?: string | null;
  gpsAccuracy?: number;
  onGpsRetry?: () => void;
  fullHeight?: boolean;
  className?: string;
}

/** Reliable OSM raster — works without CARTO style JSON */
const OSM_RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

function createUserMarkerEl(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'relative flex h-6 w-6 items-center justify-center pointer-events-none';
  el.innerHTML = `
    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-50"></span>
    <span class="relative inline-flex rounded-full h-5 w-5 bg-emerald-500 border-[3px] border-white shadow-lg"></span>
  `;
  return el;
}

function createWorkerMarkerEl(worker: Provider, selected: boolean): HTMLDivElement {
  const el = document.createElement('div');
  el.className = selected
    ? 'w-10 h-10 rounded-full border-4 border-[#F5B332] bg-white shadow-lg flex items-center justify-center'
    : 'w-8 h-8 rounded-xl bg-white border-2 border-[#E11D48] text-[#E11D48] flex items-center justify-center text-[10px] font-black shadow-md cursor-pointer hover:scale-110 transition-transform';
  el.innerHTML = selected
    ? '<div class="w-3 h-3 rounded-full bg-[#F5B332]"></div>'
    : worker.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
  return el;
}

function workerPopupHtml(worker: Provider): string {
  const loc = (worker.area || worker.location || worker.city || '').replace(/'/g, '&#39;');
  return `<div class="p-3 bg-white border border-[#E2E8F0] rounded-xl shadow-lg max-w-[220px] font-sans">
    <p class="text-xs font-bold text-[#0A0A0A]">${worker.name}</p>
    <p class="text-[10px] text-[#475569]">${worker.category}</p>
    <p class="text-[9px] text-[#64748B]">📍 ${loc}</p>
    <div class="flex justify-between mt-2 pt-1.5 border-t border-[#E2E8F0] text-[9.5px]">
      <span class="text-emerald-600 font-bold">⭐ ${worker.rating}</span>
      <span class="text-[#E11D48] font-bold">${worker.distance}</span>
    </div>
  </div>`;
}

export const LiveMap: React.FC<LiveMapProps> = ({
  userPosition,
  workers,
  selectedWorker,
  routePolyline,
  gpsStatus = 'idle',
  gpsError,
  gpsAccuracy,
  onGpsRetry,
  fullHeight,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const workerMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const initializedRef = useRef(false);

  function syncWorkers(map: maplibregl.Map, list: Provider[], selectedId?: string) {
    const ids = new Set(list.filter((w) => w.lat != null && w.lng != null).map((w) => w.id));
    workerMarkersRef.current.forEach((marker, id) => {
      if (!ids.has(id)) {
        marker.remove();
        workerMarkersRef.current.delete(id);
      }
    });
    list.forEach((worker) => {
      if (worker.lat == null || worker.lng == null) return;
      const isSelected = worker.id === selectedId;
      let existing = workerMarkersRef.current.get(worker.id);
      if (existing) {
        existing.setLngLat([worker.lng, worker.lat]);
        existing.getPopup()?.setHTML(workerPopupHtml(worker));
      } else {
        const popup = new maplibregl.Popup({ offset: 22, closeButton: false }).setHTML(
          workerPopupHtml(worker)
        );
        existing = new maplibregl.Marker({ element: createWorkerMarkerEl(worker, isSelected) })
          .setLngLat([worker.lng, worker.lat])
          .setPopup(popup)
          .addTo(map);
        workerMarkersRef.current.set(worker.id, existing);
      }
    });
    if (selectedId) {
      const sel = list.find((w) => w.id === selectedId);
      if (sel?.lat != null && sel.lng != null) {
        const m = workerMarkersRef.current.get(selectedId);
        if (m) {
          m.remove();
          const popup = new maplibregl.Popup({ offset: 28, closeButton: false }).setHTML(
            workerPopupHtml(sel)
          );
          const marker = new maplibregl.Marker({ element: createWorkerMarkerEl(sel, true) })
            .setLngLat([sel.lng, sel.lat])
            .setPopup(popup)
            .addTo(map);
          workerMarkersRef.current.set(selectedId, marker);
        }
      }
    }
  }

  function syncRoute(map: maplibregl.Map, polyline?: Array<[number, number]> | null) {
    if (map.getLayer('route-line')) map.removeLayer('route-line');
    if (map.getSource('route')) map.removeSource('route');
    if (!polyline || polyline.length < 2) return;
    map.addSource('route', {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: polyline },
        properties: {},
      },
    });
    map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#F5B332', 'line-width': 5, 'line-opacity': 0.9 },
    });
  }

  function fitBounds(map: maplibregl.Map, user: { lat: number; lng: number }, list: Provider[]) {
    const bounds = new maplibregl.LngLatBounds();
    bounds.extend([user.lng, user.lat]);
    list.forEach((w) => {
      if (w.lat != null && w.lng != null) bounds.extend([w.lng, w.lat]);
    });
    try {
      map.fitBounds(bounds, { padding: 72, maxZoom: 16, duration: 600 });
    } catch {
      map.setCenter([user.lng, user.lat]);
      map.setZoom(15);
    }
  }

  const finishMapSetup = (map: maplibregl.Map) => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    map.resize();
    userMarkerRef.current = new maplibregl.Marker({ element: createUserMarkerEl() })
      .setLngLat([userPosition.lng, userPosition.lat])
      .addTo(map);
    syncWorkers(map, workers, selectedWorker?.id);
    syncRoute(map, routePolyline);
    fitBounds(map, userPosition, workers);
    setMapReady(true);
    setMapError(null);
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let cancelled = false;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_RASTER_STYLE,
      center: [userPosition.lng, userPosition.lat],
      zoom: 14,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const ready = () => {
      if (cancelled) return;
      finishMapSetup(map);
    };

    map.once('load', ready);
    map.on('error', (e) => {
      console.warn('Map error:', e);
      setMapError('Map tiles slow — retrying…');
    });

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !initializedRef.current) {
        try {
          finishMapSetup(map);
        } catch {
          setMapError('Map could not load. Check internet.');
        }
      }
    }, 2500);

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);

    mapRef.current = map;

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      ro.disconnect();
      workerMarkersRef.current.forEach((m) => m.remove());
      workerMarkersRef.current.clear();
      userMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
      initializedRef.current = false;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([userPosition.lng, userPosition.lat]);
    }
    syncWorkers(map, workers, selectedWorker?.id);
    fitBounds(map, userPosition, workers);
  }, [workers, selectedWorker?.id, userPosition.lat, userPosition.lng, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncRoute(map, routePolyline);
  }, [routePolyline, mapReady]);

  const showLoader = !mapReady;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[#E2E8F0] shadow-md ${
        fullHeight ? 'h-full min-h-[300px]' : 'min-h-[300px] h-[320px]'
      } ${className}`}
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full min-h-[280px]" />

      {showLoader && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F8FAFC]">
          <div className="flex flex-col items-center gap-2 text-[#64748B]">
            <Loader2 className="animate-spin text-[#F5B332]" size={32} />
            <span className="text-xs font-bold uppercase tracking-widest">Map loading...</span>
          </div>
        </div>
      )}

      {mapError && mapReady && (
        <p className="absolute bottom-12 left-3 right-3 z-10 text-[10px] text-amber-800 bg-amber-50 px-2 py-1 rounded-lg border border-amber-200">
          {mapError}
        </p>
      )}

      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto">
          <GpsStatusBanner
            status={gpsStatus}
            error={gpsError ?? null}
            accuracy={gpsAccuracy}
            onRetry={onGpsRetry}
            compact
          />
        </div>
        <div className="pointer-events-none flex gap-2 text-[9px] font-bold">
          <span className="px-2 py-1 rounded-md bg-white/90 border border-[#E2E8F0] shadow-sm flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> You
          </span>
          <span className="px-2 py-1 rounded-md bg-white/90 border border-[#E2E8F0] shadow-sm flex items-center gap-1">
            <span className="w-2 h-2 rounded bg-[#E11D48]" /> Worker
          </span>
        </div>
      </div>
    </div>
  );
};

export default LiveMap;
