import { useCallback, useEffect, useState } from 'react';
import { ActiveView } from '../types';

const VALID_VIEWS: ActiveView[] = ['home', 'archive', 'intake', 'analysis', 'brief'];

function parseHashToView(hash: string): ActiveView {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase() as ActiveView;
  return VALID_VIEWS.includes(cleaned) ? cleaned : 'home';
}

/**
 * Lightweight client-side SPA router using URL hashes and the browser `hashchange` event.
 * Keeps browser Back/Forward navigation synchronized with React view state.
 */
export function useSpaNavigation(
  defaultView: ActiveView = 'home',
  hasActiveBrief = false,
) {
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    if (typeof window === 'undefined') return defaultView;
    const initial = parseHashToView(window.location.hash);
    if ((initial === 'analysis' || initial === 'brief') && !hasActiveBrief) {
      return 'home';
    }
    return initial;
  });

  useEffect(() => {
    if (!hasActiveBrief) {
      const currentHashView = parseHashToView(window.location.hash);
      if (
        activeView === 'analysis' ||
        activeView === 'brief' ||
        currentHashView === 'analysis' ||
        currentHashView === 'brief'
      ) {
        if (activeView !== 'home') setActiveView('home');
        if (window.location.hash !== '#/home') {
          window.location.hash = '#/home';
        }
      }
    }
  }, [activeView, hasActiveBrief]);

  const navigate = useCallback((view: ActiveView) => {
    setActiveView(view);
    const targetHash = `#/${view}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const nextView = parseHashToView(window.location.hash);
      setActiveView(nextView);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return { activeView, navigate, setActiveView };
}
