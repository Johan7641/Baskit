import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  SlidersHorizontal,
  Smartphone,
  User as UserIcon,
} from 'lucide-react';
import { formatPhoneFromSyntheticEmail, isSyntheticPhoneEmail, type User } from '../lib/firebase';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.baskit.app';

export type SyncState = 'guest' | 'loading' | 'saving' | 'synced' | 'error';

interface ProfileMenuProps {
  user: User | null;
  authReady: boolean;
  syncState: SyncState;
  authError: string | null;
  onOpenAuthModal: () => void;
  onSignOut: () => Promise<void>;
  onOpenPreferences: () => void;
}

export function ProfileMenu({
  user,
  authReady,
  syncState,
  authError,
  onOpenAuthModal,
  onSignOut,
  onOpenPreferences,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgBroken(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const isPhoneAccount = isSyntheticPhoneEmail(user?.email);
  const displaySubtitle = isPhoneAccount
    ? formatPhoneFromSyntheticEmail(user?.email)
    : user?.email ?? null;

  const initials = (user?.displayName ?? displaySubtitle ?? 'B')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOutClick = async () => {
    setBusy(true);
    try {
      await onSignOut();
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const syncLabel =
    syncState === 'saving'
      ? 'Saving changes…'
      : syncState === 'loading'
        ? 'Loading workspace…'
        : syncState === 'synced'
          ? 'Synced to cloud'
          : syncState === 'error'
            ? 'Sync unavailable'
            : 'Saved on this device';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={user ? `Account menu for ${user.displayName ?? displaySubtitle ?? 'user'}` : 'Account and sign in'}
        className="inline-flex items-center justify-center gap-2 h-9 w-9 sm:w-auto sm:pl-1 sm:pr-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        {user?.photoURL && !imgBroken ? (
          <img
            src={user.photoURL}
            alt=""
            onError={() => setImgBroken(true)}
            className="w-7 h-7 rounded-full object-cover shrink-0"
            referrerPolicy="no-referrer"
          />
        ) : user ? (
          <span className="w-7 h-7 rounded-full bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
        ) : (
          <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <UserIcon className="w-4 h-4" />
          </span>
        )}
        <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[110px] truncate">
          {user ? (user.displayName?.split(' ')[0] ?? 'Account') : 'Sign in'}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg shadow-slate-900/8 p-2 z-50"
        >
          {/* User Identity Section */}
          <div className="px-3 py-3 border-b border-slate-100 dark:border-slate-800">
            {user ? (
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.displayName ?? 'Baskit Member'}
                </p>
                {displaySubtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {displaySubtitle}
                  </p>
                )}
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium pt-0.5 text-slate-500 dark:text-slate-400">
                  {syncState === 'saving' || syncState === 'loading' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                  ) : syncState === 'synced' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : syncState === 'error' ? (
                    <CloudOff className="w-3.5 h-3.5 text-rose-500" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  {syncLabel}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Baskit account
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Sign in with Google or phone number to sync plans and groceries across devices.
                  </p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!authReady}
                  onClick={() => {
                    setOpen(false);
                    onOpenAuthModal();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Sign in / Create account
                </button>
              </div>
            )}

            {authError && (
              <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-400 leading-snug">
                {authError}
              </p>
            )}
          </div>

          {/* Menu Actions */}
          <div className="pt-1.5 space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenPreferences();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              Preferences &amp; theme
            </button>

            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Smartphone className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              Get Android app
            </a>

            {user && (
              <button
                type="button"
                role="menuitem"
                disabled={busy}
                onClick={() => void handleSignOutClick()}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                Sign out
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
