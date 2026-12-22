import { X } from 'lucide-react';
import { MEAL_SLOT_LABELS, NutritionSummary } from '../domain/types';

interface NutritionSheetProps {
  nutrition: NutritionSummary;
  onUpdateGoal: (goal: number) => void;
  onClose: () => void;
}

export function NutritionSheet({ nutrition, onUpdateGoal, onClose }: NutritionSheetProps) {
  const maxKcal = Math.max(
    nutrition.dailyGoalCalories,
    ...nutrition.dailyBreakdown.map((d) => d.calories),
    100,
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nutrition-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[88dvh] flex flex-col overflow-hidden"
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="nutrition-sheet-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Weekly calorie breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              Avg {nutrition.avgDailyCalories} kcal/day · Protein {nutrition.avgProteinG}g · Carbs {nutrition.avgCarbsG}g · Fats {nutrition.avgFatsG}g
            </p>
          </div>
          <button
            type="button"
            aria-label="Close nutrition breakdown"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* Mon–Sun Calorie Bar Chart */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-4">
            <div className="grid grid-cols-7 gap-2 items-end h-40">
              {nutrition.dailyBreakdown.map((day) => {
                const heightPct = day.calories > 0 ? Math.max(8, Math.round((day.calories / maxKcal) * 100)) : 4;
                return (
                  <div key={day.day} className="flex flex-col items-center justify-end h-full gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                      {day.calories > 0 ? day.calories : '—'}
                    </span>
                    <div className="w-full max-w-[30px] h-28 flex items-end bg-slate-200/60 dark:bg-slate-700/50 rounded-xl overflow-hidden">
                      <div
                        className={`w-full rounded-xl transition-all duration-300 ${
                          day.calories > 0 ? 'bg-[#2563EB]' : 'bg-transparent'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {day.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Goal adjuster */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">Daily calorie goal</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {nutrition.dailyGoalCalories.toLocaleString('en-IN')} kcal
              </span>
            </div>
            <input
              type="range"
              min={1200}
              max={3200}
              step={50}
              value={nutrition.dailyGoalCalories}
              onChange={(e) => onUpdateGoal(Number(e.target.value))}
              aria-label="Daily calorie goal"
              className="baskit-slider w-full"
            />
          </div>

          {/* Meal-by-meal kcal split */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Meal-by-meal split
            </h3>
            <div className="space-y-2.5">
              {nutrition.dailyBreakdown
                .filter((d) => d.meals.length > 0)
                .map((d) => (
                  <div
                    key={d.day}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {d.day}
                      </span>
                      <span className="text-xs font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                        {d.calories} kcal total
                      </span>
                    </div>
                    <div className="space-y-1">
                      {d.meals.map((m, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                          <span className="truncate pr-2">
                            {MEAL_SLOT_LABELS[m.slot]} · {m.recipeName}
                          </span>
                          <span className="tabular-nums font-medium shrink-0">{m.calories} kcal</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
