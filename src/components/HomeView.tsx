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
  StoreComparisonSummary,
} from '../domain/types';
import { DishVisual } from './DishVisual';

interface HomeViewProps {
  activePlans: MealPlan[];
  comparison: StoreComparisonSummary;
  totalBudget: number;
  totalItemsCount: number;
  boughtItemsCount: number;
  nutrition: NutritionSummary;
  today: DayOfWeek;
  onSelectDay: (day: DayOfWeek) => void;
  onGoToGroceries: () => void;
  onOpenNutritionSheet: () => void;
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
  nutrition,
  today,
  onSelectDay,
  onGoToGroceries,
  onOpenNutritionSheet,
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
      <section className="max-w-xl mx-auto py-14 px-4 text-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            No active meal plans
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto">
            Turn on a saved plan in the Plan tab or create a new weekly schedule to see your budget, macros, and consolidated grocery list.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartNewPlan}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              + New Plan
            </button>
            <button
              type="button"
              onClick={onGoToPlanHub}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-[#2563EB] text-[#2563EB] dark:text-blue-400 text-sm font-semibold hover:bg-[#EFF6FF] dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
            >
              View Saved Plans
            </button>
          </div>
        </div>
      </section>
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

      {/* Responsive 2-column grid on desktop, single column stack on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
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
