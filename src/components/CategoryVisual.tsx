import React from 'react';
import { SERVICE_EMOJI, SERVICE_GRADIENTS } from '../constants/marketing';

interface CategoryVisualProps {
  category: string;
  className?: string;
  heightClass?: string;
}

export const CategoryVisual: React.FC<CategoryVisualProps> = ({
  category,
  className = '',
  heightClass = 'h-28',
}) => {
  const gradient = SERVICE_GRADIENTS[category] || SERVICE_GRADIENTS.Tutor;
  const emoji = SERVICE_EMOJI[category] || '⭐';

  return (
    <div
      className={`${heightClass} w-full flex items-center justify-center relative overflow-hidden ${className}`}
      style={{ background: gradient }}
    >
      <span className="text-5xl drop-shadow-lg" aria-hidden>
        {emoji}
      </span>
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      <span className="absolute bottom-2 left-3 text-white font-black text-sm drop-shadow-md">
        {category}
      </span>
    </div>
  );
};
