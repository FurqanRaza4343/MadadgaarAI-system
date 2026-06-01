import { WorkerProfile } from '../types';

const STORAGE_KEY = 'madadgaar_worker_profiles';

function readAll(): Record<string, WorkerProfile> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, WorkerProfile>) : {};
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, WorkerProfile>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export function getWorkerProfile(clerkUserId: string): WorkerProfile | null {
  return readAll()[clerkUserId] ?? null;
}

export function saveWorkerProfile(profile: WorkerProfile): WorkerProfile {
  const map = readAll();
  const updated: WorkerProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  map[profile.clerkUserId] = updated;
  writeAll(map);
  return updated;
}

export function deleteWorkerProfile(clerkUserId: string) {
  const map = readAll();
  delete map[clerkUserId];
  writeAll(map);
}
