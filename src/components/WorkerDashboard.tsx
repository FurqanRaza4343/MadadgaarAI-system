import React, { useEffect, useState } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { motion } from 'motion/react';
import {
  User, Phone, MapPin, Star, Briefcase, FileText, Save, LogOut,
  CheckCircle2, Edit3, Wrench, Banknote, Clock,
} from 'lucide-react';
import { BackButton } from './BackButton';
import { RequireAuth } from './RequireAuth';
import { WorkerProfile } from '../types';
import { getWorkerProfile, saveWorkerProfile } from '../utils/workerProfileStorage';
import { SERVICE_GRADIENTS, SERVICE_EMOJI } from '../constants/marketing';

interface WorkerDashboardProps {
  onBack: () => void;
  onCompleteSignup: () => void;
}

const CATEGORIES = ['Plumber', 'AC Technician', 'Electrician', 'Beautician', 'Tutor', 'Cleaner'];
const CITIES = ['Islamabad', 'Karachi', 'Lahore'];

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({ onBack, onCompleteSignup }) => {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [profile, setProfile] = useState<WorkerProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Plumber',
    city: 'Islamabad',
    address: '',
    phone: '',
    experienceYears: '2',
    bio: '',
    skills: '',
    priceRange: 'Rs. 1,000–3,000',
    status: 'Available' as 'Available' | 'Busy',
  });

  useEffect(() => {
    if (!user?.id) return;
    const existing = getWorkerProfile(user.id);
    if (existing) {
      setProfile(existing);
      setForm({
        name: existing.name,
        category: existing.category,
        city: existing.city,
        address: existing.area || existing.location.split(',')[0] || '',
        phone: existing.phone || '',
        experienceYears: String(existing.experienceYears ?? 2),
        bio: existing.bio || '',
        skills: existing.skills || '',
        priceRange: existing.priceRange || 'Rs. 1,000–3,000',
        status: existing.status,
      });
    }
  }, [user?.id]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !profile) return;
    const updated: WorkerProfile = {
      ...profile,
      name: form.name,
      category: form.category,
      city: form.city,
      area: form.address,
      location: `${form.address}, ${form.city}`,
      address: `${form.address}, ${form.city}`,
      phone: form.phone,
      whatsapp: form.phone,
      experienceYears: parseInt(form.experienceYears, 10) || 0,
      bio: form.bio,
      skills: form.skills,
      priceRange: form.priceRange,
      status: form.status,
      clerkUserId: user.id,
      email: user.primaryEmailAddress?.emailAddress,
    };
    const savedProfile = saveWorkerProfile(updated);
    setProfile(savedProfile);
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleSignOut = async () => {
    await signOut();
    onBack();
  };

  return (
    <RequireAuth
      title="Professional dashboard"
      message="Worker dashboard ke liye pehle sign up karein — phir apni profile complete karein."
    >
      {!profile ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F8FAFC]">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#E2E8F0] shadow-xl p-8 text-center space-y-5">
            <Wrench className="mx-auto text-[#F5B332]" size={40} />
            <h2 className="text-2xl font-black">Profile abhi complete nahi</h2>
            <p className="text-sm text-[#64748B] font-medium">
              Professional banne ke liye signup form fill karna zaroori hai.
            </p>
            <button
              type="button"
              onClick={onCompleteSignup}
              className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
            >
              Complete signup
            </button>
            <BackButton onClick={onBack} label="Home" />
          </div>
        </div>
      ) : (
        <div className="flex-1 w-full bg-[#F8FAFC] flex flex-col h-full overflow-y-auto">
          <div
            className="text-white p-6 md:p-8 pb-20 relative overflow-hidden"
            style={{ background: SERVICE_GRADIENTS[profile.category] || SERVICE_GRADIENTS.Plumber }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/90 via-[#0A0A0A]/50 to-transparent" />
            <div className="relative max-w-5xl mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <BackButton onClick={onBack} label="Home" dark />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing((v) => !v)}
                    className="px-4 py-2 bg-white/15 border border-white/30 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2"
                  >
                    <Edit3 size={14} /> {editing ? 'Cancel edit' : 'Edit profile'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-4 py-2 bg-red-500/90 hover:bg-red-600 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              </div>
              <div className="flex items-end gap-4">
                <div className="text-5xl">{SERVICE_EMOJI[profile.category] || '🔧'}</div>
                <div>
                  <p className="text-[#F5B332] text-xs font-bold uppercase tracking-widest">Pro Dashboard</p>
                  <h1 className="text-3xl font-black">{profile.name}</h1>
                  <p className="font-bold text-white/80">{profile.category} · {profile.city}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto w-full px-4 md:px-6 -mt-12 relative z-10 space-y-6 pb-12">
            {saved && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center gap-2">
                <CheckCircle2 size={18} /> Profile save ho gayi!
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Rating', value: profile.rating.toFixed(1), icon: Star },
                { label: 'Jobs done', value: String(profile.completedJobs), icon: Briefcase },
                { label: 'Experience', value: `${profile.experienceYears ?? 0} yrs`, icon: Clock },
                { label: 'Status', value: profile.status, icon: CheckCircle2 },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl p-4 border border-[#E2E8F0] shadow-sm">
                  <s.icon size={16} className="text-[#F5B332] mb-2" />
                  <div className="text-[10px] font-bold uppercase text-[#64748B]">{s.label}</div>
                  <div className="text-lg font-black text-[#0A0A0A]">{s.value}</div>
                </div>
              ))}
            </div>

            {editing ? (
              <motion.form
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleSave}
                className="bg-white rounded-3xl p-6 md:p-8 border border-[#E2E8F0] shadow-xl space-y-4"
              >
                <h2 className="font-black text-lg flex items-center gap-2">
                  <Edit3 size={18} className="text-[#F5B332]" /> Edit your details
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Full name</label>
                    <input
                      required
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Phone</label>
                    <input
                      required
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Service</label>
                    <select
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">City</label>
                    <select
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    >
                      {CITIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold uppercase text-[#64748B]">Area / Address</label>
                    <input
                      required
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Experience (years)</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.experienceYears}
                      onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Price range</label>
                    <input
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.priceRange}
                      onChange={(e) => setForm({ ...form, priceRange: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#64748B]">Availability</label>
                    <select
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value as 'Available' | 'Busy' })
                      }
                    >
                      <option value="Available">Available</option>
                      <option value="Busy">Busy</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold uppercase text-[#64748B]">Skills (comma separated)</label>
                    <input
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3"
                      placeholder="e.g. pipe fitting, leak repair"
                      value={form.skills}
                      onChange={(e) => setForm({ ...form, skills: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold uppercase text-[#64748B]">About you / experience</label>
                    <textarea
                      rows={4}
                      className="w-full mt-1 border border-[#E2E8F0] rounded-xl p-3 resize-none"
                      placeholder="Apna experience, specialization, aur kaam ka style likhein..."
                      value={form.bio}
                      onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl flex items-center justify-center gap-2"
                >
                  <Save size={18} /> Save changes
                </button>
              </motion.form>
            ) : (
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#E2E8F0] shadow-xl space-y-4">
                  <h2 className="font-black text-lg">Profile details</h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC]">
                      <User size={18} className="text-[#F5B332]" />
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#64748B]">Email</div>
                        <div className="font-bold">{profile.email || user?.primaryEmailAddress?.emailAddress}</div>
                      </div>
                    </div>
                    <div className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC]">
                      <Phone size={18} className="text-emerald-600" />
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#64748B]">Phone / WhatsApp</div>
                        <div className="font-bold">{profile.phone}</div>
                      </div>
                    </div>
                    <div className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC]">
                      <MapPin size={18} className="text-[#F5B332]" />
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#64748B]">Location</div>
                        <div className="font-bold">{profile.location}</div>
                      </div>
                    </div>
                    <div className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC]">
                      <Banknote size={18} className="text-amber-600" />
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#64748B]">Price range</div>
                        <div className="font-bold">{profile.priceRange}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#E2E8F0] shadow-xl space-y-4">
                  <h2 className="font-black text-lg flex items-center gap-2">
                    <FileText size={18} className="text-[#F5B332]" /> Experience & bio
                  </h2>
                  {profile.skills && (
                    <div>
                      <div className="text-[10px] font-bold uppercase text-[#64748B] mb-2">Skills</div>
                      <div className="flex flex-wrap gap-2">
                        {profile.skills.split(',').map((s) => (
                          <span
                            key={s.trim()}
                            className="px-3 py-1 rounded-full bg-[#F5B332]/15 text-[#0A0A0A] text-xs font-bold"
                          >
                            {s.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    {profile.bio || 'Bio add karne ke liye Edit profile par click karein.'}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    Last updated:{' '}
                    {profile.updatedAt
                      ? new Date(profile.updatedAt).toLocaleString()
                      : '—'}
                  </p>
                </div>
              </div>
            )}

            <div className="bg-[#0A0A0A] text-white rounded-2xl p-5 text-sm font-medium">
              Customers aap ko is profile se match karte hain. Location aur availability update rakhein taake
              zyada bookings milen.
            </div>
          </div>
        </div>
      )}
    </RequireAuth>
  );
};
