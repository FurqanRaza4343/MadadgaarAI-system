import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useUser } from '@clerk/clerk-react';
import { 
  User, Phone, LogOut, MapPin, CheckCircle2, 
  AlertTriangle, Clock, CreditCard
} from 'lucide-react';
import { Provider } from '../types';

interface DashboardProps {
  worker: Provider;
  bookingId: string;
  estimatedArrival: string | null;
  totalPrice: number;
  onCancel: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  worker, 
  bookingId, 
  estimatedArrival, 
  totalPrice,
  onCancel 
}) => {
  const { isLoaded, isSignedIn, user } = useUser();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  if (!isLoaded || !isSignedIn) {
    return null; // Will be handled by App.tsx <SignedIn> / <SignedOut> wrapper
  }

  const handleCancelConfirm = () => {
    // Process cancellation logic here (API call etc)
    onCancel();
  };

  return (
    <div className="flex-1 w-full bg-[#F8FAFC] flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-[#0A0A0A] text-white p-8 pb-16">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black">My Dashboard</h1>
            <p className="text-[#94A3B8] font-medium mt-1">Manage your service bookings</p>
          </div>
          <div className="flex items-center gap-4 bg-zinc-800/80 px-4 py-2 rounded-full border border-zinc-700">
            <img 
              src={user.imageUrl} 
              alt="Profile" 
              className="w-8 h-8 rounded-full border-2 border-[#F5B332]"
            />
            <div className="text-sm font-bold">
              <div>{user.fullName}</div>
              <div className="text-[10px] text-[#94A3B8]">{user.primaryEmailAddress?.emailAddress}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto w-full px-6 -mt-8 relative z-10 space-y-6 pb-12">
        
        {/* Active Booking Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-8 shadow-xl border border-[#E2E8F0]"
        >
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-6 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 size={20} className="text-emerald-600" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Active Booking</div>
                <div className="font-mono text-sm text-[#0A0A0A] font-bold mt-0.5">#{bookingId}</div>
              </div>
            </div>
            <div className="px-4 py-1.5 bg-emerald-50 text-emerald-600 rounded-full text-xs font-black uppercase tracking-wider border border-emerald-100 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              In Progress
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Worker Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-[#F5B332]/10 text-[#F5B332] flex items-center justify-center">
                  <User size={28} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-[#0A0A0A]">{worker.name}</h3>
                  <p className="text-sm font-semibold text-[#64748B]">{worker.category}</p>
                </div>
              </div>
              
              <div className="bg-[#F8FAFC] rounded-2xl p-4 space-y-3 border border-[#E2E8F0]">
                <div className="flex items-center gap-3 text-sm">
                  <MapPin size={16} className="text-[#64748B]" />
                  <span className="font-semibold text-[#0A0A0A]">{worker.distance} away</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Clock size={16} className="text-[#64748B]" />
                  <span className="font-semibold text-[#0A0A0A]">ETA: <span className="text-[#F5B332]">{estimatedArrival || 'Calculating...'}</span></span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CreditCard size={16} className="text-[#64748B]" />
                  <span className="font-semibold text-[#0A0A0A]">Total: <span className="text-emerald-600">Rs. {totalPrice}</span></span>
                </div>
              </div>

              <a 
                href={`tel:${worker.phone}`}
                className="w-full py-3.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 rounded-xl font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 border border-emerald-200"
              >
                <Phone size={18} />
                Call Professional
              </a>
            </div>

            {/* Actions */}
            <div className="flex flex-col justify-end">
              <div className="bg-red-50 rounded-2xl p-5 border border-red-100">
                <h4 className="font-bold text-red-800 flex items-center gap-2 mb-2">
                  <AlertTriangle size={18} />
                  Cancellation Policy
                </h4>
                <p className="text-xs text-red-600/80 font-medium leading-relaxed mb-4">
                  Canceling a confirmed booking wastes the professional's time and fuel. A mandatory cancellation tax of <strong className="text-red-700">Rs. 50</strong> will be applied to your account.
                </p>
                
                {!showCancelConfirm ? (
                  <button 
                    onClick={() => setShowCancelConfirm(true)}
                    className="w-full py-3 bg-white text-red-600 hover:bg-red-600 hover:text-white rounded-xl font-bold uppercase tracking-widest text-xs transition-all border border-red-200"
                  >
                    Cancel Booking
                  </button>
                ) : (
                  <div className="space-y-3">
                    <button 
                      onClick={handleCancelConfirm}
                      className="w-full py-3 bg-red-600 text-white hover:bg-red-700 rounded-xl font-black uppercase tracking-widest text-xs transition-all shadow-md"
                    >
                      Confirm Cancel (Pay Rs. 50)
                    </button>
                    <button 
                      onClick={() => setShowCancelConfirm(false)}
                      className="w-full py-2 text-red-800 hover:bg-red-100 rounded-xl font-bold text-xs transition-all"
                    >
                      Keep Booking
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
};
