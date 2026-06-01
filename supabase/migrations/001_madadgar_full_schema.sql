-- Madadgar AI — full schema (run once in Supabase SQL Editor or via CLI)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Providers (scraped + registered workers)
CREATE TABLE IF NOT EXISTS public.providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_place_id TEXT UNIQUE,
  name TEXT NOT NULL,
  category_slug TEXT NOT NULL DEFAULT 'general',
  category_raw TEXT,
  category_display TEXT GENERATED ALWAYS AS (
    CASE category_slug
      WHEN 'plumber' THEN 'Plumber'
      WHEN 'ac-technician' THEN 'AC Technician'
      WHEN 'electrician' THEN 'Electrician'
      WHEN 'beautician' THEN 'Beautician'
      WHEN 'cleaner' THEN 'Cleaner'
      WHEN 'tutor' THEN 'Tutor'
      WHEN 'mechanic' THEN 'Mechanic'
      ELSE COALESCE(category_raw, 'General Service')
    END
  ) STORED,
  city TEXT NOT NULL,
  address TEXT,
  rating NUMERIC(3,2),
  review_count INT DEFAULT 0,
  website TEXT,
  phone TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'available',
  completed_jobs INT DEFAULT 0,
  price_range TEXT DEFAULT 'Rs. 1,000–3,000',
  source_file TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_providers_city ON public.providers (city);
CREATE INDEX IF NOT EXISTS idx_providers_category ON public.providers (category_slug);
CREATE INDEX IF NOT EXISTS idx_providers_status ON public.providers (status);

-- Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id TEXT UNIQUE NOT NULL,
  provider_id TEXT,
  provider_name TEXT NOT NULL,
  service TEXT,
  city TEXT,
  location TEXT,
  scheduled_time TEXT DEFAULT 'ASAP',
  urgency TEXT DEFAULT 'Standard',
  status TEXT DEFAULT 'confirmed',
  price NUMERIC(12,2),
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookings_booking_id ON public.bookings (booking_id);

-- Follow-up workflow steps
CREATE TABLE IF NOT EXISTS public.follow_up_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings (id) ON DELETE CASCADE,
  step TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  scheduled_at TIMESTAMPTZ,
  payload JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Search analytics
CREATE TABLE IF NOT EXISTS public.search_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text TEXT,
  city TEXT,
  category_slug TEXT,
  user_lat DOUBLE PRECISION,
  user_lng DOUBLE PRECISION,
  results_count INT DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Haversine distance (km)
CREATE OR REPLACE FUNCTION public.haversine_km(
  lat1 DOUBLE PRECISION, lng1 DOUBLE PRECISION,
  lat2 DOUBLE PRECISION, lng2 DOUBLE PRECISION
) RETURNS DOUBLE PRECISION
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN lat1 IS NULL OR lng1 IS NULL OR lat2 IS NULL OR lng2 IS NULL THEN NULL
    ELSE (
      6371 * 2 * ASIN(SQRT(
        POWER(SIN(RADIANS(lat2 - lat1) / 2), 2) +
        COS(RADIANS(lat1)) * COS(RADIANS(lat2)) *
        POWER(SIN(RADIANS(lng2 - lng1) / 2), 2)
      ))
    )
  END;
$$;

-- Weighted search + rank (used by FastAPI)
CREATE OR REPLACE FUNCTION public.search_providers(
  p_city TEXT DEFAULT NULL,
  p_category_slug TEXT DEFAULT NULL,
  p_lat DOUBLE PRECISION DEFAULT NULL,
  p_lng DOUBLE PRECISION DEFAULT NULL,
  p_limit INT DEFAULT 20,
  p_min_rating DOUBLE PRECISION DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  category_slug TEXT,
  category_display TEXT,
  city TEXT,
  address TEXT,
  rating NUMERIC,
  review_count INT,
  website TEXT,
  phone TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  status TEXT,
  completed_jobs INT,
  price_range TEXT,
  distance_km DOUBLE PRECISION,
  rank_score DOUBLE PRECISION
)
LANGUAGE sql STABLE AS $$
  WITH base AS (
    SELECT
      p.*,
      public.haversine_km(p_lat, p_lng, p.lat, p.lng) AS dist_km
    FROM public.providers p
    WHERE (p_city IS NULL OR p.city ILIKE p_city)
      AND (p_category_slug IS NULL OR p_category_slug = 'general' OR p.category_slug = p_category_slug)
      AND COALESCE(p.rating, 0) >= p_min_rating
  ),
  scored AS (
    SELECT
      b.*,
      CASE
        WHEN b.dist_km IS NOT NULL THEN
          (GREATEST(0, 1 - LEAST(b.dist_km, 25) / 25) * 0.4) +
          (COALESCE(b.rating, 4) / 5.0 * 0.3) +
          (CASE WHEN b.status = 'available' THEN 0.2 ELSE 0.05 END) +
          (LEAST(COALESCE(b.completed_jobs, 0), 150) / 150.0 * 0.1)
        ELSE
          (COALESCE(b.rating, 4) / 5.0 * 0.5) +
          (CASE WHEN b.status = 'available' THEN 0.3 ELSE 0.1 END) +
          (LEAST(COALESCE(b.completed_jobs, 0), 150) / 150.0 * 0.2)
      END AS score
    FROM base b
  )
  SELECT
    s.id,
    s.name,
    s.category_slug,
    s.category_display,
    s.city,
    s.address,
    s.rating,
    s.review_count,
    s.website,
    s.phone,
    s.lat,
    s.lng,
    s.status,
    s.completed_jobs,
    s.price_range,
    s.dist_km AS distance_km,
    s.score AS rank_score
  FROM scored s
  ORDER BY s.score DESC, s.rating DESC NULLS LAST
  LIMIT GREATEST(1, LEAST(p_limit, 50));
$$;

-- RLS (anon read + insert for demo; tighten in production)
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS providers_select_anon ON public.providers;
CREATE POLICY providers_select_anon ON public.providers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS providers_insert_anon ON public.providers;
CREATE POLICY providers_insert_anon ON public.providers FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS bookings_select_anon ON public.bookings;
CREATE POLICY bookings_select_anon ON public.bookings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS bookings_insert_anon ON public.bookings;
CREATE POLICY bookings_insert_anon ON public.bookings FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS follow_up_select ON public.follow_up_workflows;
CREATE POLICY follow_up_select ON public.follow_up_workflows FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS follow_up_insert ON public.follow_up_workflows;
CREATE POLICY follow_up_insert ON public.follow_up_workflows FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS search_logs_insert ON public.search_logs;
CREATE POLICY search_logs_insert ON public.search_logs FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS search_logs_select ON public.search_logs;
CREATE POLICY search_logs_select ON public.search_logs FOR SELECT TO anon, authenticated USING (true);

-- Storage bucket for worker profile images
INSERT INTO storage.buckets (id, name, public)
VALUES ('worker-profiles', 'worker-profiles', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS worker_profiles_public_read ON storage.objects;
CREATE POLICY worker_profiles_public_read ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'worker-profiles');

DROP POLICY IF EXISTS worker_profiles_upload ON storage.objects;
CREATE POLICY worker_profiles_upload ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'worker-profiles');

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_providers TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.haversine_km TO anon, authenticated;
