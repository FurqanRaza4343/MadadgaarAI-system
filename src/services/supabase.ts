import { createClient } from '@supabase/supabase-js';
import { Provider } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

import { SLUG_TO_CATEGORY } from '../constants/categories';

export async function fetchProviders(): Promise<Provider[]> {
  const { data, error } = await supabase
    .from('providers')
    .select('id, name, category_slug, category_raw, city, address, rating, review_count, website, phone, lat, lng, status, completed_jobs, price_range')
    .limit(500);

  if (error) {
    console.error('Error fetching providers from Supabase:', error);
    return [];
  }
  return (data || []).map((row: Record<string, unknown>) => {
    const slug = String(row.category_slug ?? 'general');
    const address = row.address ? String(row.address) : undefined;
    const location = address?.split(',')[0]?.trim() || String(row.city ?? '');
    return {
      id: String(row.id ?? ''),
      name: String(row.name ?? ''),
      category: SLUG_TO_CATEGORY[slug] || String(row.category_raw ?? 'General Service'),
      categorySlug: slug,
      location,
      area: location,
      address,
      city: String(row.city ?? ''),
      distance: 'N/A',
      rating: Number(row.rating ?? 4),
      reviewCount: Number(row.review_count ?? 0),
      completedJobs: Number(row.completed_jobs ?? 0),
      status: row.status === 'busy' ? 'Busy' : 'Available',
      lat: row.lat != null ? Number(row.lat) : undefined,
      lng: row.lng != null ? Number(row.lng) : undefined,
      phone: row.phone ? String(row.phone) : undefined,
      whatsapp: row.phone ? String(row.phone) : undefined,
      website: row.website ? String(row.website) : undefined,
      priceRange: row.price_range ? String(row.price_range) : undefined,
    };
  });
}

export async function createBooking(booking: {
  booking_id: string;
  provider_id: string;
  provider_name: string;
  service: string;
  location: string;
  time: string;
  urgency: string;
  status: string;
  price?: number;
  price_breakdown?: string;
}) {
  const { data, error } = await supabase
    .from('bookings')
    .insert([booking])
    .select();
    
  if (error) {
    console.error('Error creating booking on Supabase:', error);
    return null;
  }
  return data;
}

export async function registerWorker(provider: Provider) {
  const slug = provider.categorySlug || 'general';
  const { data, error } = await supabase
    .from('providers')
    .insert([{
      name: provider.name,
      category_slug: slug,
      category_raw: provider.category,
      city: provider.city,
      address: provider.address || provider.location,
      phone: provider.phone,
      lat: provider.lat,
      lng: provider.lng,
      status: 'available',
      rating: provider.rating,
      review_count: 0,
      completed_jobs: provider.completedJobs,
      price_range: provider.priceRange,
    }])
    .select();
    
  if (error) {
    console.error('Error registering worker on Supabase:', error);
    return null;
  }
  return data;
}

export async function uploadWorkerImage(file: File, workerId: string): Promise<string | null> {
  const fileExt = file.name.split('.').pop();
  const filePath = `${workerId}-${Math.random()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('worker-profiles')
    .upload(filePath, file);

  if (uploadError) {
    console.error('Error uploading image to Supabase Storage:', uploadError);
    return null;
  }

  const { data } = supabase.storage
    .from('worker-profiles')
    .getPublicUrl(filePath);

  return data.publicUrl;
}
