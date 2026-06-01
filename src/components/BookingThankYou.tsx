import React from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Mail, Phone } from 'lucide-react';
import { Provider } from '../types';

interface BookingThankYouProps {
  provider: Provider;
  bookingId: string;
  onContinue: () => void;
}

export const BookingThankYou: React.FC<BookingThankYouProps> = ({
  provider,
  bookingId,
  onContinue,
}) => (
  <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 bg-[#0A0A0A]/85 backdrop-blur-md"
    />
    <motion.div
      initial={{ scale: 0.92, opacity: 0, y: 24 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden"
    >
      <div className="h-2 bg-gradient-to-r from-emerald-500 to-[#F5B332]" />
      <div className="p-8 space-y-6 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
          <CheckCircle2 className="text-emerald-600" size={44} strokeWidth={2.5} />
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl font-black text-[#0A0A0A]">Thank you for booking!</h2>
          <p className="text-base font-bold text-emerald-700">
            Shukriya — aap ki booking confirm ho gayi hai!
          </p>
          <p className="text-sm text-[#64748B] font-medium leading-relaxed">
            Your professional <strong className="text-[#0A0A0A]">{provider.name}</strong> will
            contact you very soon.
            <br />
            <span className="text-[#0A0A0A]">
              Aap ka tutor/worker jald raabta karega — usually 15–30 minutes.
            </span>
          </p>
        </div>

        <div className="text-left p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-sm">
          <p className="font-mono font-bold text-[#0A0A0A]">#{bookingId}</p>
          <p className="flex items-center gap-2 text-[#64748B]">
            <Mail size={16} className="text-[#F5B332]" />
            <span>
              If your worker is ready, we will send you a confirmation email.
              <br />
              <span className="text-xs">Worker ready hone par email bheji jayegi.</span>
            </span>
          </p>
          <p className="flex items-center gap-2 text-[#64748B]">
            <Phone size={16} className="text-emerald-600" />
            <span>
              Thanks for contacting Madadgaar AI — we are here to help!
              <br />
              <span className="text-xs">Madadgaar AI se rabta karne ka shukriya!</span>
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="w-full py-4 bg-[#F5B332] hover:bg-[#E0A020] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
        >
          Payment & Booking Dashboard →
        </button>
      </div>
    </motion.div>
  </div>
);
