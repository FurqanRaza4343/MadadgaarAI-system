import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wrench, Snowflake, Zap, Brush, GraduationCap, Trash2,
  MapPin, Star, Phone, MessageCircle, ArrowRight, CheckCircle2,
  Lock, Check, ShieldCheck, AlertCircle, Loader2, Activity, Cpu,
  RefreshCw, Mic, ShoppingBag, Plus, Search, Calendar, ChevronRight, User
} from 'lucide-react';
import { PROVIDERS, CATEGORY_MAP, MOCK_COORDINATES } from './constants';
import { Provider, AgentLog, ParsedIntent } from './types';
import { geocodeAddress, reverseGeocode, fetchRouteInfo, RouteInfo } from './services/geocoding';
import { parseIntent } from './services/ai';
import { matchProvidersFromDb } from './services/madadgarApi';
import { fetchProviders } from './services/supabase';
import { LiveMap } from './components/LiveMap';
import { useLiveDistances } from './hooks/useLiveDistances';
import { distanceKm, formatDistanceKm, parseDistanceKm } from './utils/distance';
import { WorkerSignup } from './components/WorkerSignup';
import { WorkerDashboard } from './components/WorkerDashboard';
import { getWorkerProfile } from './utils/workerProfileStorage';
import type { WorkerProfile } from './types';
import { ClerkProfileLoader } from './components/ClerkProfileLoader';
import { CityAreaSelector } from './components/CityAreaSelector';
import { BookingConfirmation } from './components/BookingConfirmation';
import { BookingDashboard, PaymentMethod } from './components/BookingDashboard';
import { LiveTrackingScreen } from './components/LiveTrackingScreen';
import { BackButton } from './components/BackButton';
import { GpsStatusBanner } from './components/GpsStatusBanner';
import { WorkerCard } from './components/WorkerCard';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { HERO_GRADIENT, HOW_IT_WORKS, TESTIMONIALS } from './constants/marketing';
import { CategoryVisual } from './components/CategoryVisual';
import { BookingThankYou } from './components/BookingThankYou';
import { prepareNearbyOnlyProviders, applyNearbyRouteEstimate } from './utils/nearbyProviders';
import { useLiveLocation } from './hooks/useLiveLocation';
import { decodePolyline } from './utils/polyline';
import type { ScreenId, TutorLevel } from './types';
import { SignedIn, SignedOut, SignInButton } from '@clerk/clerk-react';
import { TutorRequirementModal } from './components/TutorRequirementModal';
import { filterTutorsByLevel } from './utils/nearbyDemoWorkers';
import { tutorFeeForLevel, tutorLevelLabel } from './constants/tutor';
// ─── TYPES ──────────────────────────────────────────────────────────────────
interface AppState {
  step: 'idle' | 'parsing' | 'discovering' | 'ranking' | 'booking' | 'tracking';
  intent?: ParsedIntent;
  providers: Provider[];
  bestMatch: Provider | null;
  logs: AgentLog[];
  city: string;
  area?: string;
  bookingId: string;
  userCoords: {lat: number, lng: number} | null;
}

// ─── HELPER FUNCTIONS ───────────────────────────────────────────────────────
const genBookingId = (): string => `BID_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const getDistanceNum = (p: Provider): number => p.distanceKm ?? parseDistanceKm(p.distance);
const scoreProvider = (p: Provider): number =>
  Math.min(100, p.rating * 15 + p.completedJobs * 0.5 + (100 - getDistanceNum(p) * 2));

// ─── MAIN APP ───────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState<ScreenId>(1);
  const [screenHistory, setScreenHistory] = useState<ScreenId[]>([1]);
  const [routePolyline, setRoutePolyline] = useState<Array<[number, number]> | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [showBookingModal, setShowBookingModal] = useState(false);

  const [gpsSessionActive, setGpsSessionActive] = useState(false);
  /** City/area picker — distances is locked point se, real GPS se nahi */
  const [manualLocationLock, setManualLocationLock] = useState(true);
  const gpsEnabled = gpsSessionActive || screen === 8;
  const {
    coords: liveCoords,
    status: gpsStatus,
    error: gpsError,
    watching: gpsWatching,
    loading: gpsLoading,
    requestOnce,
    start: startGpsWatch,
  } = useLiveLocation(gpsEnabled);

  const goTo = (next: ScreenId) => {
    setScreen(next);
    setScreenHistory((h) => [...h, next]);
  };

  const goBack = () => {
    setScreenHistory((h) => {
      if (h.length <= 1) return h;
      const next = h.slice(0, -1);
      const prev = next[next.length - 1];
      setScreen(prev);
      return next;
    });
  };

  const goHome = () => {
    setScreen(1);
    setScreenHistory([1]);
    setState((prev) => ({
      ...prev,
      step: 'idle',
      providers: [],
      bestMatch: null,
      logs: [],
      bookingId: '',
    }));
    setRouteInfo(null);
    setRoutePolyline(null);
    setEstimatedArrival(null);
    setShowBookingModal(false);
    setSelectedProviderId(null);
    setTutorLevel(null);
    setTutorSubject('');
  };

  const [state, setState] = useState<AppState>({
    step: 'idle',
    providers: [],
    bestMatch: null,
    logs: [],
    city: 'Islamabad',
    area: 'G-13',
    bookingId: '',
    userCoords: { lat: 33.6515, lng: 72.9734 }
  });
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [estimatedArrival, setEstimatedArrival] = useState<string | null>(null);
  const [showCityAreaSelector, setShowCityAreaSelector] = useState(false);
  const [showWorkerSignup, setShowWorkerSignup] = useState(false);
  const [showBookingConfirmation, setShowBookingConfirmation] = useState(false);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [showTechLogs, setShowTechLogs] = useState(false);
  const [tutorLevel, setTutorLevel] = useState<TutorLevel | null>(null);
  const [tutorSubject, setTutorSubject] = useState('');
  const [showTutorModal, setShowTutorModal] = useState(false);
  const [pendingTutorSearch, setPendingTutorSearch] = useState<{ query: string; city: string } | null>(null);
  const [showBookingThankYou, setShowBookingThankYou] = useState(false);
  const [pendingLocationLock, setPendingLocationLock] = useState<{city: string, area?: string, coords: {lat: number, lng: number}} | null>(null);
  const [localProviders, setLocalProviders] = useState<Provider[]>(PROVIDERS);
  const [matchExplanation, setMatchExplanation] = useState<string>('');

  useEffect(() => {
    fetchProviders().then((rows) => {
      if (rows.length > 0) setLocalProviders(rows);
    }).catch(() => {});
  }, []);

  const defaultMapCenter = { lat: 33.6844, lng: 73.0479 }; // Islamabad
  const distanceAnchor =
    !manualLocationLock && liveCoords
      ? liveCoords
      : (state.userCoords ?? liveCoords ?? defaultMapCenter);
  const mapCenter =
    screen === 8 && liveCoords ? liveCoords : distanceAnchor;

  const liveProviders = useLiveDistances(state.providers, distanceAnchor);
  const liveBestMatchList = useLiveDistances(
    state.bestMatch ? [state.bestMatch] : [],
    distanceAnchor
  );
  const liveBestMatch = state.bestMatch
    ? (liveBestMatchList[0] ?? state.bestMatch)
    : null;

  const getDetailProvider = (): Provider | null => {
    if (selectedProviderId) {
      const fromLive = liveProviders.find((p) => p.id === selectedProviderId);
      if (fromLive) return fromLive;
      if (state.bestMatch?.id === selectedProviderId) {
        return liveBestMatch ?? state.bestMatch;
      }
      const fromCache = localProviders.find((p) => p.id === selectedProviderId);
      if (fromCache) return fromCache;
    }
    return liveBestMatch ?? state.bestMatch;
  };

  useEffect(() => {
    if (liveCoords && !manualLocationLock) {
      setState((prev) => ({
        ...prev,
        userCoords: { lat: liveCoords.lat, lng: liveCoords.lng },
      }));
    }
  }, [liveCoords?.updatedAt, manualLocationLock]);

  const logRef = useRef<AgentLog[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);

  const handleCityAreaConfirm = async (city: string, area: string) => {
    setShowCityAreaSelector(false);
    setGeoLoading(true);
    addLog({ agent: 'GEO_AGENT', action: `Geocoding selected location: ${area}, ${city}`, status: 'processing' });
    
    const key = `${city}:${area}`;
    let coords = MOCK_COORDINATES[key];
    
    if (!coords) {
      coords = await geocodeAddress(area, city);
    }
    
    if (coords) {
      setManualLocationLock(true);
      setGpsSessionActive(false);
      setPendingLocationLock({ city, area, coords });
      addLog({ agent: 'GEO_AGENT', action: `Location locked: ${area}, ${city}. Awaiting service requirement.`, status: 'success' });
    } else {
      let fallbackCoords = defaultMapCenter;
      if (city === 'Karachi') fallbackCoords = { lat: 24.8607, lng: 67.0011 };
      else if (city === 'Lahore') fallbackCoords = { lat: 31.5204, lng: 74.3587 };
      
      setManualLocationLock(true);
      setGpsSessionActive(false);
      setPendingLocationLock({ city, area, coords: fallbackCoords });
      addLog({ agent: 'GEO_AGENT', action: `Location set to ${city} center (fallback). Awaiting service requirement.`, status: 'warning' });
    }
    setGeoLoading(false);
  };

  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const hasClerk = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

  const handleWorkerSignup = (profile: WorkerProfile) => {
    setWorkerProfile(profile);
    setLocalProviders((prev) => [profile, ...prev]);
    addLog({
      agent: 'PROVIDER_AGENT',
      action: `New provider registered: ${profile.name} (${profile.category}) in ${profile.location}`,
      status: 'success',
    });
    goTo(6);
  };

  const openWorkerFlow = () => {
    if (workerProfile) {
      goTo(6);
    } else {
      setShowWorkerSignup(true);
    }
  };

  const addLog = (log: Omit<AgentLog, 'timestamp'>) => {
    const entry: AgentLog = { ...log, timestamp: new Date().toISOString() };
    logRef.current = [...logRef.current, entry];
    setState(prev => ({ ...prev, logs: logRef.current }));
  };

  const calculateETA = (durationSeconds: number): string => {
    const date = new Date();
    date.setSeconds(date.getSeconds() + durationSeconds);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const calculateAgentPrice = (provider: Provider, urgency: string, level?: TutorLevel | null) => {
    const distNum = getDistanceNum(provider);
    const distanceCost = Math.round(distNum * 80);
    const urgencyFee = urgency === 'Critical' || urgency === 'Urgent' ? 200 : 0;
    const activeLevel = level ?? tutorLevel;
    if (provider.category === 'Tutor' && activeLevel) {
      const base = tutorFeeForLevel(activeLevel);
      const total = base + distanceCost + urgencyFee;
      return {
        total,
        base,
        distanceCost,
        urgencyFee,
        tutorLevel: activeLevel,
        breakdown: `${tutorLevelLabel(activeLevel)}: ${base} | Travel: ${distanceCost}`,
        rationale: `Monthly tutor package (${tutorLevelLabel(activeLevel)}) + travel.`,
      };
    }
    const base = 800;
    const total = base + distanceCost + urgencyFee;
    return { total, base, distanceCost, urgencyFee, breakdown: `Base: ${base} | Transit: ${distanceCost}`, rationale: 'Standard rate applied.' };
  };

  const handleRouteRequest = async (provider: Provider) => {
    setRouteInfo(null);
    setRouteError(null);
    const coords = distanceAnchor;
    if (!coords || !provider.lat || !provider.lng) {
      setRouteError('Location set karein taake route dikhe.');
      return;
    }

    setRouteLoading(true);
    const km = provider.distanceKm ?? 0.8;
    if (km <= 1.5 || provider.isDemoNearby) {
      const est = applyNearbyRouteEstimate(provider, coords);
      setRouteInfo({
        distanceText: est.distanceText,
        durationText: est.durationText,
        distanceMeters: Math.round(km * 1000),
        durationSeconds: est.durationSeconds,
        routeName: 'Nearby route',
      });
      setEstimatedArrival(calculateETA(est.durationSeconds));
      setRoutePolyline(est.polyline);
      setRouteLoading(false);
      return;
    }

    try {
      const info = await fetchRouteInfo(coords, { lat: provider.lat, lng: provider.lng });
      if (!info) throw new Error('No route');
      setRouteInfo(info);
      setEstimatedArrival(calculateETA(info.durationSeconds));
      setRoutePolyline(info.polyline ? decodePolyline(info.polyline) : null);
    } catch {
      const est = applyNearbyRouteEstimate(provider, coords);
      setRouteInfo({
        distanceText: est.distanceText,
        durationText: est.durationText,
        distanceMeters: Math.round((provider.distanceKm ?? 1) * 1000),
        durationSeconds: est.durationSeconds,
        routeName: 'Nearby estimate',
      });
      setEstimatedArrival(calculateETA(est.durationSeconds));
      setRoutePolyline(est.polyline);
    } finally {
      setRouteLoading(false);
    }
  };

  const requestLocation = async () => {
    setGeoLoading(true);
    setManualLocationLock(false);
    setGpsSessionActive(true);
    const pos = await requestOnce();
    if (pos) {
      setState((prev) => ({
        ...prev,
        userCoords: { lat: pos.lat, lng: pos.lng },
      }));
      startGpsWatch();
      addLog({ agent: 'GEO_AGENT', action: 'Live GPS locked via watchPosition', status: 'success' });

      const res = await reverseGeocode(pos.lat, pos.lng);
      if (res) {
        setPendingLocationLock({
          city: res.city,
          area: res.address,
          coords: { lat: pos.lat, lng: pos.lng },
        });
        addLog({
          agent: 'GEO_AGENT',
          action: `Location: ${res.address}, ${res.city}`,
          status: 'success',
        });
      } else {
        setPendingLocationLock({
          city: state.city,
          area: state.area,
          coords: { lat: pos.lat, lng: pos.lng },
        });
      }
    } else {
      addLog({ agent: 'GEO_AGENT', action: gpsError || 'GPS failed — manual location use karein', status: 'error' });
    }
    setGeoLoading(false);
  };

  const retryGps = () => {
    setManualLocationLock(false);
    setGpsSessionActive(true);
    requestOnce().then((pos) => {
      if (pos) {
        setState((prev) => ({ ...prev, userCoords: { lat: pos.lat, lng: pos.lng } }));
        startGpsWatch();
      }
    });
  };

  const isTutorQuery = (query: string, service?: string) =>
    service === 'Tutor' || /tutor|tuition|ustaz|padha|teacher/i.test(query);

  const handleSearch = async (val: string, city: string, forcedTutorLevel?: TutorLevel) => {
    const activeTutorLevel = forcedTutorLevel ?? tutorLevel;
    logRef.current = [];
    setRouteInfo(null);
    setRouteError(null);
    setState(prev => ({ ...prev, step: 'parsing', providers: [], bestMatch: null, logs: [], city, bookingId: genBookingId() }));
    setRoutePolyline(null);
    goTo(2);
    try {
      addLog({ agent: 'PARSER_AGENT', action: `Parsing query: "${val}"`, status: 'processing' });
      const intent = await parseIntent(val, city);
      addLog({ agent: 'PARSER_AGENT', action: `Parsed service: "${intent.service}" in area: "${intent.location || city}"`, status: 'success' });
      setState(prev => ({ ...prev, intent }));

      addLog({ agent: 'DISCOVERY_AGENT', action: 'Initiating discovery engine...', status: 'processing' });
      await sleep(2200); // Allow loader animation to show step progress logs
      
      let searchCoords = state.userCoords;
      let parsedArea = state.area;

      if (intent.location && intent.location !== city) {
        addLog({ agent: 'GEO_AGENT', action: `Resolving coords for query area: "${intent.location}"`, status: 'processing' });
        const key = `${city}:${intent.location}`;
        const coords = MOCK_COORDINATES[key] || await geocodeAddress(intent.location, city);
        if (coords) {
          searchCoords = coords;
          parsedArea = intent.location;
          addLog({ agent: 'GEO_AGENT', action: `Locked coordinates to parsed area: ${intent.location}`, status: 'success' });
        } else {
          addLog({ agent: 'GEO_AGENT', action: `Coordinates not found for "${intent.location}", using default city coords`, status: 'warning' });
        }
      }

      let matched: Provider[] = [];
      try {
        addLog({ agent: 'DISCOVERY_AGENT', action: `Supabase database se ${intent.service || 'services'} dhundh rahe hain (${parsedArea || city})...`, status: 'processing' });
        const matchResult = await matchProvidersFromDb(val, city, searchCoords);
        if (matchResult.providers.length > 0) {
          matched = matchResult.providers;
          setMatchExplanation(matchResult.explanation_ur);
          if (matchResult.best_match) {
            setState(prev => ({ ...prev, bestMatch: matchResult.best_match }));
          }
          addLog({ agent: 'DISCOVERY_AGENT', action: `Supabase se ${matched.length} verified providers milay!`, status: 'success' });
          addLog({ agent: 'RANKING_AGENT', action: matchResult.explanation_ur.replace(/\*\*/g, ''), status: 'success' });
        }
      } catch (err: any) {
        console.error('Madadgar match API failed:', err.message);
        addLog({ agent: 'DISCOVERY_AGENT', action: 'Database API unavailable, local fallback use ho raha hai', status: 'warning' });
      }

      if (matched.length === 0) {
        addLog({ agent: 'DISCOVERY_AGENT', action: 'Local cached providers use ho rahe hain', status: 'warning' });
        matched = localProviders.filter(p => p.city === city && (intent.service === 'General Service' || p.category === intent.service));
        if (matched.length === 0) matched = localProviders.filter(p => p.city === city);
      }

      if (searchCoords) {
        if (intent.service === 'Tutor' && activeTutorLevel) {
          matched = filterTutorsByLevel(matched, activeTutorLevel);
          addLog({
            agent: 'DISCOVERY_AGENT',
            action: `Tutor: ${tutorLevelLabel(activeTutorLevel)}${tutorSubject ? ` — ${tutorSubject}` : ''}`,
            status: 'success',
          });
        }
        matched = prepareNearbyOnlyProviders(
          matched,
          searchCoords,
          intent.service || 'General Service',
          city,
          parsedArea,
          6
        );
      }

      matched.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'Available' ? -1 : 1;
        const da = a.distanceKm ?? 99;
        const db = b.distanceKm ?? 99;
        if (Math.abs(da - db) > 0.3) return da - db;
        return scoreProvider(b) - scoreProvider(a);
      });

      const top = matched.slice(0, 8);
      const best = top[0] ?? null;

      setState(prev => ({
        ...prev,
        providers: top,
        bestMatch: best,
        step: 'discovering',
        userCoords: searchCoords,
        area: parsedArea
      }));
      addLog({ agent: 'DISCOVERY_AGENT', action: `${top.length} professionals — nearest ${top[0]?.distance ?? 'N/A'}`, status: 'success' });
      if (best) handleRouteRequest(best);
      goTo(3);
    } catch (error: any) {
      addLog({ agent: 'DISCOVERY_AGENT', action: `Discovery search failed`, status: 'error' });
      goHome();
    }
  };

  const beginSearch = (query: string, city: string, service?: string) => {
    if (isTutorQuery(query, service)) {
      setPendingTutorSearch({ query, city });
      setShowTutorModal(true);
      return;
    }
    handleSearch(query, city);
  };

  const confirmTutorAndSearch = (level: TutorLevel, subject: string) => {
    setTutorLevel(level);
    setTutorSubject(subject);
    setShowTutorModal(false);
    const q = pendingTutorSearch?.query ?? `Need a Tutor in ${state.area || state.city}`;
    const c = pendingTutorSearch?.city ?? state.city;
    setPendingTutorSearch(null);
    handleSearch(q, c, level);
  };

  // Screen Components
  const LandingScreen = () => (
    <div className="flex-1 w-full bg-[#F8FAFC] overflow-y-auto">
      {/* Hero */}
      <section className="relative bg-[#0A0A0A] text-white overflow-hidden" style={{ background: HERO_GRADIENT }}>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0A]/95 via-[#0A0A0A]/80 to-transparent" />
        <div className="relative max-w-6xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
          <div className="text-left space-y-6">
            <p className="text-[#F5B332] font-bold uppercase tracking-widest text-xs">Pakistan Home Services</p>
            <h1 className="text-4xl md:text-5xl font-black leading-tight">
              Trusted pros at your doorstep — <span className="text-[#F5B332]">in minutes</span>
            </h1>
            <p className="text-[#94A3B8] text-lg font-medium max-w-lg">
              Plumber, AC, electrician, beautician & more. Compare ratings, live map, aur book karein.
            </p>
            <div className="flex flex-wrap gap-3 text-sm font-bold">
              <span className="px-4 py-2 rounded-full bg-white/10 border border-white/20">1,200+ Pros</span>
              <span className="px-4 py-2 rounded-full bg-white/10 border border-white/20">3 Cities</span>
              <span className="px-4 py-2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Live GPS</span>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-3xl border border-white/10 p-6 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setShowCityAreaSelector(true)}
              className="flex items-center gap-2 bg-white/10 border border-white/20 hover:border-[#F5B332]/50 rounded-full px-4 py-2 text-xs font-bold w-full justify-center"
            >
              <MapPin size={14} className="text-[#F5B332]" />
              {state.city}{state.area ? `, ${state.area}` : ''} — Change location
            </button>
            <div className="relative">
              <input
                type="text"
                placeholder={`Service chahiye? e.g. AC technician G-13`}
                onKeyDown={(e) => e.key === 'Enter' && beginSearch(e.currentTarget.value, state.city)}
                className="w-full px-5 py-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:border-[#F5B332] text-sm font-medium"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement;
                  if (input) beginSearch(input.value, state.city);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-[#F5B332] text-[#0A0A0A] rounded-xl"
              >
                <Search size={18} />
              </button>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => requestLocation()} disabled={geoLoading}
                className="flex-1 py-2.5 bg-emerald-600 rounded-xl text-xs font-bold uppercase">
                {geoLoading ? '…' : '📍 GPS'}
              </button>
              <button type="button" onClick={() => setShowCityAreaSelector(true)}
                className="flex-1 py-2.5 bg-white/20 rounded-xl text-xs font-bold uppercase">
                🗺️ City
              </button>
            </div>
            <GpsStatusBanner
              status={gpsSessionActive ? gpsStatus : state.userCoords ? 'watching' : 'idle'}
              error={gpsError}
              accuracy={liveCoords?.accuracy}
              onRetry={requestLocation}
            />
          </div>
        </div>
      </section>

      {/* Services with photos */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <h2 className="text-2xl font-black text-[#0A0A0A] mb-2">Popular services</h2>
        <p className="text-[#64748B] mb-8 font-medium">Category choose karein — verified professionals milenge</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { name: 'Plumber', icon: <Wrench size={20} /> },
            { name: 'AC Technician', icon: <Snowflake size={20} /> },
            { name: 'Electrician', icon: <Zap size={20} /> },
            { name: 'Beautician', icon: <Brush size={20} /> },
            { name: 'Tutor', icon: <GraduationCap size={20} /> },
            { name: 'Cleaner', icon: <Trash2 size={20} /> },
          ].map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => beginSearch(`Need a ${cat.name} in ${state.area || state.city}`, state.city, cat.name)}
              className="group rounded-2xl overflow-hidden border border-[#E2E8F0] bg-white shadow-sm hover:shadow-lg hover:border-[#F5B332]/50 transition-all text-left"
            >
              <CategoryVisual category={cat.name} />
              <div className="p-3 flex items-center gap-2 text-[#F5B332]">
                {cat.icon}
                <span className="text-xs font-bold text-[#64748B]">Book now →</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white border-y border-[#E2E8F0] py-14">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="text-2xl font-black text-center mb-10">How Madadgaar works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="text-center space-y-4">
                <div
                  className="w-full h-40 rounded-2xl shadow-md flex items-center justify-center text-5xl"
                  style={{ background: item.gradient }}
                >
                  {item.emoji}
                </div>
                <span className="inline-block w-8 h-8 rounded-full bg-[#F5B332] text-[#0A0A0A] font-black text-sm leading-8">{item.step}</span>
                <h3 className="font-black text-lg">{item.title}</h3>
                <p className="text-sm text-[#64748B] font-medium">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6 py-14">
        <h2 className="text-2xl font-black mb-8">Customers kehte hain</h2>
        <div className="grid md:grid-cols-2 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="flex gap-4 p-6 bg-white rounded-2xl border border-[#E2E8F0] shadow-sm">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-white font-black flex-shrink-0"
                style={{ background: t.color }}
              >
                {t.initials}
              </div>
              <div>
                <p className="text-sm text-[#0A0A0A] font-medium leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <p className="text-xs font-bold text-[#64748B] mt-2">{t.name} · {t.city}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <button type="button" onClick={openWorkerFlow}
            className="text-[#F5B332] font-black hover:underline">
            Professional hain? Yahan register karein →
          </button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );

  const IntentScreen = () => {
    const [progressLogs, setProgressLogs] = useState<string[]>([]);
    
    useEffect(() => {
      const messages = [
        '🔍 Aapki request samajh rahe hain...',
        '📍 Location check ho rahi hai...',
        '🗺️ Nearby professionals dhundh rahe hain...',
        '⭐ Rating aur distance compare ho raha hai...',
        '✅ Best matches tayyar — list khol rahe hain...'
      ];
      
      let index = 0;
      const interval = setInterval(() => {
        if (index < messages.length) {
          setProgressLogs(prev => [...prev, messages[index]]);
          index++;
        } else {
          clearInterval(interval);
        }
      }, 300);
      
      return () => clearInterval(interval);
    }, []);

    return (
      <div className="flex-1 w-full bg-[#0A0A0A] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-6 left-6 z-20">
          <BackButton onClick={goBack} label="Cancel" dark />
        </div>
        <div className="absolute w-[300px] h-[300px] rounded-full bg-[#F5B332]/5 blur-[80px] animate-pulse pointer-events-none" />
        
        <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-6 relative z-10">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F5B332] opacity-20"></span>
              <div className="relative inline-flex rounded-full h-12 w-12 bg-[#F5B332]/10 border border-[#F5B332] items-center justify-center text-[#F5B332]">
                <Cpu size={24} className="animate-pulse" />
              </div>
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">Finding professionals near you</h2>
              <p className="text-xs text-zinc-400 mt-1 font-semibold">Smart matching in progress</p>
            </div>
          </div>
          
          <div className="bg-black/40 border border-zinc-800/80 rounded-2xl p-5 font-mono text-[11px] text-slate-300 h-[180px] overflow-y-auto space-y-1.5 scrollbar-none shadow-inner">
            {progressLogs.map((log, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className={idx === progressLogs.length - 1 ? 'text-[#F5B332] font-bold' : ''}
              >
                {log}
              </motion.div>
            ))}
            <div className="w-1.5 h-3 bg-[#F5B332] inline-block animate-pulse ml-0.5" />
          </div>
        </div>
      </div>
    );
  };

  const DiscoveryScreen = () => (
    <div className="flex-1 w-full bg-[#F8FAFC] flex flex-col h-full overflow-hidden">
      <div className="p-6 md:p-8 border-b border-[#E2E8F0] bg-white flex-shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
          <GpsStatusBanner
            status={gpsStatus}
            error={gpsError}
            accuracy={liveCoords?.accuracy}
            onRetry={retryGps}
          />
        </div>
        <h2 className="text-3xl font-extrabold text-[#0A0A0A]">Choose Professional</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs font-bold text-[#64748B]">
          <span className="px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0]">📍 {state.city}{state.area ? `, ${state.area}` : ''}</span>
          {gpsError && <span className="px-3 py-1 rounded-full bg-red-100 text-red-800">{gpsError}</span>}
        </div>
        {tutorLevel && state.intent?.service === 'Tutor' && (
          <p className="mt-3 text-sm font-bold text-purple-900 bg-purple-50 border border-purple-100 rounded-xl px-4 py-2">
            📚 Level: {tutorLevelLabel(tutorLevel)}
            {tutorSubject ? ` · Subject: ${tutorSubject}` : ''}
            {' · '}Base fee Rs. {tutorFeeForLevel(tutorLevel).toLocaleString()} + travel
          </p>
        )}
        {matchExplanation && (
          <p className="mt-3 text-sm text-[#0A0A0A] bg-amber-50 border border-amber-100 rounded-xl p-3 font-medium leading-relaxed">
            {matchExplanation.replace(/\*\*/g, '')}
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:order-2 flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl overflow-hidden h-[320px] lg:h-[420px] min-h-[280px]"
            >
              <LiveMap
                userPosition={mapCenter}
                workers={liveProviders}
                selectedWorker={liveBestMatch ?? state.bestMatch}
                routePolyline={routePolyline}
                gpsStatus={gpsStatus}
                gpsError={gpsError}
                gpsAccuracy={liveCoords?.accuracy}
                onGpsRetry={retryGps}
              />
            </motion.div>

            <button
              type="button"
              onClick={() => setShowTechLogs((v) => !v)}
              className="text-xs font-bold text-[#64748B] hover:text-[#0A0A0A] text-left"
            >
              {showTechLogs ? '▼ Hide' : '▶ Show'} matching details
            </button>
            {showTechLogs && state.logs.length > 0 && (
              <div className="bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] p-3 max-h-[140px] overflow-y-auto text-[11px] text-[#64748B] space-y-1">
                {state.logs.map((log, idx) => (
                  <p key={idx}>{log.action}</p>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 lg:order-1">
            {[...liveProviders]
              .sort((a, b) => {
                if (a.status !== b.status) return a.status === 'Available' ? -1 : 1;
                return scoreProvider(b) - scoreProvider(a);
              })
              .map((p, idx) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
              >
                <WorkerCard
                  provider={p}
                  selected={state.bestMatch?.id === p.id}
                  compact
                  routeLoading={routeLoading && state.bestMatch?.id === p.id}
                  onRoute={() => {
                    setState((prev) => ({ ...prev, bestMatch: p }));
                    handleRouteRequest(p);
                  }}
                  onSelect={() => {
                    const picked = liveProviders.find((x) => x.id === p.id) ?? p;
                    setSelectedProviderId(picked.id);
                    setState((prev) => ({ ...prev, bestMatch: picked }));
                    handleRouteRequest(picked);
                    goTo(4);
                  }}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );


  const WorkerDetailScreen = () => {
    const p = getDetailProvider();
    if (!p) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F8FAFC] gap-4">
          <p className="text-[#64748B] font-bold">Professional details load nahi ho saken.</p>
          <BackButton onClick={goBack} label="Back to list" />
        </div>
      );
    }
    return (
      <div className="flex-1 w-full bg-[#F8FAFC] flex flex-col h-full overflow-y-auto">
        <div className="p-6 md:p-8 border-b border-[#E2E8F0] bg-white">
          <h2 className="text-2xl font-extrabold text-[#0A0A0A]">Professional Profile</h2>
          <p className="text-sm text-[#64748B] mt-1 font-medium">Details, map & booking</p>
        </div>
        <div className="p-6 md:p-8 max-w-4xl mx-auto w-full space-y-6">
          <div className="h-[280px] rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-lg">
            <LiveMap
              userPosition={mapCenter}
              workers={[p]}
              selectedWorker={p}
              routePolyline={routePolyline}
              gpsStatus={gpsStatus}
              gpsError={gpsError}
              gpsAccuracy={liveCoords?.accuracy}
              onGpsRetry={retryGps}
            />
          </div>
          <WorkerCard
            provider={p}
            selected
            routeLoading={routeLoading}
            onRoute={() => handleRouteRequest(p)}
          />
          {routeInfo && (
            <div className="p-4 rounded-2xl bg-[#0A0A0A] text-white flex justify-between items-center">
              <span className="font-bold">{routeInfo.distanceText} · {routeInfo.durationText}</span>
              <span className="text-[#F5B332] font-black">ETA {estimatedArrival}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => goTo(5)}
            className="w-full py-4 rounded-xl bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest hover:bg-[#E0A020] flex items-center justify-center gap-2"
          >
            Continue to Booking <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  };

  const BookingScreen = () => {
    const [confirmed, setConfirmed] = useState(false);
    if (!state.bestMatch) return null;
    const pricing = calculateAgentPrice(state.bestMatch, state.intent?.urgency || 'Standard', tutorLevel);
    const p = state.bestMatch;

    const confirmBooking = () => {
      setConfirmed(true);
      setShowBookingThankYou(true);
    };

    return (
      <div className="flex-1 w-full bg-[#F8FAFC] p-6 md:p-8 overflow-y-auto">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-extrabold text-[#0A0A0A] mb-6">Confirm Booking</h2>
          <div className="space-y-6 bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-[#E2E8F0]">
            {!confirmed ? (
              <>
                <WorkerCard provider={p} />
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4 text-sm font-bold">
                  {tutorLevel && (
                    <div className="p-3 rounded-xl bg-purple-50 border border-purple-100 text-xs text-purple-900 mb-2">
                      Package: <strong>{tutorLevelLabel(tutorLevel)}</strong>
                      {tutorSubject && <> · Subject: {tutorSubject}</>}
                    </div>
                  )}
                  <div className="flex justify-between"><span className="text-[#64748B]">{tutorLevel ? 'Monthly base' : 'Base'}</span><span>Rs. {pricing.base}</span></div>
                  <div className="flex justify-between"><span className="text-[#64748B]">Travel (distance)</span><span>Rs. {pricing.distanceCost}</span></div>
                  <div className="flex justify-between text-lg font-black pt-2 border-t"><span>Total estimate</span><span className="text-emerald-600">Rs. {pricing.total}</span></div>
                </div>
                <p className="text-xs text-[#64748B]">Payment method booking dashboard par select hogi (Cash, Easypaisa, Bank).</p>
                {hasClerk ? (
                  <>
                    <SignedOut>
                      <div className="space-y-3 p-4 rounded-2xl bg-amber-50 border border-amber-200">
                        <p className="text-sm font-bold text-amber-900">
                          Booking confirm karne ke liye pehle sign up / sign in zaroori hai.
                        </p>
                        <SignInButton mode="modal">
                          <button
                            type="button"
                            className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
                          >
                            Sign up / Sign in to confirm
                          </button>
                        </SignInButton>
                      </div>
                    </SignedOut>
                    <SignedIn>
                      <button
                        type="button"
                        onClick={confirmBooking}
                        className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl hover:bg-[#E0A020] shadow-md"
                      >
                        Confirm Booking
                      </button>
                    </SignedIn>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={confirmBooking}
                    className="w-full py-4 bg-[#F5B332] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl hover:bg-[#E0A020] shadow-md"
                  >
                    Confirm Booking
                  </button>
                )}
              </>
            ) : (
              <div className="text-center py-12 space-y-4">
                <div className="w-20 h-20 rounded-full bg-emerald-500 mx-auto flex items-center justify-center animate-bounce"><Check size={32} className="text-white" strokeWidth={3}/></div>
                <h3 className="text-2xl font-extrabold">Booking confirmed!</h3>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ─── MAIN RENDER ───────────────────────────────────────────────────────────
  return (
    <div className="w-full h-screen bg-[#F8FAFC] flex flex-col overflow-hidden relative">
      {hasClerk && <ClerkProfileLoader onProfile={setWorkerProfile} />}
      <SiteHeader
        screen={screen}
        onHome={goHome}
        onBack={goBack}
        onFindService={() => setShowCityAreaSelector(true)}
        onJoinPro={openWorkerFlow}
        onProDashboard={workerProfile ? () => goTo(6) : undefined}
        hasWorkerProfile={Boolean(workerProfile)}
      />
      <AnimatePresence mode="wait">
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {screen === 1 && <LandingScreen />}
          {screen === 2 && <IntentScreen />}
          {screen === 3 && <DiscoveryScreen />}
          {screen === 4 && <WorkerDetailScreen />}
          {screen === 5 && <BookingScreen />}
          {screen === 6 && (
            <WorkerDashboard
              onBack={goHome}
              onCompleteSignup={() => {
                goHome();
                setShowWorkerSignup(true);
              }}
            />
          )}
          {screen === 7 && !(liveBestMatch ?? state.bestMatch) && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F8FAFC] gap-4">
              <p className="text-[#64748B] font-bold">Koi active booking nahi. Pehle service book karein.</p>
              <button
                type="button"
                onClick={goHome}
                className="px-6 py-3 bg-[#F5B332] rounded-xl font-black text-sm uppercase"
              >
                Home
              </button>
            </div>
          )}
          {screen === 8 && (liveBestMatch ?? state.bestMatch) && (state.userCoords || liveCoords) && (
            <LiveTrackingScreen
              provider={(liveBestMatch ?? state.bestMatch)!}
              userCoords={liveCoords ?? state.userCoords!}
              routeInfo={routeInfo}
              routePolyline={routePolyline}
              estimatedArrival={estimatedArrival}
              gpsAccuracy={liveCoords?.accuracy}
              gpsStatus={gpsStatus}
              gpsError={gpsError}
              onGpsRetry={retryGps}
              onBack={goBack}
              onOpenDashboard={() => goTo(7)}
            />
          )}
          {showBookingModal && state.bestMatch && (
            <BookingConfirmation
              provider={state.bestMatch}
              bookingId={state.bookingId}
              estimatedArrival={estimatedArrival}
              routeInfo={routeInfo}
              totalPrice={calculateAgentPrice(state.bestMatch, state.intent?.urgency || 'Standard', tutorLevel).total}
              onClose={() => setShowBookingModal(false)}
            />
          )}
          {screen === 7 && (liveBestMatch ?? state.bestMatch) && (
            <BookingDashboard
              worker={(liveBestMatch ?? state.bestMatch)!}
              bookingId={state.bookingId}
              estimatedArrival={estimatedArrival}
              routeInfo={routeInfo}
              routePolyline={routePolyline}
              userCoords={state.userCoords}
              liveCoords={liveCoords}
              gpsStatus={gpsStatus}
              gpsError={gpsError}
              onGpsRetry={retryGps}
              pricing={calculateAgentPrice((liveBestMatch ?? state.bestMatch)!, state.intent?.urgency || 'Standard', tutorLevel)}
              serviceName={state.intent?.service}
              city={state.city}
              area={state.area}
              paymentMethod={paymentMethod}
              onPaymentChange={setPaymentMethod}
              onBack={goHome}
              onTrackLive={() => goTo(8)}
              onCancel={() => {
                alert('Booking cancelled. Rs. 50 fee may apply.');
                goHome();
              }}
            />
          )}
        </div>
      </AnimatePresence>

      <AnimatePresence>
        {pendingLocationLock && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#0A0A0A]/90 backdrop-blur-md" />
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl p-8 overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#F5B332] to-[#E0A020]" />
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4 shadow-inner">
                  <MapPin className="text-emerald-500" size={32} />
                </div>
                <h2 className="text-2xl font-black text-[#0A0A0A]">Aapko kis service ki zaroorat hai?</h2>
                <p className="text-sm font-semibold text-[#64748B] mt-2">Location Locked: {pendingLocationLock.city}{pendingLocationLock.area ? `, ${pendingLocationLock.area}` : ''}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { name: 'Plumber', icon: <Wrench size={18} />, label: 'Plumbing Works', color: 'from-amber-500/10 to-amber-600/5' },
                  { name: 'AC Technician', icon: <Snowflake size={18} />, label: 'AC Service & Repair', color: 'from-emerald-500/10 to-emerald-600/5' },
                  { name: 'Electrician', icon: <Zap size={18} />, label: 'Electrical Wiring', color: 'from-yellow-500/10 to-yellow-600/5' },
                  { name: 'Beautician', icon: <Brush size={18} />, label: 'Makeup & Salon', color: 'from-pink-500/10 to-pink-600/5' },
                  { name: 'Tutor', icon: <GraduationCap size={18} />, label: 'Home Tuition', color: 'from-purple-500/10 to-purple-600/5' },
                  { name: 'Cleaner', icon: <Trash2 size={18} />, label: 'Home Deep Cleaning', color: 'from-teal-500/10 to-teal-600/5' }
                ].map(cat => (
                  <button key={cat.name} onClick={() => {
                    const lock = pendingLocationLock;
                    setManualLocationLock(true);
                    setGpsSessionActive(false);
                    setState(prev => ({
                      ...prev,
                      city: lock.city,
                      area: lock.area,
                      userCoords: lock.coords
                    }));
                    setPendingLocationLock(null);
                    beginSearch(`Need a ${cat.name} in ${lock.area || lock.city}`, lock.city, cat.name);
                  }} className={`p-4 rounded-2xl bg-gradient-to-br ${cat.color} border border-slate-200 hover:border-[#F5B332] hover:scale-105 transition-all flex flex-col items-center justify-center gap-2 text-[#0A0A0A] group cursor-pointer shadow-sm`}>
                    <div className="p-2 rounded-xl bg-white shadow-sm text-[#F5B332] group-hover:bg-[#F5B332] group-hover:text-white transition-all">
                      {cat.icon}
                    </div>
                    <div className="text-center">
                      <h4 className="text-xs font-black">{cat.name}</h4>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={() => setPendingLocationLock(null)} className="mt-6 w-full py-3 text-xs font-bold text-zinc-400 hover:text-zinc-600 uppercase tracking-widest transition-all cursor-pointer">Cancel</button>
            </motion.div>
          </div>
        )}
        {showCityAreaSelector && (
          <CityAreaSelector
            onConfirm={handleCityAreaConfirm}
            onClose={() => setShowCityAreaSelector(false)}
          />
        )}
        {showWorkerSignup && (
          <WorkerSignup
            onSignup={handleWorkerSignup}
            onClose={() => setShowWorkerSignup(false)}
          />
        )}
        {showBookingThankYou && state.bestMatch && (
          <BookingThankYou
            provider={state.bestMatch}
            bookingId={state.bookingId}
            onContinue={() => {
              setShowBookingThankYou(false);
              goTo(7);
            }}
          />
        )}
        {showTutorModal && (
          <TutorRequirementModal
            city={pendingTutorSearch?.city ?? state.city}
            area={state.area}
            onConfirm={confirmTutorAndSearch}
            onClose={() => {
              setShowTutorModal(false);
              setPendingTutorSearch(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
