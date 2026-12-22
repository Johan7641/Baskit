import { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { BaskitLogo } from './BaskitLogo';

export type AuthModalMode = 'signin' | 'signup';

interface AuthModalProps {
  initialMode?: AuthModalMode;
  authReady: boolean;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onPhoneSignIn: (countryCode: string, phone: string, password: string) => Promise<void>;
  onPhoneSignUp: (
    countryCode: string,
    phone: string,
    password: string,
    displayName: string,
  ) => Promise<void>;
}

function mapFirebaseAuthError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('popup-closed-by-user')) return '';
  if (msg.includes('popup-blocked')) {
    return 'Browser blocked the Google popup. Please allow popups and try again.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this phone number already exists. Switch to Sign In instead.';
  }
  if (msg.includes('auth/wrong-password') || msg.includes('auth/invalid-credential')) {
    return 'Incorrect phone number or password. Please try again.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'No account found for this phone number. Create an account to get started.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (msg.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Phone + Password sign-in is not enabled yet in Firebase Console (Email/Password provider).';
  }
  return 'Could not complete sign-in. Please check your details and try again.';
}

export function AuthModal({
  initialMode = 'signin',
  authReady,
  onClose,
  onGoogleSignIn,
  onPhoneSignIn,
  onPhoneSignUp,
}: AuthModalProps) {
  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'google' | 'phone' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const digits = phone.replace(/\D/g, '');
  const codeDigits = countryCode.replace(/\D/g, '');

  const handleGoogle = async () => {
    setError(null);
    setBusy('google');
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped || null);
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!codeDigits || codeDigits.length > 4) {
      setError('Enter a valid country code (e.g. +91).');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy('phone');
    try {
      if (mode === 'signin') {
        await onPhoneSignIn(`+${codeDigits}`, digits, password);
      } else {
        await onPhoneSignUp(`+${codeDigits}`, digits, password, fullName.trim());
      }
      onClose();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setError(mapped || null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div className="w-full max-w-md my-auto" onClick={(e) => e.stopPropagation()}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="relative rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-900/10 p-6 sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Brand header */}
          <div className="flex flex-col items-center text-center">
            <BaskitLogo size="md" />
            <h2
              id="auth-modal-title"
              className="mt-3 text-xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100"
            >
              {mode === 'signin' ? 'Welcome back to Baskit' : 'Create your Baskit account'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Sync meal plans, grocery lists, and pantry items across devices.
            </p>
          </div>

          {/* Segmented Toggle: Sign In | Create Account */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-5 grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Continue with Google (outlined) */}
          <button
            type="button"
            disabled={!authReady || busy !== null}
            onClick={() => void handleGoogle()}
            className="mt-5 w-full inline-flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy === 'google' ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
            ) : (
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
              </svg>
            )}
            <span>Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>or continue with phone</span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          {/* Phone + Password Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate>
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Full Name (optional)
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#2563EB]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Phone Number
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-label="Country code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value.replace(/[^\d+]/g, '').slice(0, 5))}
                  className="w-16 shrink-0 text-center rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 tabular-nums focus:outline-none focus:border-[#2563EB]"
                />
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="flex-1 min-w-0 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 tabular-nums focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                  className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 pl-3.5 pr-11 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-[#2563EB]"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl px-3 py-2"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!authReady || busy !== null}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer mt-1"
            >
              {busy === 'phone' && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            </button>
          </form>
        </div>

        {/* Quiet Continue as Guest link below card */}
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-white/90 hover:text-white underline-offset-4 hover:underline cursor-pointer"
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
