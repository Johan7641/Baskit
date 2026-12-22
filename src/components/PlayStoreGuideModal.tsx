import { Moon, RotateCcw, Sun, X } from 'lucide-react';

interface PlayStoreGuideModalProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onResetDemoData: () => void;
  onClose: () => void;
}

export function PlayStoreGuideModal({
  darkMode,
  onToggleDarkMode,
  onResetDemoData,
  onClose,
}: PlayStoreGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[85dvh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 id="settings-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Preferences
          </h2>
          <button
            type="button"
            aria-label="Close preferences"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* Appearance */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="w-5 h-5 text-blue-400" /> : <Sun className="w-5 h-5 text-[#2563EB]" />}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {darkMode ? 'Dark theme' : 'Light cool-blue theme'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Defaults to Light theme
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              aria-label="Toggle dark theme"
              onClick={onToggleDarkMode}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors cursor-pointer ${
                darkMode ? 'bg-[#2563EB]' : 'bg-slate-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  darkMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Clean Architecture & Play Store Build Summary */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Clean Architecture &amp; Android Play Store notes
            </p>
            <p>
              Organized into <code className="font-mono">src/domain/</code> (pure consolidation, 8-store pricing math, recipe matcher), <code className="font-mono">src/data/</code> (repository interfaces, 32 recipes, offline-first persistence), and <code className="font-mono">src/components/</code> (UI views &amp; sheets).
            </p>
            <p>
              When wrapping for Google Play (API 26+, Android 13+ <code className="font-mono">POST_NOTIFICATIONS</code>, edge-to-edge display), swap <code className="font-mono">LocalGroceryPriceRepository</code> with live store APIs and compile a signed release bundle via <code className="font-mono">flutter build appbundle --release</code> or <code className="font-mono">./gradlew bundleRelease</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onResetDemoData();
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset sample plans &amp; pantry
          </button>
        </div>
      </div>
    </div>
  );
}
