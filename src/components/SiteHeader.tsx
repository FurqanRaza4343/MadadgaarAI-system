import React from 'react';
import { Wrench } from 'lucide-react';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react';
import { BackButton } from './BackButton';
import type { ScreenId } from '../types';

interface SiteHeaderProps {
  screen: ScreenId;
  onHome: () => void;
  onBack: () => void;
  onFindService?: () => void;
  onJoinPro?: () => void;
  onProDashboard?: () => void;
  hasWorkerProfile?: boolean;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  screen,
  onHome,
  onBack,
  onFindService,
  onJoinPro,
  onProDashboard,
  hasWorkerProfile,
}) => {
  const showBack = screen !== 1;

  return (
    <header className="flex-shrink-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] shadow-sm">
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {showBack && <BackButton onClick={onBack} label="Back" />}
          <button
            type="button"
            onClick={onHome}
            className="flex items-center gap-2 font-black text-[#0A0A0A] hover:opacity-80 transition-opacity"
          >
            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F5B332] to-[#E0A020] flex items-center justify-center shadow-md">
              <Wrench size={18} className="text-[#0A0A0A]" />
            </span>
            <span className="hidden sm:inline text-lg tracking-tight">
              Madadgaar <span className="text-[#F5B332]">AI</span>
            </span>
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#64748B]">
          <button type="button" onClick={onHome} className="hover:text-[#0A0A0A]">
            Home
          </button>
          {onFindService && (
            <button type="button" onClick={onFindService} className="hover:text-[#0A0A0A]">
              Find a Pro
            </button>
          )}
          {hasWorkerProfile && onProDashboard && (
            <button
              type="button"
              onClick={onProDashboard}
              className="text-emerald-600 hover:text-emerald-700"
            >
              Pro Dashboard
            </button>
          )}
          {onJoinPro && (
            <button
              type="button"
              onClick={onJoinPro}
              className="text-[#F5B332] hover:text-[#E0A020]"
            >
              {hasWorkerProfile ? 'Update profile' : 'Join as Professional'}
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <SignedOut>
            <SignInButton mode="modal">
              <button
                type="button"
                className="px-3 py-2 text-xs font-black uppercase tracking-wider rounded-lg border border-[#E2E8F0] hover:border-[#F5B332]"
              >
                Sign in
              </button>
            </SignInButton>
          </SignedOut>
        </div>
      </div>
    </header>
  );
};
