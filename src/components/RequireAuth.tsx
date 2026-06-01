import React from 'react';
import { useUser, SignInButton } from '@clerk/clerk-react';
import { Lock, Loader2 } from 'lucide-react';

interface RequireAuthProps {
  title?: string;
  message?: string;
  children: React.ReactNode;
}

const hasClerk = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

export const RequireAuth: React.FC<RequireAuthProps> = ({
  title = 'Sign in required',
  message = 'Booking dashboard aur saved bookings ke liye pehle account banayein ya sign in karein.',
  children,
}) => {
  const { isLoaded, isSignedIn } = useUser();

  if (!hasClerk) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F8FAFC] text-center max-w-md mx-auto">
        <Lock className="text-[#F5B332] mb-4" size={40} />
        <h2 className="text-xl font-black text-[#0A0A0A]">Authentication setup</h2>
        <p className="text-sm text-[#64748B] mt-2 font-medium">
          `.env` mein <code className="text-xs bg-white px-1 rounded">VITE_CLERK_PUBLISHABLE_KEY</code> set
          karein, phir server restart karein.
        </p>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="animate-spin text-[#F5B332]" size={36} />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#F8FAFC]">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#E2E8F0] shadow-xl p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#F5B332]/15 flex items-center justify-center">
            <Lock className="text-[#F5B332]" size={28} />
          </div>
          <h2 className="text-2xl font-black text-[#0A0A0A]">{title}</h2>
          <p className="text-sm text-[#64748B] font-medium leading-relaxed">{message}</p>
          <SignInButton mode="modal">
            <button
              type="button"
              className="w-full py-4 bg-[#F5B332] hover:bg-[#E0A020] text-[#0A0A0A] font-black uppercase tracking-widest rounded-xl"
            >
              Sign up / Sign in
            </button>
          </SignInButton>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
