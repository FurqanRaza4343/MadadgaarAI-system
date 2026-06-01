import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MapPin, ChevronRight } from 'lucide-react';
import { BackButton } from './BackButton';

interface CityAreaSelectorProps {
  onConfirm: (city: string, area: string) => void;
  onClose: () => void;
}

export const CityAreaSelector: React.FC<CityAreaSelectorProps> = ({ onConfirm, onClose }) => {
  const [step, setStep] = useState<'city' | 'area'>('city');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedArea, setSelectedArea] = useState('');

  const cities = [
    { name: 'Islamabad', icon: '🏛️' },
    { name: 'Karachi', icon: '🌊' },
    { name: 'Lahore', icon: '🎭' }
  ];

  const areasByCity: Record<string, string[]> = {
    Islamabad: ['G-13', 'G-11', 'G-6', 'F-7', 'I-8', 'D-12', 'E-11', 'Bahria Town'],
    Karachi: ['Clifton', 'Gulshan-e-Iqbal', 'DHA Phase 6', 'PECHS', 'North Nazimabad', 'Defence', 'Bahadurabad', 'Malir'],
    Lahore: ['Johar Town', 'DHA Phase 5', 'Gulberg III', 'Model Town', 'Cavalry Ground', 'Bahria Town', 'Cantt', 'Mall Road']
  };

  const handleCitySelect = (city: string) => {
    setSelectedCity(city);
    setStep('area');
  };

  const handleAreaSelect = (area: string) => {
    setSelectedArea(area);
    onConfirm(selectedCity, area);
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose} className="absolute inset-0 bg-[#0A0A0A]/80 backdrop-blur-sm" />
      
      <motion.div initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 overflow-hidden">
        
        <div className="absolute top-0 left-0 right-0 h-2 bg-[#F5B332]" />
        <div className="absolute top-4 right-4">
          <BackButton onClick={onClose} label="Close" />
        </div>

        {step === 'city' ? (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-6">
              <MapPin className="text-[#F5B332]" size={28} />
              <div>
                <h2 className="text-2xl font-extrabold text-[#0A0A0A]">Apni City Select Karein</h2>
                <p className="text-sm text-[#64748B] mt-1">Pehle apni city choose karein</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {cities.map(city => (
                <button key={city.name} onClick={() => handleCitySelect(city.name)}
                  className="p-4 rounded-2xl bg-[#F8FAFC] hover:bg-[#F5B332] hover:text-white border border-[#E2E8F0] hover:border-[#F5B332] font-bold text-[#0A0A0A] transition-all flex items-center justify-between group cursor-pointer">
                  <span className="flex items-center gap-3">
                    <span className="text-2xl">{city.icon}</span>
                    {city.name}
                  </span>
                  <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center gap-3 mb-6">
              <BackButton onClick={() => setStep('city')} label="Back" />
              <div className="flex-1">
                <h2 className="text-2xl font-extrabold text-[#0A0A0A]">{selectedCity} ke Areas</h2>
                <p className="text-sm text-[#64748B] mt-1">Apna area/neighbourhood select karein</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto">
              {(areasByCity[selectedCity] || []).map(area => (
                <button key={area} onClick={() => handleAreaSelect(area)}
                  className="p-3 rounded-xl bg-[#F8FAFC] hover:bg-[#F5B332] hover:text-white border border-[#E2E8F0] hover:border-[#F5B332] font-bold text-sm text-[#0A0A0A] transition-all cursor-pointer">
                  {area}
                </button>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
