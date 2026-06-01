/** Local gradients + icons — no external URLs (always load) */

export const HERO_GRADIENT = 'linear-gradient(135deg, #0A0A0A 0%, #1e3a5f 50%, #F5B332 120%)';

export const SERVICE_GRADIENTS: Record<string, string> = {
  Plumber: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
  'AC Technician': 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  Electrician: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
  Beautician: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
  Tutor: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
  Cleaner: 'linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)',
};

export const SERVICE_EMOJI: Record<string, string> = {
  Plumber: '🔧',
  'AC Technician': '❄️',
  Electrician: '⚡',
  Beautician: '💇',
  Tutor: '📚',
  Cleaner: '🧹',
};

export const HOW_IT_WORKS = [
  {
    step: '1',
    title: 'Search service',
    text: 'Plumber, AC, electrician — apni zubaan mein likhein ya category choose karein.',
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
    emoji: '🔍',
  },
  {
    step: '2',
    title: 'Compare pros',
    text: 'Verified professionals, rating, distance aur live map par dekhein.',
    gradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
    emoji: '📍',
  },
  {
    step: '3',
    title: 'Book & track',
    text: 'Confirm booking, payment choose karein, live tracking se follow karein.',
    gradient: 'linear-gradient(135deg, #F5B332 0%, #E0A020 100%)',
    emoji: '✅',
  },
];

export const TESTIMONIALS = [
  {
    name: 'Ayesha K.',
    city: 'Islamabad',
    text: 'G-13 mein tutor 30 minute mein mil gaya. Bohat asaan process tha.',
    initials: 'AK',
    color: '#8b5cf6',
  },
  {
    name: 'Hassan R.',
    city: 'Karachi',
    text: 'Plumber ki rating aur location clear thi — bilkul Uber jaisa experience.',
    initials: 'HR',
    color: '#f59e0b',
  },
];

/** Legacy — optional remote (fallback in components uses gradient) */
export const HERO_IMAGE = '';
export const SERVICE_IMAGES: Record<string, string> = {};
export const DEFAULT_AVATAR = '';
