import { Bell, X } from 'lucide-react';
import { PrepReminder } from '../domain/types';

interface PrepScheduleModalProps {
  reminders: PrepReminder[];
  onToggleReminder: (reminderId: string) => void;
  onClose: () => void;
}

export function PrepScheduleModal({ reminders, onToggleReminder, onClose }: PrepScheduleModalProps) {
  const enabledCount = reminders.filter((r) => r.enabled).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="prep-schedule-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[88dvh] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 id="prep-schedule-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Prep Schedule &amp; Reminders
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {enabledCount} active notifications scheduled (local WorkManager / AlarmManager on Android)
            </p>
          </div>
          <button
            type="button"
            aria-label="Close prep schedule"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {reminders.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-8">
              Turn on a meal plan to generate your chronological prep timeline.
            </p>
          ) : (
            reminders.map((rem) => (
              <div
                key={rem.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-blue-400 tabular-nums">
                    <Bell className="w-3.5 h-3.5" />
                    <span>
                      {rem.dayLabel} {rem.timeLabel}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {rem.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {rem.detail} · {rem.planName}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={rem.enabled}
                  aria-label={`Toggle reminder for ${rem.recipeName}`}
                  onClick={() => onToggleReminder(rem.id)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-1 ${
                    rem.enabled ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                      rem.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
