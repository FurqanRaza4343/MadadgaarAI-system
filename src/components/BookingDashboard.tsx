import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useUser } from '@clerk/clerk-react';
import {
  User, Phone, MapPin, Clock, CreditCard, Globe, Star, Navigation,
  Banknote, Smartphone, Building2, CheckCircle2, AlertTriangle, MessageCircle,
} from 'lucide-react';
import { LiveMap } from './LiveMap';
import type { GpsStatus } from '../hooks/useLiveLocation';
import { BackButton } from './BackButton';
import { RequireAuth } from './RequireAuth';
import { Provider } from '../types';
import { RouteInfo } from '../services/geocoding';
import { LiveCoords } from '../hooks/useLiveLocation';

export type PaymentMethod = 'cash' | 'easypaisa' | 'bank_transfer';

interface PriceBreakdown {
  total: number;
  base: number;
  distanceCost: number;
  urgencyFee: number;
}

interface BookingDashboardProps {
  worker: Provider;
  bookingId: string;
  estimatedArrival: string | null;
  routeInfo: RouteInfo | null;
  routePolyline: Array<[number, number]> | null;
  userCoords: { lat: number; lng: number } | null;
  liveCoords?: LiveCoords | null;
  gpsStatus?: GpsStatus;
  gpsError?: string | null;
  onGpsRetry?: () => void;
  pricing: PriceBreakdown;
  serviceName?: string;
  city?: string;
  area?: string;
  paymentMethod: PaymentMethod;
  onPaymentChange: (m: PaymentMethod) => void;
  onCancel: () => void;
  onBack: () => void;
  onTrackLive: () => void;
}

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; sub: string; icon: React.ReactNode }[] = [
  { id: 'cash', label: 'Cash (Hand to Hand)', sub: 'Pay worker on arrival', icon: <Banknote size={20} /> },
  { id: 'easypaisa', label: 'Easypaisa / JazzCash', sub: 'Mobile wallet transfer', icon: <Smartphone size={20} /> },
  { id: 'bank_transfer', label: 'Bank Transfer', sub: 'IBFT before or after service', icon: <Building2 size={20} /> },
];

export const BookingDashboard: React.FC<BookingDashboardProps> = ({
  worker,
  bookingId,
  estimatedArrival,
  routeInfo,
  routePolyline,
  userCoords,
  liveCoords,
  gpsStatus,
  gpsError,
  onGpsRetry,
  pricing,
  serviceName,
  city,
  area,
  paymentMethod,
  onPaymentChange,
  onCancel,
  onBack,
  onTrackLive,
}) => {
  const { user } = useUser();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  const mapCenter = liveCoords ?? userCoords ?? { lat: worker.lat ?? 33.68, lng: worker.lng ?? 73.05 };
  const userPosition = { lat: mapCenter.lat, lng: mapCenter.lng };

  return (
    <RequireAuth
      title="Booking dashboard ke liye sign in"
      message="Payment, worker details aur booking status dekhne ke liye pehle sign up ya sign in karein."
    >
    <div className="flex-1 w-full bg-[#F8FAFC] flex flex-col h-full overflow-y-auto">
      <div className="bg-[#0A0A0A] text-white p-6 md:p-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <BackButton onClick={onBack} label="Home" dark />
            <button
              type="button"
              onClick={onTrackLive}
              className="px-5 py-2.5 bg-[#F5B332] text-[#0A0A0A] rounded-xl font-black text-xs uppercase tracking-widest"
            >
              Live Map Tracking
            </button>
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-[#F5B332] text-xs font-bold uppercase tracking-widest">Booking Dashboard</p>
              <h1 className="text-3xl font-black mt-1">Service in Progress</h1>
              <p className="font-mono text-sm text-[#94A3B8] mt-2">#{bookingId}</p>
            </div>
            {user && (
              <div className="flex items-center gap-3 bg-zinc-800/80 px-4 py-2 rounded-full border border-zinc-700">
                <img src={user.imageUrl} alt="" className="w-9 h-9 rounded-full border-2 border-[#F5B332]" />
                <div className="text-sm font-bold">{user.fullName}</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto w-full px-4 md:px-6 -mt-6 relative z-10 space-y-6 pb-12">
        {/* Map strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl overflow-hidden border border-[#E2E8F0] shadow-xl h-[280px]"
        >
          <LiveMap
            userPosition={userPosition}
            workers={[worker]}
            selectedWorker={worker}
            routePolyline={routePolyline}
            gpsStatus={gpsStatus}
            gpsError={gpsError}
            onGpsRetry={onGpsRetry}
          />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Worker full details */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-[#E2E8F0] space-y-5"
          >
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 size={20} />
              <span className="text-xs font-black uppercase tracking-widest">Confirmed Professional</span>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F5B332]/15 text-[#F5B332] flex items-center justify-center">
                <User size={28} />
              </div>
              <div>
                <h2 className="text-2xl font-black text-[#0A0A0A]">{worker.name}</h2>
                <p className="font-bold text-[#64748B]">{worker.category}</p>
                <div className="flex items-center gap-2 mt-2 text-sm font-bold">
                  <Star size={14} className="text-[#F5B332]" fill="#F5B332" />
                  {worker.rating} · {worker.reviewCount ?? worker.completedJobs} reviews · {worker.completedJobs} jobs
                </div>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex gap-3 p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <MapPin className="text-[#F5B332] flex-shrink-0" size={18} />
                <div>
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">Service location</div>
                  <div className="font-bold text-[#0A0A0A]">{area || worker.location}, {city || worker.city}</div>
                  {worker.address && (
                    <div className="text-[#64748B] mt-1">{worker.address}</div>
                  )}
                </div>
              </div>

              {worker.phone && (
                <a href={`tel:${worker.phone}`} className="flex gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-100 hover:bg-emerald-100">
                  <Phone className="text-emerald-600" size={18} />
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-700">Phone</div>
                    <div className="font-black text-emerald-900">{worker.phone}</div>
                  </div>
                </a>
              )}

              {worker.website && (
                <a
                  href={worker.website.startsWith('http') ? worker.website : `https://${worker.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex gap-3 p-4 rounded-2xl bg-blue-50 border border-blue-100"
                >
                  <Globe className="text-blue-600" size={18} />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-blue-700">Website</div>
                    <div className="font-semibold text-blue-900 truncate">{worker.website}</div>
                  </div>
                </a>
              )}

              <div className="flex gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <Navigation className="text-amber-700" size={18} />
                <div>
                  <div className="text-[10px] font-bold uppercase text-amber-800">Distance & ETA</div>
                  <div className="font-bold">{worker.distance} · {routeInfo?.durationText ?? 'Calculating...'}</div>
                  <div className="text-amber-800 text-xs mt-1">Arrival: {estimatedArrival ?? 'Soon'}</div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {worker.phone && (
                <>
                  <a
                    href={`tel:${worker.phone}`}
                    className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-black text-xs uppercase text-center"
                  >
                    Call Now
                  </a>
                  <a
                    href={`https://wa.me/${worker.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 bg-[#25D366] text-white rounded-xl font-black text-xs uppercase flex items-center justify-center gap-1"
                  >
                    <MessageCircle size={14} /> WhatsApp
                  </a>
                </>
              )}
            </div>
          </motion.div>

          {/* Pricing + Payment */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-[#E2E8F0]">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="text-[#F5B332]" size={20} />
                <h3 className="font-black text-lg">Pricing Breakdown</h3>
              </div>
              {serviceName && (
                <p className="text-sm font-bold text-[#64748B] mb-4">Service: {serviceName}</p>
              )}
              <div className="space-y-2 text-sm font-bold border-b border-[#E2E8F0] pb-4 mb-4">
                <div className="flex justify-between"><span className="text-[#64748B]">Base fee</span><span>Rs. {pricing.base}</span></div>
                <div className="flex justify-between"><span className="text-[#64748B]">Distance ({worker.distance})</span><span>Rs. {pricing.distanceCost}</span></div>
                {pricing.urgencyFee > 0 && (
                  <div className="flex justify-between"><span className="text-[#64748B]">Urgent surcharge</span><span>Rs. {pricing.urgencyFee}</span></div>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="font-black text-lg">Total (estimate)</span>
                <span className="text-2xl font-black text-emerald-600">Rs. {pricing.total}</span>
              </div>
              <p className="text-xs text-[#64748B] mt-3 leading-relaxed">
                Final bill service complete hone ke baad confirm hoga. Zyada complex kaam par extra charge ho sakta hai.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-6 md:p-8 shadow-xl border border-[#E2E8F0]">
              <h3 className="font-black text-lg mb-4">Payment Method</h3>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onPaymentChange(opt.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                      paymentMethod === opt.id
                        ? 'border-[#F5B332] bg-amber-50/80'
                        : 'border-[#E2E8F0] hover:border-[#F5B332]/40'
                    }`}
                  >
                    <div className={`p-2 rounded-xl ${paymentMethod === opt.id ? 'bg-[#F5B332] text-[#0A0A0A]' : 'bg-[#F8FAFC] text-[#64748B]'}`}>
                      {opt.icon}
                    </div>
                    <div>
                      <div className="font-black text-sm">{opt.label}</div>
                      <div className="text-xs text-[#64748B] font-semibold">{opt.sub}</div>
                    </div>
                    {paymentMethod === opt.id && <CheckCircle2 className="ml-auto text-[#F5B332]" size={20} />}
                  </button>
                ))}
              </div>

              {!paymentDone ? (
                <button
                  type="button"
                  onClick={() => setPaymentDone(true)}
                  className="w-full mt-4 py-4 bg-[#0A0A0A] text-white rounded-xl font-black uppercase tracking-widest text-xs"
                >
                  Mark Payment as {paymentMethod === 'cash' ? 'Cash on Delivery' : 'Initiated'}
                </button>
              ) : (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold text-center">
                  ✓ Payment status recorded ({PAYMENT_OPTIONS.find((p) => p.id === paymentMethod)?.label})
                </div>
              )}
            </div>

            <div className="bg-red-50 rounded-2xl p-5 border border-red-100">
              <h4 className="font-bold text-red-800 flex items-center gap-2 mb-2">
                <AlertTriangle size={18} /> Cancel booking
              </h4>
              <p className="text-xs text-red-700 mb-3">Cancellation fee Rs. 50 may apply.</p>
              {!showCancelConfirm ? (
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  className="w-full py-3 bg-white text-red-600 border border-red-200 rounded-xl font-bold text-xs uppercase"
                >
                  Cancel Booking
                </button>
              ) : (
                <div className="space-y-2">
                  <button type="button" onClick={onCancel} className="w-full py-3 bg-red-600 text-white rounded-xl font-black text-xs uppercase">
                    Confirm Cancel
                  </button>
                  <button type="button" onClick={() => setShowCancelConfirm(false)} className="w-full py-2 text-red-800 text-xs font-bold">
                    Keep Booking
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* Status timeline */}
        <div className="bg-white rounded-3xl p-6 border border-[#E2E8F0] shadow-lg">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} className="text-[#64748B]" />
            <h3 className="font-black text-sm uppercase tracking-widest text-[#64748B]">Live status</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Booked', 'Worker notified', 'En route', 'Arriving', 'In service', 'Complete'].map((s, i) => (
              <span
                key={s}
                className={`px-3 py-1.5 rounded-full text-xs font-bold ${
                  i <= 2 ? 'bg-emerald-100 text-emerald-800' : 'bg-[#F8FAFC] text-[#94A3B8] border border-[#E2E8F0]'
                }`}
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
    </RequireAuth>
  );
};
