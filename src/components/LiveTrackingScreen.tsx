import React from 'react';
import { motion } from 'motion/react';
import { Phone, Navigation, Clock, MapPin } from 'lucide-react';
import { LiveMap } from './LiveMap';
import { GpsStatusBanner } from './GpsStatusBanner';
import type { GpsStatus } from '../hooks/useLiveLocation';
import { BackButton } from './BackButton';
import { Provider } from '../types';
import { RouteInfo } from '../services/geocoding';
import { LiveCoords } from '../hooks/useLiveLocation';

interface LiveTrackingScreenProps {
  provider: Provider;
  userCoords: LiveCoords | { lat: number; lng: number };
  routeInfo: RouteInfo | null;
  routePolyline: Array<[number, number]> | null;
  estimatedArrival: string | null;
  gpsAccuracy?: number;
  gpsStatus?: GpsStatus;
  gpsError?: string | null;
  onGpsRetry?: () => void;
  onBack: () => void;
  onOpenDashboard: () => void;
}

export const LiveTrackingScreen: React.FC<LiveTrackingScreenProps> = ({
  provider,
  userCoords,
  routeInfo,
  routePolyline,
  estimatedArrival,
  gpsAccuracy,
  gpsStatus = 'watching',
  gpsError,
  onGpsRetry,
  onBack,
  onOpenDashboard,
}) => {
  const userPosition = { lat: userCoords.lat, lng: userCoords.lng };

  return (
    <div className="flex-1 w-full flex flex-col h-full bg-[#0A0A0A] relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 z-30 p-4 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <BackButton onClick={onBack} label="Back" dark />
        </div>
      </div>

      <div className="flex-1 min-h-0 relative">
        <LiveMap
          userPosition={userPosition}
          workers={[provider]}
          selectedWorker={provider}
          routePolyline={routePolyline}
          gpsStatus={gpsStatus}
          gpsError={gpsError}
          gpsAccuracy={gpsAccuracy}
          onGpsRetry={onGpsRetry}
          fullHeight
        />
      </div>

      <motion.div
        initial={{ y: 80 }}
        animate={{ y: 0 }}
        className="relative z-20 bg-white rounded-t-3xl shadow-[0_-8px_40px_rgba(0,0,0,0.15)] border-t border-[#E2E8F0] p-6 pb-8 max-h-[45vh] overflow-y-auto"
      >
        <div className="w-12 h-1 bg-[#E2E8F0] rounded-full mx-auto mb-4" />
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#64748B]">Professional en route</p>
            <h3 className="text-xl font-black text-[#0A0A0A]">{provider.name}</h3>
            <p className="text-sm font-semibold text-[#64748B]">{provider.category}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-[#F5B332]">
              {routeInfo?.durationText?.replace('mins', ' min') ?? provider.distance}
            </div>
            <div className="text-xs font-bold text-[#64748B]">ETA {estimatedArrival ?? '—'}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
            <Navigation size={16} className="mx-auto text-[#F5B332] mb-1" />
            <div className="text-[10px] font-bold text-[#64748B] uppercase">Distance</div>
            <div className="text-sm font-black">{routeInfo?.distanceText ?? provider.distance}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
            <Clock size={16} className="mx-auto text-emerald-600 mb-1" />
            <div className="text-[10px] font-bold text-[#64748B] uppercase">Arrival</div>
            <div className="text-sm font-black">{estimatedArrival ?? 'Soon'}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-center">
            <MapPin size={16} className="mx-auto text-rose-500 mb-1" />
            <div className="text-[10px] font-bold text-[#64748B] uppercase">Area</div>
            <div className="text-sm font-black truncate">{provider.area || provider.location}</div>
          </div>
        </div>

        <div className="flex gap-3">
          {provider.phone && (
            <a
              href={`tel:${provider.phone}`}
              className="flex-1 py-3.5 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <Phone size={16} /> Call
            </a>
          )}
          <button
            type="button"
            onClick={onOpenDashboard}
            className="flex-1 py-3.5 bg-[#F5B332] text-[#0A0A0A] rounded-xl font-black text-xs uppercase tracking-widest"
          >
            Open Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
};
