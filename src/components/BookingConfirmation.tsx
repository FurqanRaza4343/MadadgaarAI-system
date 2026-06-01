import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Provider } from '../types';
import { RouteInfo } from '../services/geocoding';
import { CheckCircle2, Clock, MapPin, User, TrendingUp } from 'lucide-react';

interface BookingConfirmationProps {
  provider: Provider;
  bookingId: string;
  estimatedArrival: string | null;
  routeInfo: RouteInfo | null;
  totalPrice: number;
  onClose: () => void;
}

export const BookingConfirmation: React.FC<BookingConfirmationProps> = ({
  provider,
  bookingId,
  estimatedArrival,
  routeInfo,
  totalPrice,
  onClose
}) => {
  const [step, setStep] = useState(0);
  const [arrivalWindow, setArrivalWindow] = useState<string>('');

  useEffect(() => {
    const timer = setInterval(() => setStep(s => Math.min(5, s + 1)), 800);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (estimatedArrival && routeInfo) {
      const [hours, mins] = estimatedArrival.split(':');
      const etaDate = new Date();
      etaDate.setHours(parseInt(hours), parseInt(mins));
      
      const windowStart = new Date(etaDate.getTime() - 10 * 60000); // -10 mins
      const windowEnd = new Date(etaDate.getTime() + 5 * 60000); // +5 mins
      
      const startStr = `${String(windowStart.getHours()).padStart(2, '0')}:${String(windowStart.getMinutes()).padStart(2, '0')}`;
      const endStr = `${String(windowEnd.getHours()).padStart(2, '0')}:${String(windowEnd.getMinutes()).padStart(2, '0')}`;
      
      setArrivalWindow(`${startStr} - ${endStr}`);
    }
  }, [estimatedArrival, routeInfo]);

  const steps = [
    { label: 'Booking Confirmed', icon: '✓' },
    { label: 'Professional Notified', icon: '📲' },
    { label: 'Route Optimized', icon: '🗺️' },
    { label: 'En Route', icon: '🚗' },
    { label: 'Arriving Soon', icon: '📍' },
    { label: 'Job Complete', icon: '🎉' }
  ];

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-3 md:p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-[#0A0A0A]/80 backdrop-blur-sm" />
      
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-4 md:p-8 overflow-hidden max-h-[90vh] overflow-y-auto">
        
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#10B981] to-[#F5B332]" />
        
        <div className="space-y-6 md:space-y-8">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center w-12 md:w-16 h-12 md:h-16 mx-auto rounded-full bg-[#10B981] shadow-lg">
              <CheckCircle2 className="text-white" size={24} strokeWidth={3} />
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0A0A0A]">Booking Confirmed!</h2>
            <p className="text-[#64748B] font-bold uppercase tracking-widest text-xs md:text-sm">{bookingId}</p>
          </div>

          {/* Professional Details */}
          <div className="bg-[#F8FAFC] p-4 md:p-6 rounded-2xl border border-[#E2E8F0]">
            <div className="flex items-center gap-3 md:gap-4 mb-4 md:mb-6">
              <div className="w-12 md:w-14 h-12 md:h-14 rounded-full bg-[#F5B332] flex items-center justify-center text-white font-black flex-shrink-0">
                <User size={18} />
              </div>
              <div>
                <h3 className="font-extrabold text-base md:text-lg text-[#0A0A0A]">{provider.name}</h3>
                <p className="text-xs md:text-sm text-[#64748B] font-bold">{provider.category} • ⭐{provider.rating}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 md:gap-4 text-center">
              <div className="bg-white p-2 md:p-4 rounded-xl border border-[#E2E8F0]">
                <div className="text-[10px] md:text-xs uppercase tracking-widest text-[#64748B] font-bold mb-1 md:mb-2">ETA</div>
                <div className="text-lg md:text-2xl font-black text-[#0A0A0A]">{estimatedArrival}</div>
              </div>
              <div className="bg-white p-2 md:p-4 rounded-xl border border-[#E2E8F0]">
                <div className="text-[10px] md:text-xs uppercase tracking-widest text-[#64748B] font-bold mb-1 md:mb-2">Window</div>
                <div className="text-xs md:text-lg font-black text-[#0A0A0A]">{arrivalWindow}</div>
              </div>
              <div className="bg-white p-2 md:p-4 rounded-xl border border-[#E2E8F0]">
                <div className="text-[10px] md:text-xs uppercase tracking-widest text-[#64748B] font-bold mb-1 md:mb-2">Amount</div>
                <div className="text-lg md:text-2xl font-black text-[#10B981]">Rs. {totalPrice}</div>
              </div>
            </div>
          </div>

          {/* Route Info */}
          {routeInfo && (
            <div className="bg-[#0A0A0A] text-white p-4 md:p-6 rounded-2xl space-y-3 md:space-y-4">
              <div className="flex items-center gap-3">
                <MapPin size={18} className="text-[#F5B332] flex-shrink-0" />
                <h4 className="font-bold uppercase tracking-widest text-xs md:text-sm">Live Route Info</h4>
              </div>
              <div className="grid grid-cols-2 gap-2 md:gap-4">
                <div className="bg-white/10 p-3 md:p-4 rounded-xl border border-white/20">
                  <div className="text-[10px] md:text-xs uppercase tracking-widest text-[#94A3B8] mb-1 md:mb-2">Distance</div>
                  <div className="text-base md:text-2xl font-black text-[#F5B332]">{routeInfo.distanceText}</div>
                </div>
                <div className="bg-white/10 p-3 md:p-4 rounded-xl border border-white/20">
                  <div className="text-[10px] md:text-xs uppercase tracking-widest text-[#94A3B8] mb-1 md:mb-2">Duration</div>
                  <div className="text-base md:text-2xl font-black text-[#F5B332]">{routeInfo.durationText}</div>
                </div>
              </div>
              <p className="text-xs md:text-sm text-[#94A3B8]">Route: <span className="font-bold text-white">{routeInfo.routeName}</span></p>
            </div>
          )}

          {/* Pricing Breakdown */}
          <div className="bg-[#F8FAFC] p-4 md:p-6 rounded-2xl border border-[#E2E8F0]">
            <div className="flex items-center gap-3 mb-3 md:mb-4">
              <TrendingUp size={18} className="text-[#F5B332] flex-shrink-0" />
              <h4 className="font-bold uppercase tracking-widest text-xs md:text-sm">Pricing Note</h4>
            </div>
            <p className="text-xs md:text-sm text-[#64748B] leading-relaxed">
              🔔 <span className="font-bold">Ye basic rate hai!</span> Agar aapka kaam zyada complicated ho ya ziada time lage to final bill thora ziada ho sakta hai. Final payment booking completion ke baad confirm hogi.
            </p>
          </div>

          {/* Status Steps */}
          <div className="space-y-2 md:space-y-3">
            <p className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-[#64748B]">Live Status Tracking</p>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-1 md:gap-2">
              {steps.map((s, idx) => (
                <motion.div key={idx} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: step > idx ? 1 : 0.8, opacity: step > idx ? 1 : 0.5 }} transition={{ delay: idx * 0.1 }}
                  className={`p-2 md:p-3 rounded-xl text-center border transition-all ${ step > idx ? 'bg-[#10B981] border-[#10B981] text-white' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0A0A0A]'}`}>
                  <div className="text-base md:text-lg mb-0.5 md:mb-1">{s.icon}</div>
                  <div className="text-[8px] md:text-[9px] font-bold uppercase leading-tight">{s.label.split(' ')[0]}</div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* CTA */}
          <button onClick={onClose}
            className="w-full py-3 md:py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl hover:bg-[#E0A020] transition-all shadow-md cursor-pointer text-sm md:text-base">
            Close & Go Back
          </button>
        </div>
      </motion.div>
    </div>
  );
};
