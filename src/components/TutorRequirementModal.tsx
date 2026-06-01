import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GraduationCap, BookOpen } from 'lucide-react';
import { BackButton } from './BackButton';
import { TUTOR_LEVELS, type TutorLevel } from '../constants/tutor';

interface TutorRequirementModalProps {
  city: string;
  area?: string;
  onConfirm: (level: TutorLevel, subject: string) => void;
  onClose: () => void;
}

export const TutorRequirementModal: React.FC<TutorRequirementModalProps> = ({
  city,
  area,
  onConfirm,
  onClose,
}) => {
  const [level, setLevel] = useState<TutorLevel | null>(null);
  const [subject, setSubject] = useState('');

  const selected = TUTOR_LEVELS.find((l) => l.id === level);

  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-[#0A0A0A]/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        <div className="h-2 bg-gradient-to-r from-[#F5B332] to-[#E0A020]" />
        <div className="p-6 md:p-8 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center text-purple-700">
                <GraduationCap size={26} />
              </div>
              <div>
                <h2 className="text-xl font-black text-[#0A0A0A]">Tutor kis level ke liye?</h2>
                <p className="text-sm text-[#64748B] font-medium mt-0.5">
                  {city}{area ? `, ${area}` : ''} — fees distance ke sath
                </p>
              </div>
            </div>
            <BackButton onClick={onClose} label="Back" />
          </div>

          <div className="space-y-3">
            {TUTOR_LEVELS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLevel(opt.id)}
                className={`w-full text-left p-4 rounded-2xl border-2 transition-all ${
                  level === opt.id
                    ? 'border-[#F5B332] bg-amber-50 shadow-md'
                    : 'border-[#E2E8F0] hover:border-[#F5B332]/50'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <span className="text-2xl mr-2">{opt.icon}</span>
                    <span className="font-black text-[#0A0A0A]">{opt.title}</span>
                    <p className="text-xs text-[#64748B] mt-1 font-medium">{opt.subtitle}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-lg font-black text-emerald-600">Rs. {opt.baseFee.toLocaleString()}</p>
                    <p className="text-[10px] font-bold text-[#64748B] uppercase">+ travel</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div>
            <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
              <BookOpen size={14} /> Subject (optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Math, Physics, English, Accounting"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full border border-[#E2E8F0] rounded-xl p-3 text-sm font-medium focus:border-[#F5B332] outline-none"
            />
          </div>

          {selected && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-sm">
              <p className="font-bold text-[#0A0A0A]">Estimated monthly (base):</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                Rs. {selected.baseFee.toLocaleString()}
                <span className="text-sm font-bold text-[#64748B]"> + distance</span>
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={!level}
            onClick={() => level && onConfirm(level, subject)}
            className="w-full py-4 bg-[#F5B332] hover:bg-[#E0A020] disabled:opacity-40 text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
          >
            Find Tutors Near Me
          </button>
        </div>
      </motion.div>
    </div>
  );
};
