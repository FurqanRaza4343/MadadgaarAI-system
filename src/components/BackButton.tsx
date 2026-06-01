import React from 'react';
import { ArrowLeft } from 'lucide-react';

interface BackButtonProps {
  onClick: () => void;
  label?: string;
  dark?: boolean;
}

export const BackButton: React.FC<BackButtonProps> = ({
  onClick,
  label = 'Back',
  dark = false,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer ${
      dark
        ? 'bg-zinc-800/80 text-white border border-zinc-700 hover:bg-zinc-700'
        : 'bg-white text-[#0A0A0A] border border-[#E2E8F0] hover:border-[#F5B332] hover:shadow-md'
    }`}
  >
    <ArrowLeft size={18} />
    {label}
  </button>
);
