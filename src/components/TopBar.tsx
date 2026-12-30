import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { User } from 'firebase/auth';
import { ActiveView } from '../types';

interface TopBarProps {
  activeView: ActiveView;
  isSampleActive?: boolean;
  user: User | null;
  onNavigate: (view: ActiveView) => void;
  onOpenSample: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function TopBar({
  activeView,
  isSampleActive = false,
  user,
  onNavigate,
  onOpenSample,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigateAndClose = (view: ActiveView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="no-print editorial-header">
      <div className="max-w-[1160px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark only */}
        <button
          type="button"
          onClick={() => navigateAndClose('home')}
          className="font-display text-xl font-semibold tracking-tight text-[#14233C] whitespace-nowrap shrink-0 hover:text-[#1F6F78] transition-colors"
        >
          BriefReady
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm text-[#2D3744]"
        >
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              window.setTimeout(() => {
                document.getElementById('method')?.scrollIntoView({ behavior: 'smooth' });
              }, 60);
            }}
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#14233C] border-b border-transparent hover:border-[#1F6F78] transition-colors"
          >
            Method
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSample();
            }}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              (activeView === 'analysis' || activeView === 'brief') && isSampleActive
                ? 'text-[#14233C] border-[#1F6F78]'
                : 'border-transparent hover:text-[#14233C] hover:border-[#1F6F78]'
            }`}
          >
            Sample Brief
          </button>
          <button
            type="button"
            onClick={() => navigateAndClose('archive')}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              activeView === 'archive'
                ? 'text-[#14233C] border-[#1F6F78]'
                : 'border-transparent hover:text-[#14233C] hover:border-[#1F6F78]'
            }`}
          >
            Archive
          </button>
          {user && (
            <button
              type="button"
              onClick={onSignOut}
              className="whitespace-nowrap shrink-0 py-1 text-[#626A73] hover:text-[#14233C] border-b border-transparent transition-colors"
            >
              Sign Out
            </button>
          )}
        </nav>

        {/* Zone 3: One primary action (plus mobile menu toggle on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => navigateAndClose('intake')}
              className="px-4 py-2 text-sm font-medium bg-[#1F6F78] text-white rounded-[3px] hover:bg-[#18575E] transition-colors whitespace-nowrap shrink-0"
            >
              New Brief
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium bg-[#14233C] text-white rounded-[3px] hover:bg-[#1F6F78] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 text-[#14233C] hover:text-[#1F6F78] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#DDD7CB] bg-[#FAF8F4] px-6 py-4 flex flex-col gap-3 text-sm"
        >
          <button
            type="button"
            onClick={() => navigateAndClose('home')}
            className="text-left py-2 text-[#14233C] border-b border-[#DDD7CB]/60"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSample();
            }}
            className="text-left py-2 text-[#14233C] border-b border-[#DDD7CB]/60"
          >
            Sample Brief
          </button>
          <button
            type="button"
            onClick={() => navigateAndClose('intake')}
            className="text-left py-2 text-[#14233C] border-b border-[#DDD7CB]/60"
          >
            New Request
          </button>
          <button
            type="button"
            onClick={() => navigateAndClose('archive')}
            className="text-left py-2 text-[#14233C] border-b border-[#DDD7CB]/60"
          >
            Archive
          </button>
          {user && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="text-left py-2 text-[#626A73]"
            >
              Sign Out
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
