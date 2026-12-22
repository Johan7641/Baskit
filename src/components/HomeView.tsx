import { ArrowRight, ChevronRight, ShoppingCart } from 'lucide-react';
import { RECIPE_MAP } from '../data/recipes';
import {
  formatINR,
  getActiveSummaryLabel,
} from '../domain/engine';
import {
  APPLIANCE_LABELS,
  DAY_FULL_NAMES,
  DayOfWeek,
  MEAL_SLOT_LABELS,
  MealPlan,
  NutritionSummary,
  PlannedMeal,
  PrepReminder,
  StoreComparisonSummary,
} from '../domain/types';
import { DishVisual } from './DishVisual';

interface HomeViewProps {
  activePlans: MealPlan[];
  comparison: StoreComparisonSummary;
  totalBudget: number;
  totalItemsCount: number;
  boughtItemsCount: number;
  pantryExcludedCount: number;
  pantrySavedINR?: number;
  nextPrepReminder: PrepReminder | null;
  nutrition: NutritionSummary;
  today: DayOfWeek;
  onSelectDay: (day: DayOfWeek) => void;
  onGoToGroceries: () => void;
  onOpenNutritionSheet: () => void;
  onOpenPrepSchedule: () => void;
  onOpenRecipe: (meal: PlannedMeal, plan: MealPlan) => void;
  onStartNewPlan: () => void;
  onGoToPlanHub: () => void;
}

export function HomeView({
  activePlans,
  comparison,
  totalBudget,
  totalItemsCount,
  boughtItemsCount,
  pantryExcludedCount,
  pantrySavedINR = 0,
  nextPrepReminder,
  nutrition,
  today,
  onSelectDay,
  onGoToGroceries,
  onOpenNutritionSheet,
  onOpenPrepSchedule,
  onOpenRecipe,
  onStartNewPlan,
  onGoToPlanHub,
}: HomeViewProps) {
  const estimatedCost = comparison.activeTotal;
  const budgetDelta = totalBudget - estimatedCost;
  const isUnderBudget = budgetDelta >= 0;
  const progressPct = totalBudget > 0 ? Math.min(100, Math.round((estimatedCost / totalBudget) * 100)) : 0;

  const todaysMeals: Array<{ meal: PlannedMeal; plan: MealPlan }> = [];
  for (const plan of activePlans) {
    for (const meal of plan.meals) {
      if (meal.day === today) {
        todaysMeals.push({ meal, plan });
      }
    }
  }
  const slotOrder = { breakfast: 0, lunch: 1, snacks: 2, dinner: 3 };
  todaysMeals.sort((a, b) => slotOrder[a.meal.slot] - slotOrder[b.meal.slot]);

  const calorieRatio =
    nutrition.dailyGoalCalories > 0
      ? Math.min(100, Math.round((nutrition.avgDailyCalories / nutrition.dailyGoalCalories) * 100))
      : 0;

  if (activePlans.length === 0) {
    return (
      <div className="space-y-5">
        {/* Top Greeting & Empty Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
              Good evening
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              No active plans yet
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewPlan}
            className="self-start sm:self-auto text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Create a meal plan →
          </button>
        </div>

        {/* Desktop 4-column zeroed executive stats row */}
        <div className="hidden lg:grid lg:grid-cols-4 gap-4">
          <div className="rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active plans</p>
            <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              0
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">No meals scheduled</p>
          </div>
          <div className="rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Store split savings</p>
            <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              ₹0
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Unlocks with a plan</p>
          </div>
          <div className="rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pantry excluded</p>
            <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              0
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Items already at home</p>
          </div>
          <div className="rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-5 py-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Next prep task</p>
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate mt-1.5">
              None scheduled
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Reminders auto-populate</p>
          </div>
        </div>

        {/* 2-column responsive empty workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            {/* Hero Blue Empty Card */}
            <div className="rounded-[20px] bg-[#2563EB] text-white p-6">
              <p className="text-xs font-medium text-blue-100">Welcome to Baskit</p>
              <h2 className="text-[24px] sm:text-[26px] leading-tight font-bold tracking-[-0.02em] mt-2">
                Your kitchen is a blank canvas
              </h2>
              <p className="text-sm text-blue-100 mt-2.5 leading-relaxed">
                Plan your first weekly meal set to get scaled recipes, calorie overviews, and smart store price splits.
              </p>
              <button
                type="button"
                onClick={onStartNewPlan}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#2563EB] hover:bg-blue-50 active:scale-[0.99] px-5 py-3 text-sm font-semibold transition-all cursor-pointer"
              >
                Plan your first meal →
              </button>
            </div>

            {/* Empty Nutrition Overview */}
            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Nutrition overview
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Goal {nutrition.dailyGoalCalories.toLocaleString('en-IN')} kcal
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-bold tracking-[-0.02em] text-slate-400 dark:text-slate-500">
                  —
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  kcal avg / day
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Complete a plan to unlock your weekly nutrition summary.
              </p>
              <div className="mt-3.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>

          {/* Empty Meals Section (Dashed Card) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                This week&rsquo;s meals
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">0 meals</span>
            </div>

            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                No meals scheduled yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto">
                Choose from 116+ authentic recipes across 25 cuisines tailored to your diet and kitchen appliances.
              </p>
              <button
                type="button"
                onClick={onStartNewPlan}
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Create a meal plan
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Greeting & unboxed active summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Good evening
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {getActiveSummaryLabel(activePlans)}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPlanHub}
          className="self-start sm:self-auto text-sm font-medium text-[#2563EB] dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
        >
          Manage active plans →
        </button>
      </div>

      {/* Desktop 4-column executive summary strip */}
      <div className="hidden lg:grid lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={onGoToPlanHub}
          className="text-left rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 px-5 py-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active plans</p>
          <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {activePlans.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {activePlans.reduce((n, p) => n + p.meals.length, 0)} scheduled meals this week
          </p>
        </button>

        <button
          type="button"
          onClick={onGoToGroceries}
          className="text-left rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 px-5 py-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Store split savings</p>
          <p className="text-2xl font-bold tracking-[-0.02em] text-[#16A34A] dark:text-emerald-400 tabular-nums mt-1">
            {formatINR(comparison.savingsVsHighest)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            vs ordering at priciest store
          </p>
        </button>

        <button
          type="button"
          onClick={onGoToGroceries}
          className="text-left rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 px-5 py-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pantry excluded</p>
          <p className="text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
            {pantryExcludedCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate tabular-nums">
            {pantryExcludedCount === 0
              ? 'No leftovers reused yet'
              : pantrySavedINR > 0
                ? `${pantryExcludedCount} ${pantryExcludedCount === 1 ? 'item' : 'items'} · Saved ${formatINR(pantrySavedINR)}`
                : `${pantryExcludedCount} ${pantryExcludedCount === 1 ? 'item' : 'items'} already at home`}
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenPrepSchedule}
          className="text-left rounded-[18px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 px-5 py-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Next prep task</p>
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate mt-1.5">
            {nextPrepReminder ? nextPrepReminder.title : 'All caught up'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {nextPrepReminder ? `${nextPrepReminder.dayLabel} · ${nextPrepReminder.timeLabel}` : 'Open schedule'}
          </p>
        </button>
      </div>

      {/* Responsive 2-column grid on desktop, single column stack on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left column: Hero Budget Card + Calorie & Nutrition Overview */}
        <div className="lg:col-span-5 space-y-4">
          {/* Hero Budget Card (Royal Blue #2563EB — matches reference screenshot) */}
          <div className="rounded-[20px] bg-[#2563EB] text-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-100">Grocery estimate</p>
                <p className="text-[40px] leading-[1.08] font-bold tracking-[-0.03em] tabular-nums mt-1">
                  {formatINR(estimatedCost)}
                </p>
                <p className="text-sm text-blue-100 mt-1.5 tabular-nums">
                  of {formatINR(totalBudget)} weekly budget
                </p>
              </div>
              {isUnderBudget && budgetDelta > 0 && (
                <span className="shrink-0 text-xs font-semibold bg-white/18 text-white px-2.5 py-1 rounded-full tabular-nums">
                  Saved {formatINR(budgetDelta)}
                </span>
              )}
              {!isUnderBudget && (
                <span className="shrink-0 text-xs font-semibold bg-white/20 text-white px-2.5 py-1 rounded-full tabular-nums">
                  +{formatINR(Math.abs(budgetDelta))} over
                </span>
              )}
            </div>

            {/* Slim white progress bar */}
            <div className="mt-5 h-2.5 w-full rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Embedded white action button */}
            <button
              type="button"
              onClick={onGoToGroceries}
              className="mt-5 w-full flex items-center justify-between gap-3 bg-white text-slate-900 rounded-2xl px-4 py-3.5 hover:bg-blue-50 active:scale-[0.99] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold">
                <ShoppingCart className="w-4 h-4 text-slate-700" strokeWidth={2} />
                Grocery list
              </span>
              <span className="flex items-center gap-2">
                <span className="text-xs font-semibold text-amber-900 bg-amber-100 px-2.5 py-1 rounded-full tabular-nums">
                  {boughtItemsCount}/{totalItemsCount} bought
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 px-1 leading-relaxed">
            Estimated basket cost in ₹ INR across active stacked plans. Actual pack sizes and store prices may vary.
          </p>

          {/* Calorie & Nutrition Overview Card */}
          <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Nutrition overview
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Goal {nutrition.dailyGoalCalories.toLocaleString('en-IN')} kcal
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums">
                {nutrition.avgDailyCalories.toLocaleString('en-IN')}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                kcal avg / day
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              From active{' '}
              {Array.from(new Set(activePlans.flatMap((p) => p.slots)))
                .map((s) => MEAL_SLOT_LABELS[s])
                .join(' & ')}{' '}
              plans
            </p>

            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${calorieRatio}%` }}
              />
            </div>

            {/* Clean macro summary row */}
            <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs sm:text-sm tabular-nums text-slate-700 dark:text-slate-300">
              <span>
                <span className="text-slate-500 dark:text-slate-400 mr-1">Protein</span>
                <strong className="font-semibold text-slate-900 dark:text-slate-100">{nutrition.avgProteinG}g</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span>
                <span className="text-slate-500 dark:text-slate-400 mr-1">Carbs</span>
                <strong className="font-semibold text-slate-900 dark:text-slate-100">{nutrition.avgCarbsG}g</strong>
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
              <span>
                <span className="text-slate-500 dark:text-slate-400 mr-1">Fats</span>
                <strong className="font-semibold text-slate-900 dark:text-slate-100">{nutrition.avgFatsG}g</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenNutritionSheet}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Show detailed breakdown
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right column: Today's Meals Section */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {DAY_FULL_NAMES[today]}&rsquo;s meals
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {todaysMeals.length} {todaysMeals.length === 1 ? 'meal' : 'meals'} scheduled from active plans
              </p>
            </div>

            {/* Day switcher for quick preview — full-width 7-column grid on mobile */}
            <div className="grid grid-cols-7 gap-1 w-full sm:w-auto sm:flex sm:items-center" role="tablist" aria-label="Choose day">
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as DayOfWeek[]).map((d) => {
                const selected = d === today;
                return (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectDay(d)}
                    className={`min-h-[38px] sm:min-w-[36px] px-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#2563EB] text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 bg-white sm:bg-transparent dark:bg-slate-900 sm:dark:bg-transparent border border-slate-200 sm:border-transparent dark:border-slate-800 sm:dark:border-transparent'
                    }`}
                  >
                    {d.slice(0, 2)}
                  </button>
                );
              })}
            </div>
          </div>

          {todaysMeals.length === 0 ? (
            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No meals planned for {DAY_FULL_NAMES[today]}.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pick another day above or extend your active plan in the Plan tab.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todaysMeals.map(({ meal, plan }) => {
                const recipe = RECIPE_MAP[meal.recipeId];
                if (!recipe) return null;
                return (
                  <button
                    key={meal.id}
                    type="button"
                    onClick={() => onOpenRecipe(meal, plan)}
                    className="w-full text-left flex items-center gap-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 rounded-[18px] p-3.5 sm:p-4 transition-colors cursor-pointer"
                  >
                    <DishVisual recipe={recipe} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400">
                        {MEAL_SLOT_LABELS[meal.slot]} · {plan.name}
                      </p>
                      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                        {recipe.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
                        {recipe.prepMinutes} min · {APPLIANCE_LABELS[meal.appliance]} · {recipe.caloriesPerServing} kcal · {meal.peopleCount} {meal.peopleCount === 1 ? 'serving' : 'servings'}
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-500">
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick savings summary row */}
          <div className="rounded-[18px] bg-[#F0FDF4] dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#16A34A] dark:text-emerald-400">
                Smart split saves {formatINR(comparison.savingsVsHighest)}
              </p>
              <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5 truncate">
                Compared to ordering all {totalItemsCount} items from the priciest store
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToGroceries}
              className="shrink-0 text-xs font-semibold text-[#16A34A] dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Compare →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
