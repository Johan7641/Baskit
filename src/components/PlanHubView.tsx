import { useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { RECIPE_MAP } from '../data/recipes';
import {
  consolidateGroceries,
  computeStoreComparison,
  formatINR,
} from '../domain/engine';
import {
  APPLIANCE_LABELS,
  CUISINE_LABELS,
  DAY_FULL_NAMES,
  DAY_NUMBERS,
  DAYS_OF_WEEK,
  DayOfWeek,
  DIET_LABELS,
  MEAL_SLOT_LABELS,
  MealPlan,
  PlannedMeal,
  PriceCompareMode,
} from '../domain/types';
import { DishVisual } from './DishVisual';

interface PlanHubViewProps {
  plans: MealPlan[];
  selectedPlanId: string | null;
  onSelectPlanId: (id: string | null) => void;
  onTogglePlanActive: (id: string) => void;
  onDeletePlan: (id: string) => void;
  onStartNewPlan: () => void;
  onOpenExistingPlans: () => void;
  onOpenPrepSchedule: () => void;
  onGoToGroceries: () => void;
  onOpenRecipe: (meal: PlannedMeal, plan: MealPlan) => void;
  onQuickSwapMeal: (meal: PlannedMeal, plan: MealPlan) => void;
  boughtIds: Set<string>;
}

export function PlanHubView({
  plans,
  selectedPlanId,
  onSelectPlanId,
  onTogglePlanActive,
  onDeletePlan,
  onStartNewPlan,
  onOpenExistingPlans,
  onOpenPrepSchedule,
  onGoToGroceries,
  onOpenRecipe,
  onQuickSwapMeal,
  boughtIds,
}: PlanHubViewProps) {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Mon');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const visiblePlans = plans.filter((p) => !p.isArchived);
  const activePlans = visiblePlans.filter((p) => p.isActive);
  const selectedPlan = selectedPlanId ? plans.find((p) => p.id === selectedPlanId) ?? null : null;

  // ── SINGLE PLAN DETAIL VIEW (closely mirrors reference screenshot) ────────
  if (selectedPlan) {
    const planItems = consolidateGroceries([selectedPlan], PriceCompareMode.CheapestSplit);
    const planComp = computeStoreComparison(
      planItems,
      PriceCompareMode.CheapestSplit,
      selectedPlan.preferredStores,
    );
    const planBoughtCount = planItems.filter((i) => boughtIds.has(i.ingredientId)).length;
    const progressPct =
      selectedPlan.weeklyBudget > 0
        ? Math.min(100, Math.round((planComp.activeTotal / selectedPlan.weeklyBudget) * 100))
        : 0;
    const dayMeals = selectedPlan.meals.filter((m) => m.day === selectedDay);

    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteId(null);
              onSelectPlanId(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
              {selectedPlan.peopleCount} {selectedPlan.peopleCount === 1 ? 'person' : 'people'} · {selectedPlan.meals.length} meals
            </span>
            {confirmDeleteId === selectedPlan.id ? (
              <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-full px-2.5 py-1">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">Delete?</span>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline px-1 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    onDeletePlan(selectedPlan.id);
                  }}
                  className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-full px-2.5 py-0.5 transition-colors cursor-pointer"
                >
                  Delete
                </button>
              </div>
            ) : (
              <button
                type="button"
                aria-label={`Delete ${selectedPlan.name}`}
                onClick={() => setConfirmDeleteId(selectedPlan.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            {selectedPlan.name}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {DIET_LABELS[selectedPlan.diet]} ·{' '}
            {selectedPlan.cuisines && selectedPlan.cuisines.length > 0
              ? selectedPlan.cuisines.map((c) => CUISINE_LABELS[c]).join(', ')
              : CUISINE_LABELS[selectedPlan.cuisine]}
          </p>
        </div>

        {/* Hero blue budget card */}
        <div className="rounded-[20px] bg-[#2563EB] text-white p-5 sm:p-6">
          <p className="text-xs font-medium text-blue-100">Grocery estimate</p>
          <p className="text-[40px] leading-[1.08] font-bold tracking-[-0.03em] tabular-nums mt-1">
            {formatINR(planComp.activeTotal)}
          </p>
          <p className="text-sm text-blue-100 mt-1.5 tabular-nums">
            of {formatINR(selectedPlan.weeklyBudget)} weekly budget
          </p>

          <div className="mt-5 h-2.5 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <button
            type="button"
            onClick={onGoToGroceries}
            className="mt-5 w-full flex items-center justify-between gap-3 bg-white text-slate-900 rounded-2xl px-4 py-3.5 hover:bg-blue-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <ShoppingCart className="w-4 h-4 text-slate-700" />
              Grocery list
            </span>
            <span className="flex items-center gap-2">
              <span className="text-xs font-semibold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-full tabular-nums">
                {planBoughtCount}/{planItems.length} bought
              </span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </span>
          </button>
        </div>

        {/* Horizontal Day Selector (Mon 14 – Sun 20 matching reference) */}
        <div>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">This week</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {selectedPlan.meals.length} meals · Mon – Sun
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const isSelected = selectedDay === day;
              const hasMeal = selectedPlan.meals.some((m) => m.day === day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex flex-col items-center justify-center py-2.5 rounded-2xl transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`text-[11px] font-medium ${isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {day}
                  </span>
                  <span className="text-sm font-bold tabular-nums mt-0.5">{DAY_NUMBERS[day]}</span>
                  <span
                    className={`mt-1 w-1 h-1 rounded-full ${
                      hasMeal
                        ? isSelected
                          ? 'bg-white'
                          : 'bg-[#2563EB]'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected day's meals */}
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {DAY_FULL_NAMES[selectedDay]}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {dayMeals.length} {dayMeals.length === 1 ? 'meal' : 'meals'}
            </span>
          </div>

          {dayMeals.length === 0 ? (
            <div className="rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No meals planned for {DAY_FULL_NAMES[selectedDay]}.
            </div>
          ) : (
            dayMeals.map((meal) => {
              const recipe = RECIPE_MAP[meal.recipeId];
              if (!recipe) return null;
              return (
                <div
                  key={meal.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[18px] p-4"
                >
                  <div className="flex items-center gap-3.5">
                    <DishVisual recipe={recipe} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400">
                        {MEAL_SLOT_LABELS[meal.slot]}
                      </p>
                      <h4 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {recipe.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {recipe.prepMinutes} min · {APPLIANCE_LABELS[meal.appliance]} · {meal.peopleCount} servings
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRecipe(meal, selectedPlan)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-950 transition-colors cursor-pointer"
                    >
                      View Recipe
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickSwapMeal(meal, selectedPlan)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Swap Meal
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // ── MEAL PLAN HUB (Overlay / Stacking System) ─────────────────────────────
  return (
    <div className="space-y-5">
      {/* Top Bar: Title + Calendar Prep Schedule Icon Button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Meal Plan
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {activePlans.length} active {activePlans.length === 1 ? 'plan' : 'plans'} stacked into Home &amp; Groceries
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPrepSchedule}
          aria-label="Open Prep Schedule and Reminders"
          title="Prep Schedule & Reminders"
          className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-[#2563EB] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-blue-950/60 transition-colors cursor-pointer shrink-0"
        >
          <CalendarClock className="w-5 h-5" />
        </button>
      </div>

      {/* Empty State when no visible plans exist */}
      {visiblePlans.length === 0 ? (
        <div className="max-w-lg mx-auto py-8 sm:py-12">
          <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 flex items-center justify-center text-[#2563EB] dark:text-blue-400">
              <CalendarDays className="w-7 h-7" strokeWidth={1.75} />
            </div>
            <h2 className="text-xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100 mt-5">
              Plan your first meal
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
              Set your budget, people count, cuisines, and kitchen appliances. Baskit builds the menu and shopping list automatically.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={onStartNewPlan}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                Create New Plan
              </button>
              <button
                type="button"
                disabled={plans.filter((p) => p.isArchived).length === 0}
                onClick={onOpenExistingPlans}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                View archived plans ({plans.filter((p) => p.isArchived).length})
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Primary action buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onStartNewPlan}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              New Plan
            </button>
            <button
              type="button"
              onClick={onOpenExistingPlans}
              className="flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-white dark:bg-slate-900 border border-[#2563EB] text-[#2563EB] dark:text-blue-400 text-sm font-semibold hover:bg-[#EFF6FF] dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
            >
              View Existing Plans
            </button>
          </div>

          {/* Stacked Plans List */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Active &amp; ready plans
              </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Toggle to overlay
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visiblePlans.map((plan) => {
            const pItems = consolidateGroceries([plan], PriceCompareMode.CheapestSplit);
            const pComp = computeStoreComparison(pItems, PriceCompareMode.CheapestSplit, plan.preferredStores);
            const slotSummary = plan.slots.map((s) => MEAL_SLOT_LABELS[s]).join(' & ');

            return (
              <div
                key={plan.id}
                className={`rounded-[20px] bg-white dark:bg-slate-900 border p-5 transition-colors ${
                  plan.isActive
                    ? 'border-blue-200 dark:border-blue-900/70'
                    : 'border-slate-200 dark:border-slate-800 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectPlanId(plan.id)}
                    className="text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors truncate">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {slotSummary} · {plan.days[0]}–{plan.days[plan.days.length - 1]} · {plan.peopleCount} {plan.peopleCount === 1 ? 'person' : 'people'}
                    </p>
                  </button>

                  {/* iOS-style ON/OFF Toggle Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={plan.isActive}
                    aria-label={`Toggle ${plan.name} ${plan.isActive ? 'off' : 'on'}`}
                    onClick={() => onTogglePlanActive(plan.id)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      plan.isActive ? 'bg-[#2563EB]' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                        plan.isActive ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 tabular-nums truncate">
                    <strong className="font-semibold text-slate-900 dark:text-slate-100">
                      {formatINR(pComp.activeTotal)}
                    </strong>{' '}
                    of {formatINR(plan.weeklyBudget)} · {DIET_LABELS[plan.diet]}
                  </span>
                  {confirmDeleteId === plan.id ? (
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:underline px-1 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeletePlan(plan.id);
                        }}
                        className="text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-full px-2.5 py-1 transition-colors cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Delete ${plan.name}`}
                        title="Delete plan"
                        onClick={() => setConfirmDeleteId(plan.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectPlanId(plan.id)}
                        className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Open plan →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
