import { useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { WorkerProfile } from '../types';
import { getWorkerProfile } from '../utils/workerProfileStorage';

interface ClerkProfileLoaderProps {
  onProfile: (profile: WorkerProfile | null) => void;
}

/** Syncs worker profile from localStorage when Clerk user changes */
export function ClerkProfileLoader({ onProfile }: ClerkProfileLoaderProps) {
  const { user } = useUser();

  useEffect(() => {
    if (user?.id) onProfile(getWorkerProfile(user.id));
    else onProfile(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync profile when Clerk user id changes
  }, [user?.id]);

  return null;
}
