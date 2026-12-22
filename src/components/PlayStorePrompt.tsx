import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BaskitLogo } from './BaskitLogo';
import { PLAY_STORE_URL } from './ProfileMenu';

const DISMISS_KEY = 'baskit_play_prompt_dismissed_v1';

function detectMobilePhone(): boolean {
  if (typeof window === 'undefined') return false;
  const smallViewport = window.innerWidth <= 640;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const mobileUA = /Android|iPhone|iPod|Mobile/i.test(ua);
  return smallViewport || mobileUA;
}

export function PlayStorePrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // Ignore sessionStorage restrictions
    }
    if (detectMobilePhone()) {
      setVisible(true);
    }

    const handleResize = () => {
      try {
        if (window.sessionStorage.getItem(DISMISS_KEY) === '1') return;
      } catch {
        // Ignore sessionStorage restrictions
      }
      setVisible(detectMobilePhone());
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!visible) return null;

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions
    }
  };

  return (
    <aside
      aria-label="Download Baskit Android app"
      className="fixed left-3 right-3 bottom-[76px] md:bottom-4 md:left-auto md:right-4 md:max-w-sm z-40 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg shadow-slate-900/12 p-3.5"
    >
      <div className="flex items-start gap-3">
        <BaskitLogo size="md" className="shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              Get a better experience
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss app download prompt"
              className="w-7 h-7 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Use Baskit for Android with faster one-handed shopping and prep reminders.
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Get on Google Play
            </a>
            <button
              type="button"
              onClick={handleDismiss}
              className="px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
