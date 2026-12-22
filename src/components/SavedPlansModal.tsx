import { useState } from 'react';
import { Copy, Trash2, X } from 'lucide-react';
import { DIET_LABELS, MEAL_SLOT_LABELS, MealPlan } from '../domain/types';

interface SavedPlansModalProps {
  plans: MealPlan[];
  onClose: () => void;
  onActivatePlan: (id: string) => void;
  onDuplicatePlan: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onOpenPlan: (id: string) => void;
}

export function SavedPlansModal({
  plans,
  onClose,
  onActivatePlan,
  onDuplicatePlan,
  onDeletePlan,
  onOpenPlan,
}: SavedPlansModalProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saved-plans-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[85dvh] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="saved-plans-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Existing &amp; Saved Plans
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Duplicate, restore, or delete saved meal plans
            </p>
          </div>
          <button
            type="button"
            aria-label="Close saved plans"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {plans.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No saved plans yet.</p>
          ) : (
            plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {plan.slots.map((s) => MEAL_SLOT_LABELS[s]).join(', ')} · {plan.peopleCount}{' '}
                      {plan.peopleCount === 1 ? 'person' : 'people'} · {DIET_LABELS[plan.diet]}
                      {plan.isArchived ? ' · Archived' : plan.isActive ? ' · Active' : ' · Paused'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onActivatePlan(plan.id);
                      onOpenPlan(plan.id);
                      onClose();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 text-xs font-semibold hover:bg-blue-100 transition-colors cursor-pointer"
                  >
                    {plan.isArchived ? 'Restore & Open' : 'Open Plan'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplicate ${plan.name}`}
                    onClick={() => onDuplicatePlan(plan.id)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  {confirmDeleteId === plan.id ? (
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:underline px-1.5 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeletePlan(plan.id);
                        }}
                        className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl px-3 py-2 transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${plan.name}`}
                      onClick={() => setConfirmDeleteId(plan.id)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
