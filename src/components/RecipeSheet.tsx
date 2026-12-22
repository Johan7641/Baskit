import { useState } from 'react';
import { Bell, Check, Clock, RefreshCw, X } from 'lucide-react';
import { INGREDIENT_MAP } from '../data/ingredients';
import { RECIPE_MAP } from '../data/recipes';
import { formatQuantity, getSwapAlternatives } from '../domain/engine';
import {
  APPLIANCE_LABELS,
  DIET_LABELS,
  MEAL_SLOT_LABELS,
  MealPlan,
  PlannedMeal,
  Recipe,
} from '../domain/types';
import { DishVisual } from './DishVisual';

interface RecipeSheetProps {
  meal: PlannedMeal;
  plan: MealPlan;
  reminderEnabled: boolean;
  onClose: () => void;
  onSwapRecipe: (mealId: string, newRecipeId: string) => void;
  onToggleReminder: (mealId: string) => void;
}

export function RecipeSheet({
  meal,
  plan,
  reminderEnabled,
  onClose,
  onSwapRecipe,
  onToggleReminder,
}: RecipeSheetProps) {
  const [innerTab, setInnerTab] = useState<'ingredients' | 'steps' | 'swap'>('ingredients');
  const recipe = RECIPE_MAP[meal.recipeId];
  if (!recipe) return null;

  const steps = recipe.applianceSteps?.[meal.appliance] ?? recipe.defaultSteps;
  const alternatives: Recipe[] = getSwapAlternatives(meal, plan);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[90dvh] flex flex-col overflow-hidden"
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start gap-4">
          <DishVisual recipe={recipe} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#2563EB] dark:text-blue-400">
              {meal.day} · {MEAL_SLOT_LABELS[meal.slot]} · {DIET_LABELS[recipe.diet]}
            </p>
            <h2
              id="recipe-sheet-title"
              className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 mt-0.5 leading-snug"
            >
              {recipe.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {recipe.prepMinutes} min
              </span>
              <span>·</span>
              <span>{APPLIANCE_LABELS[meal.appliance]}</span>
              <span>·</span>
              <span>{recipe.caloriesPerServing} kcal</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close recipe details"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Clean macro summary strip */}
          <div className="grid grid-cols-3 gap-2.5 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Protein</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {recipe.proteinG}g
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Carbs</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {recipe.carbsG}g
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Fats</p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {recipe.fatsG}g
              </p>
            </div>
          </div>

          {/* Inner tab switcher: Ingredients | Steps | Swap */}
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 gap-1">
            {[
              { id: 'ingredients' as const, label: 'Ingredients' },
              { id: 'steps' as const, label: 'Steps' },
              { id: 'swap' as const, label: 'Swap Meal' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setInnerTab(t.id)}
                className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  innerTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {innerTab === 'ingredients' && (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Exact quantities scaled for <strong className="text-slate-900 dark:text-slate-100">{meal.peopleCount}</strong>{' '}
                {meal.peopleCount === 1 ? 'person' : 'people'} ({plan.name}).
              </p>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {recipe.ingredients.map((ing) => {
                  const cat = INGREDIENT_MAP[ing.ingredientId];
                  if (!cat) return null;
                  return (
                    <li
                      key={ing.ingredientId}
                      className="flex items-center justify-between px-4 py-3 text-sm bg-white dark:bg-slate-900"
                    >
                      <span className="text-slate-800 dark:text-slate-200">{cat.name}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatQuantity(ing.qtyPerPerson * meal.peopleCount, cat.baseUnit)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {innerTab === 'steps' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Instructions tailored for <strong className="text-slate-900 dark:text-slate-100">{APPLIANCE_LABELS[meal.appliance]}</strong>.
              </p>
              <ol className="space-y-3">
                {steps.map((text, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    <span className="w-6 h-6 rounded-full bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                      {idx + 1}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {innerTab === 'swap' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alternatives matching your diet ({DIET_LABELS[plan.diet]}), exclusions, and appliances.
              </p>
              {alternatives.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  No additional matching recipes found for these strict filters.
                </p>
              ) : (
                alternatives.map((alt) => (
                  <button
                    key={alt.id}
                    type="button"
                    onClick={() => {
                      onSwapRecipe(meal.id, alt.id);
                      setInnerTab('ingredients');
                    }}
                    className="w-full text-left flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
                  >
                    <DishVisual recipe={alt} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {alt.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {alt.prepMinutes} min · {alt.caloriesPerServing} kcal · {alt.proteinG}g protein
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 shrink-0">
                      Use
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Pinned footer actions */}
        <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setInnerTab('swap')}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Swap Meal
          </button>
          <button
            type="button"
            onClick={() => onToggleReminder(meal.id)}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
              reminderEnabled
                ? 'bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                : 'bg-[#2563EB] hover:bg-blue-700 text-white'
            }`}
          >
            {reminderEnabled ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            {reminderEnabled ? 'Reminder Set' : 'Set Prep Reminder'}
          </button>
        </div>
      </div>
    </div>
  );
}
