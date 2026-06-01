import React from 'react';

export const SiteFooter: React.FC = () => (
  <footer className="mt-auto w-full bg-[#0A0A0A] text-zinc-400 py-10 px-6 border-t border-zinc-800">
    <div className="max-w-6xl mx-auto flex flex-col items-center gap-4 text-center">
      <div>
        <p className="text-white font-black text-xl">Madadgaar AI</p>
        <p className="text-sm mt-2 text-zinc-400">Pakistan&apos;s trusted home services marketplace</p>
      </div>
      <p className="text-[11px] uppercase tracking-widest font-bold text-zinc-500">
        Karachi · Lahore · Islamabad
      </p>
      <p className="text-xs text-zinc-500">© 2026 Madadgaar AI. All rights reserved.</p>
    </div>
  </footer>
);
