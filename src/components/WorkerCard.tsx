import React from 'react';
import { MapPin, Star, Phone, Globe, MessageCircle, Navigation, User } from 'lucide-react';
import { Provider } from '../types';
import { SERVICE_GRADIENTS, SERVICE_EMOJI } from '../constants/marketing';
import { tutorLevelLabel } from '../constants/tutor';
import type { TutorLevel } from '../constants/tutor';

interface WorkerCardProps {
  provider: Provider;
  selected?: boolean;
  onSelect?: () => void;
  onRoute?: () => void;
  routeLoading?: boolean;
  compact?: boolean;
}

export const WorkerCard: React.FC<WorkerCardProps> = ({
  provider,
  selected,
  onSelect,
  onRoute,
  routeLoading,
  compact = false,
}) => {
  const areaLabel = provider.area || provider.location?.split(',')[0] || provider.city;
  const avatarGradient = SERVICE_GRADIENTS[provider.category] || SERVICE_GRADIENTS.Tutor;
  const avatarEmoji = SERVICE_EMOJI[provider.category] || '👤';
  const initials = provider.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={`rounded-2xl border transition-all ${
        selected
          ? 'border-[#F5B332] ring-2 ring-[#F5B332]/30 bg-amber-50/50'
          : 'border-[#E2E8F0] bg-white hover:border-[#F5B332]/60'
      } ${compact ? 'p-4' : 'p-6'} shadow-sm hover:shadow-md`}
    >
      <div className={`flex ${compact ? 'flex-col gap-4' : 'flex-col lg:flex-row lg:items-start gap-6'}`}>
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div
            className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#F5B332]/30 flex-shrink-0 flex items-center justify-center text-xl font-black text-white shadow-sm"
            style={{ background: avatarGradient }}
          >
            {provider.imageUrl ? (
              <img src={provider.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <span title={provider.name}>{avatarEmoji || initials}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-lg text-[#0A0A0A] truncate">{provider.name}</h4>
            <p className="text-sm font-bold text-[#64748B] mt-0.5">{provider.category}</p>

            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-100">
                <Star size={12} fill="currentColor" /> {provider.rating} ({provider.reviewCount ?? 0} reviews)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8FAFC] text-[#0A0A0A] text-xs font-bold border border-[#E2E8F0]">
                <Navigation size={12} /> {provider.distance}
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase ${
                  provider.status === 'Available'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-zinc-100 text-zinc-500'
                }`}
              >
                {provider.status}
              </span>
            </div>

            {provider.category === 'Tutor' && (provider.tutorEducation || provider.tutorLevels?.length) && (
              <div className="mt-3 p-3 rounded-xl bg-purple-50 border border-purple-100 text-xs space-y-1.5">
                {provider.tutorEducation && (
                  <p className="font-bold text-purple-900">🎓 {provider.tutorEducation}</p>
                )}
                {provider.teachesUpTo && (
                  <p className="text-purple-800">
                    <span className="font-bold">Expert for:</span> {provider.teachesUpTo}
                  </p>
                )}
                {provider.tutorSubjects && (
                  <p className="text-purple-700">Subjects: {provider.tutorSubjects}</p>
                )}
                {provider.tutorLevels && provider.tutorLevels.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {provider.tutorLevels.map((lv: TutorLevel) => (
                      <span
                        key={lv}
                        className="px-2 py-0.5 rounded-md bg-white border border-purple-200 text-[10px] font-black text-purple-800"
                      >
                        {tutorLevelLabel(lv)}
                      </span>
                    ))}
                  </div>
                )}
                {provider.isDemoNearby && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    ● Nearby — Live on map
                  </span>
                )}
              </div>
            )}

            {!compact && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div className="flex items-start gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <MapPin size={16} className="text-[#F5B332] mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[#64748B]">Area / Location</div>
                    <div className="font-semibold text-[#0A0A0A]">{areaLabel}</div>
                    {provider.address && provider.address !== areaLabel && (
                      <div className="text-xs text-[#64748B] mt-1 line-clamp-2">{provider.address}</div>
                    )}
                    <div className="text-xs text-[#94A3B8] mt-1">{provider.city}, Pakistan</div>
                  </div>
                </div>

                {provider.phone && (
                  <a
                    href={`tel:${provider.phone}`}
                    className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 transition-colors"
                  >
                    <Phone size={16} className="text-emerald-600 mt-0.5" />
                    <div>
                      <div className="text-[10px] font-bold uppercase text-emerald-700">Phone</div>
                      <div className="font-bold text-emerald-900">{provider.phone}</div>
                    </div>
                  </a>
                )}

                {provider.website && (
                  <a
                    href={provider.website.startsWith('http') ? provider.website : `https://${provider.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 p-3 rounded-xl bg-blue-50 border border-blue-100 hover:bg-blue-100 transition-colors sm:col-span-2"
                  >
                    <Globe size={16} className="text-blue-600 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-blue-700">Website</div>
                      <div className="font-semibold text-blue-900 truncate">{provider.website}</div>
                    </div>
                  </a>
                )}

                {provider.priceRange && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-100 sm:col-span-2">
                    <span className="text-lg">💰</span>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-amber-800">Estimated price</div>
                      <div className="font-bold text-amber-900">{provider.priceRange}</div>
                      <div className="text-xs text-amber-700">{provider.completedJobs}+ jobs completed</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {(onSelect || onRoute) && (
          <div className={`flex ${compact ? 'flex-row' : 'flex-col'} gap-2 flex-shrink-0`}>
            {onRoute && (
              <button
                type="button"
                onClick={onRoute}
                disabled={routeLoading}
                className="px-5 py-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-black uppercase tracking-widest hover:bg-[#E2E8F0] transition-all"
              >
                {routeLoading ? '...' : 'Route & ETA'}
              </button>
            )}
            {onSelect && (
              <button
                type="button"
                onClick={onSelect}
                disabled={provider.status === 'Busy'}
                className={`px-6 py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${
                  provider.status === 'Available'
                    ? 'bg-[#F5B332] text-[#0A0A0A] hover:bg-[#E0A020]'
                    : 'bg-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
                }`}
              >
                {provider.status === 'Available' ? 'View & Book' : 'Busy'}
              </button>
            )}
            {provider.phone && (
              <a
                href={`https://wa.me/${provider.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-xl bg-[#25D366] text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <MessageCircle size={14} /> WhatsApp
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
