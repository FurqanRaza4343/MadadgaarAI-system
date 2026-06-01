import { Provider } from '../types';
import type { TutorLevel } from '../constants/tutor';
import { distanceKm, formatDistanceKm } from './distance';

/** ~1° lat ≈ 111km → 0.008° ≈ 0.9km */
function offsetCoord(
  base: { lat: number; lng: number },
  kmNorth: number,
  kmEast: number
): { lat: number; lng: number } {
  const lat = base.lat + kmNorth / 111;
  const lng = base.lng + kmEast / (111 * Math.cos((base.lat * Math.PI) / 180));
  return { lat, lng };
}

const DEMO_BY_CATEGORY: Record<
  string,
  Array<{
    name: string;
    kmNorth: number;
    kmEast: number;
    rating: number;
    jobs: number;
    phone: string;
    tutorLevels?: TutorLevel[];
    education?: string;
    teachesUpTo?: string;
    subjects?: string;
  }>
> = {
  Tutor: [
    {
      name: 'Sir Usman (Matric Specialist)',
      kmNorth: 0.35,
      kmEast: 0.12,
      rating: 4.9,
      jobs: 120,
      phone: '0300-1112233',
      tutorLevels: ['matric'],
      education: 'MSc Mathematics — Quaid-i-Azam University',
      teachesUpTo: 'Class 10 / Matric',
      subjects: 'Math, Physics, Chemistry',
    },
    {
      name: 'Dr. Amina Khan',
      kmNorth: -0.25,
      kmEast: 0.55,
      rating: 4.8,
      jobs: 95,
      phone: '0321-4455667',
      tutorLevels: ['matric', 'inter'],
      education: 'PhD Chemistry — NUST',
      teachesUpTo: 'FSc Pre-Medical',
      subjects: 'Chemistry, Biology, English',
    },
    {
      name: 'Prof. Hamza Malik',
      kmNorth: 0.65,
      kmEast: -0.2,
      rating: 5.0,
      jobs: 210,
      phone: '0333-9988776',
      tutorLevels: ['matric', 'inter', 'university'],
      education: 'MBA + BSc — LUMS',
      teachesUpTo: 'University / O-A Levels',
      subjects: 'Accounting, Economics, Business',
    },
  ],
  Plumber: [
    { name: 'QuickFix Plumbing', kmNorth: 0.4, kmEast: 0.15, rating: 4.8, jobs: 88, phone: '0301-2233445' },
    { name: 'G-13 Pipe Masters', kmNorth: -0.3, kmEast: 0.45, rating: 4.7, jobs: 64, phone: '0322-5566778' },
    { name: '24/7 Nalkay Wala', kmNorth: 0.55, kmEast: -0.25, rating: 4.9, jobs: 142, phone: '0345-1122334' },
  ],
  'AC Technician': [
    { name: 'CoolPoint AC (Nearby)', kmNorth: 0.5, kmEast: 0.1, rating: 4.9, jobs: 76, phone: '0300-8877665' },
    { name: 'FreezeFast G-13', kmNorth: -0.2, kmEast: 0.6, rating: 4.7, jobs: 55, phone: '0311-3344556' },
    { name: 'Inverter Experts', kmNorth: 0.7, kmEast: 0.05, rating: 4.8, jobs: 91, phone: '0333-2211009' },
  ],
  Electrician: [
    { name: 'SparkLine Electric', kmNorth: 0.45, kmEast: 0.2, rating: 4.8, jobs: 103, phone: '0302-9988776' },
    { name: 'Bijli Sahib', kmNorth: -0.35, kmEast: 0.5, rating: 4.6, jobs: 67, phone: '0321-1122998' },
    { name: 'Wiring Pro', kmNorth: 0.6, kmEast: -0.15, rating: 4.9, jobs: 118, phone: '0344-5566001' },
  ],
  Beautician: [
    { name: 'Glam Studio Near You', kmNorth: 0.4, kmEast: 0.18, rating: 5.0, jobs: 156, phone: '0305-6677889' },
    { name: 'Home Salon by Sara', kmNorth: -0.28, kmEast: 0.42, rating: 4.8, jobs: 89, phone: '0323-4455667' },
  ],
  Cleaner: [
    { name: 'Safai Express', kmNorth: 0.38, kmEast: 0.22, rating: 4.7, jobs: 72, phone: '0307-2233445' },
    { name: 'Deep Clean G-13', kmNorth: 0.55, kmEast: -0.18, rating: 4.8, jobs: 48, phone: '0312-8899001' },
  ],
};

function buildDemoProvider(
  template: (typeof DEMO_BY_CATEGORY.Tutor)[0],
  category: string,
  city: string,
  area: string,
  coords: { lat: number; lng: number },
  index: number
): Provider {
  const pos = offsetCoord(coords, template.kmNorth, template.kmEast);
  const km = distanceKm(coords.lat, coords.lng, pos.lat, pos.lng);
  const slug =
    category === 'Tutor'
      ? 'tutor'
      : category.toLowerCase().replace(/\s+/g, '-');

  return {
    id: `demo_nearby_${category.replace(/\s/g, '_')}_${index}_${Date.now()}`,
    name: template.name,
    category,
    categorySlug: slug,
    location: area || city,
    area: area || city,
    address: `${area || city}, ${city}`,
    city,
    distance: formatDistanceKm(km),
    distanceKm: km,
    rating: template.rating,
    reviewCount: Math.floor(template.jobs * 0.6),
    completedJobs: template.jobs,
    status: 'Available',
    lat: pos.lat,
    lng: pos.lng,
    priceRange:
      category === 'Tutor'
        ? 'Rs. 4,000–10,000 / month'
        : 'Rs. 1,000–3,000',
    phone: template.phone,
    whatsapp: template.phone,
    imageUrl: undefined,
    tutorLevels: template.tutorLevels,
    tutorEducation: template.education,
    teachesUpTo: template.teachesUpTo,
    tutorSubjects: template.subjects,
    isDemoNearby: true,
  };
}

/** Prepend 2–3 workers within ~1km for demo / video (map + list feel alive) */
export function injectNearbyDemoWorkers(
  providers: Provider[],
  userCoords: { lat: number; lng: number } | null | undefined,
  category: string,
  city: string,
  area?: string
): Provider[] {
  if (!userCoords) return providers;

  const templates = DEMO_BY_CATEGORY[category] || DEMO_BY_CATEGORY.Tutor;
  const demos = templates.slice(0, 3).map((t, i) =>
    buildDemoProvider(t, category, city, area || city, userCoords, i)
  );

  const existingIds = new Set(providers.map((p) => p.name.toLowerCase()));
  const uniqueDemos = demos.filter((d) => !existingIds.has(d.name.toLowerCase()));

  const merged = [...uniqueDemos, ...providers];
  return merged.sort((a, b) => {
    const da = a.distanceKm ?? 99;
    const db = b.distanceKm ?? 99;
    if (a.status !== b.status) return a.status === 'Available' ? -1 : 1;
    return da - db;
  });
}

export function filterTutorsByLevel(
  providers: Provider[],
  level: TutorLevel | null
): Provider[] {
  if (!level) return providers;
  return providers.filter((p) => {
    if (p.category !== 'Tutor') return true;
    if (!p.tutorLevels?.length) return true;
    return p.tutorLevels.includes(level);
  });
}
