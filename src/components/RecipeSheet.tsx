import { useState } from 'react';
import { Bell, Check, Clock, RefreshCw, X } from 'lucide-react';
import { INGREDIENT_MAP } from '../data/ingredients';
import { CATEGORY_FALLBACK_BG, getIngredientImage, getRecipeImage } from '../data/media';
import { RECIPE_MAP } from '../data/recipes';
import { formatQuantity, getSwapAlternatives } from '../domain/engine';
import {
  APPLIANCE_LABELS,
  DIET_LABELS,
  DietType,
  MEAL_SLOT_LABELS,
  MealPlan,
  PlannedMeal,
  Recipe,
} from '../domain/types';
import { BaskitImage } from './BaskitImage';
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
  const isNonVeg = recipe.diet === DietType.NonVeg;
  const isEgg = recipe.diet === DietType.EggVeg;
  const dotColor = isNonVeg ? '#DC2626' : isEgg ? '#D97706' : '#16A34A';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Edge-to-edge 16:9 Hero Photograph with subtle bottom gradient fade */}
        <div className="relative w-full aspect-video shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800">
          <BaskitImage
            src={getRecipeImage(recipe.id)}
            alt={recipe.name}
            containerClassName="w-full h-full"
            fallbackBg={recipe.accentPalette.bg}
            eager
          />
          {/* Subtle top & bottom gradient scrims for crisp readability */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-slate-950/25 pointer-events-none"
            aria-hidden="true"
          />

          {/* Mobile drag handle */}
          <div className="sm:hidden absolute top-2.5 inset-x-0 flex justify-center pointer-events-none">
            <span className="w-10 h-1 rounded-full bg-white/60 backdrop-blur-sm" />
          </div>

          {/* Close button */}
          <button
            type="button"
            aria-label="Close recipe details"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-sm flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Title overlay over subtle bottom gradient */}
          <div className="absolute inset-x-0 bottom-0 px-5 pb-4 pt-8 text-white">
            <div className="flex items-center gap-2 text-xs font-medium text-white/90">
              <span
                className="w-3.5 h-3.5 rounded-[3px] bg-white flex items-center justify-center border shrink-0"
                style={{ borderColor: dotColor }}
                aria-hidden="true"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dotColor }} />
              </span>
              <span>
                {meal.day} · {MEAL_SLOT_LABELS[meal.slot]} · {DIET_LABELS[recipe.diet]}
              </span>
            </div>
            <h2
              id="recipe-sheet-title"
              className="text-xl sm:text-2xl font-semibold tracking-tight text-white mt-1 leading-snug drop-shadow-xs"
            >
              {recipe.name}
            </h2>
            <p className="text-xs text-white/85 mt-1 tabular-nums flex items-center gap-1.5 flex-wrap">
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
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shrink-0">
                          <BaskitImage
                            src={getIngredientImage(cat.id)}
                            alt={cat.name}
                            containerClassName="w-full h-full"
                            fallbackBg={CATEGORY_FALLBACK_BG[cat.category]}
                          />
                        </div>
                        <span className="text-slate-800 dark:text-slate-200 truncate font-medium">
                          {cat.name}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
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
