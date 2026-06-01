import React, { useState } from 'react';
import { useUser, SignInButton } from '@clerk/clerk-react';
import { geocodeAddress } from '../services/geocoding';
import { WorkerProfile } from '../types';
import { registerWorker, uploadWorkerImage } from '../services/supabase';
import { saveWorkerProfile } from '../utils/workerProfileStorage';
import { BackButton } from './BackButton';
import { SERVICE_GRADIENTS, SERVICE_EMOJI } from '../constants/marketing';
import { Lock } from 'lucide-react';

interface WorkerSignupProps {
  onSignup: (profile: WorkerProfile) => void;
  onClose: () => void;
}

const SLUG_MAP: Record<string, string> = {
  Plumber: 'plumber',
  'AC Technician': 'ac-technician',
  Electrician: 'electrician',
  Beautician: 'beautician',
  Tutor: 'tutor',
  Cleaner: 'cleaner',
};

const hasClerk = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

export const WorkerSignup: React.FC<WorkerSignupProps> = ({ onSignup, onClose }) => {
  const { isLoaded, isSignedIn, user } = useUser();
  const [formData, setFormData] = useState({
    name: '',
    category: 'Plumber',
    city: 'Islamabad',
    address: '',
    phone: '',
    experienceYears: '2',
    bio: '',
    skills: '',
    priceRange: 'Rs. 1,000–3,000',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!hasClerk) {
    return (
      <div className="fixed inset-0 bg-[#0A0A0A]/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md text-center space-y-4">
          <p className="text-sm font-medium text-[#64748B]">
            Worker signup ke liye Clerk key `.env` mein set karein.
          </p>
          <BackButton onClick={onClose} label="Close" />
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 bg-[#0A0A0A]/70 z-[200] flex items-center justify-center">
        <div className="text-white font-bold">Loading…</div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="fixed inset-0 bg-[#0A0A0A]/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl w-full max-w-md p-8 text-center space-y-5 shadow-2xl">
          <Lock className="mx-auto text-[#F5B332]" size={36} />
          <h2 className="text-xl font-black">Pehle sign up karein</h2>
          <p className="text-sm text-[#64748B] font-medium">
            Professional account banane ke liye email / Google se sign in zaroori hai.
          </p>
          <SignInButton mode="modal">
            <button
              type="button"
              className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
            >
              Sign up / Sign in
            </button>
          </SignInButton>
          <BackButton onClick={onClose} label="Cancel" />
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    setLoading(true);
    setError('');

    try {
      const coords = await geocodeAddress(formData.address, formData.city);
      if (!coords) {
        setError('Address sahi se likhein (area + city) taake map par location mile.');
        setLoading(false);
        return;
      }

      const profile: WorkerProfile = {
        id: `worker_${user.id}`,
        clerkUserId: user.id,
        email: user.primaryEmailAddress?.emailAddress,
        name: formData.name,
        category: formData.category,
        categorySlug: SLUG_MAP[formData.category] || 'general',
        location: `${formData.address}, ${formData.city}`,
        area: formData.address,
        address: `${formData.address}, ${formData.city}`,
        city: formData.city,
        distance: '0.0 km',
        distanceKm: 0,
        rating: 5.0,
        lat: coords.lat,
        lng: coords.lng,
        priceRange: formData.priceRange,
        status: 'Available',
        phone: formData.phone,
        whatsapp: formData.phone,
        completedJobs: 0,
        experienceYears: parseInt(formData.experienceYears, 10) || 0,
        bio: formData.bio,
        skills: formData.skills,
        imageUrl: undefined,
      };

      if (imageFile) {
        const url = await uploadWorkerImage(imageFile, profile.id);
        if (url) profile.imageUrl = url;
      }

      await registerWorker(profile);
      const saved = saveWorkerProfile(profile);
      onSignup(saved);
      onClose();
    } catch {
      setError('Registration complete nahi hui. Internet check karein aur dubara try karein.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0A0A0A]/70 backdrop-blur-sm z-[200] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl border border-[#E2E8F0] my-4 max-h-[90vh] overflow-y-auto">
        <div
          className="relative h-32 overflow-hidden flex items-center justify-center text-5xl"
          style={{ background: SERVICE_GRADIENTS[formData.category] || SERVICE_GRADIENTS.Plumber }}
        >
          <span>{SERVICE_EMOJI[formData.category] || '🔧'}</span>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/80 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <div>
              <h2 className="text-lg font-black text-white">Join as Professional</h2>
              <p className="text-xs text-white/70">{user?.primaryEmailAddress?.emailAddress}</p>
            </div>
            <BackButton onClick={onClose} label="Back" dark />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-100 text-red-800 text-sm rounded-xl font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              Full Name
            </label>
            <input
              required
              type="text"
              className="w-full border border-[#E2E8F0] rounded-xl p-3 text-[#0A0A0A] outline-none focus:border-[#F5B332] focus:ring-2 focus:ring-[#F5B332]/20"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Service
              </label>
              <select
                className="w-full border border-[#E2E8F0] rounded-xl p-3 text-[#0A0A0A] outline-none focus:border-[#F5B332]"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="Plumber">Plumber</option>
                <option value="AC Technician">AC Technician</option>
                <option value="Electrician">Electrician</option>
                <option value="Beautician">Beautician</option>
                <option value="Tutor">Home Tutor</option>
                <option value="Cleaner">Cleaner</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
                City
              </label>
              <select
                className="w-full border border-[#E2E8F0] rounded-xl p-3 text-[#0A0A0A] outline-none focus:border-[#F5B332]"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              >
                <option>Islamabad</option>
                <option>Karachi</option>
                <option>Lahore</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              Area / Address
            </label>
            <input
              required
              type="text"
              placeholder="e.g. G-13/4, DHA Phase 5"
              className="w-full border border-[#E2E8F0] rounded-xl p-3 text-[#0A0A0A] outline-none focus:border-[#F5B332]"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              Phone
            </label>
            <input
              required
              type="tel"
              placeholder="03XX-XXXXXXX"
              className="w-full border border-[#E2E8F0] rounded-xl p-3 text-[#0A0A0A] outline-none focus:border-[#F5B332]"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Experience (years)
              </label>
              <input
                required
                type="number"
                min={0}
                max={50}
                className="w-full border border-[#E2E8F0] rounded-xl p-3"
                value={formData.experienceYears}
                onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
                Price range
              </label>
              <input
                required
                className="w-full border border-[#E2E8F0] rounded-xl p-3"
                value={formData.priceRange}
                onChange={(e) => setFormData({ ...formData, priceRange: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              Skills
            </label>
            <input
              type="text"
              placeholder="e.g. leak repair, pipe fitting"
              className="w-full border border-[#E2E8F0] rounded-xl p-3"
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              About / Experience
            </label>
            <textarea
              required
              rows={3}
              placeholder="Apna kaam aur experience likhein..."
              className="w-full border border-[#E2E8F0] rounded-xl p-3 resize-none"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1">
              Profile photo (optional)
            </label>
            <input
              type="file"
              accept="image/*"
              className="w-full text-sm border border-[#E2E8F0] rounded-xl p-2"
              onChange={(e) => e.target.files && setImageFile(e.target.files[0])}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-[#F5B332] hover:bg-[#E0A020] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Complete Registration & Open Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};
