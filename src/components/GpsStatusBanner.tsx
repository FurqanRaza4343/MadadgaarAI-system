import React from 'react';
import { Loader2, MapPin, AlertCircle } from 'lucide-react';
import type { GpsStatus } from '../hooks/useLiveLocation';

interface GpsStatusBannerProps {
  status: GpsStatus;
  error: string | null;
  accuracy?: number;
  onRetry?: () => void;
  compact?: boolean;
}

export const GpsStatusBanner: React.FC<GpsStatusBannerProps> = ({
  status,
  error,
  accuracy,
  onRetry,
  compact,
}) => {
  if (status === 'watching' && !error) {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold ${
          compact ? 'text-[10px] px-2.5 py-1' : 'text-xs px-3 py-1.5'
        }`}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        Live GPS
        {accuracy != null && <span className="text-emerald-600/80">±{Math.round(accuracy)}m</span>}
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 text-amber-900 font-bold ${
          compact ? 'text-[10px] px-2.5 py-1' : 'text-xs px-3 py-1.5'
        }`}
      >
        <Loader2 size={compact ? 12 : 14} className="animate-spin" />
        GPS locating...
      </div>
    );
  }

  if (error || status === 'denied' || status === 'unavailable') {
    return (
      <div
        className={`flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 text-red-800 ${
          compact ? 'text-[10px] p-2' : 'text-xs p-3'
        }`}
      >
        <AlertCircle size={compact ? 14 : 16} className="flex-shrink-0" />
        <span className="font-semibold flex-1">{error || 'GPS unavailable'}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-3 py-1 rounded-lg bg-red-600 text-white font-bold uppercase text-[10px]"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (status === 'unsupported') {
    return (
      <div className="text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-200">
        GPS not supported
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 text-[#64748B] font-bold ${
        compact ? 'text-[10px]' : 'text-xs'
      }`}
    >
      <MapPin size={12} />
      Enable GPS for live distance
    </div>
  );
};
