import { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { mealPlanRepository } from './data/storage';
import {
  buildPrepReminders,
  computeStoreComparison,
  consolidateGroceries,
  generatePlanFromDraft,
  getActivePlans,
  getMergedNutritionSummary,
  getPreferredStorePool,
  getSwapAlternatives,
} from './domain/engine';
import {
  DayOfWeek,
  MealPlan,
  PersistedAppState,
  PlannedMeal,
  PriceCompareMode,
  WizardDraft,
} from './domain/types';
import { AppTab, BottomNav } from './components/BottomNav';
import { BaskitLogo } from './components/BaskitLogo';
import { GroceriesView } from './components/GroceriesView';
import { HomeView } from './components/HomeView';
import { NutritionSheet } from './components/NutritionSheet';
import { PlanHubView } from './components/PlanHubView';
import { PlanWizard } from './components/PlanWizard';
import { PlayStoreGuideModal } from './components/PlayStoreGuideModal';
import { PrepScheduleModal } from './components/PrepScheduleModal';
import { RecipeSheet } from './components/RecipeSheet';
import { SavedPlansModal } from './components/SavedPlansModal';

export default function App() {
  const [state, setState] = useState<PersistedAppState>(() => mealPlanRepository.loadState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Mon');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [showNutritionSheet, setShowNutritionSheet] = useState(false);
  const [showPrepSchedule, setShowPrepSchedule] = useState(false);
  const [showSavedPlans, setShowSavedPlans] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [recipeContext, setRecipeContext] = useState<{ meal: PlannedMeal; plan: MealPlan } | null>(null);

  // Sync persisted state to offline-first localStorage
  useEffect(() => {
    mealPlanRepository.saveState(state);
  }, [state]);

  // Sync dark theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode]);

  const activePlans = useMemo(() => getActivePlans(state.plans), [state.plans]);
  const preferredPool = useMemo(() => getPreferredStorePool(activePlans), [activePlans]);
  const boughtIds = useMemo(() => new Set(state.boughtIngredientIds), [state.boughtIngredientIds]);
  const alreadyHaveIds = useMemo(() => new Set(state.alreadyHaveIds), [state.alreadyHaveIds]);

  const groceryItems = useMemo(
    () => consolidateGroceries(activePlans, state.compareMode, preferredPool),
    [activePlans, state.compareMode, preferredPool],
  );

  const comparison = useMemo(
    () => computeStoreComparison(groceryItems, state.compareMode, preferredPool, alreadyHaveIds),
    [groceryItems, state.compareMode, preferredPool, alreadyHaveIds],
  );

  const totalBudget = useMemo(
    () => activePlans.reduce((sum, p) => sum + p.weeklyBudget, 0),
    [activePlans],
  );

  const nutrition = useMemo(
    () => getMergedNutritionSummary(activePlans, state.dailyCalorieGoal),
    [activePlans, state.dailyCalorieGoal],
  );

  const prepReminders = useMemo(
    () => buildPrepReminders(activePlans, state.reminderStates),
    [activePlans, state.reminderStates],
  );

  const boughtCount = useMemo(
    () => groceryItems.filter((i) => boughtIds.has(i.ingredientId)).length,
    [groceryItems, boughtIds],
  );
  const remainingCount = useMemo(
    () => groceryItems.filter((i) => !boughtIds.has(i.ingredientId) && !alreadyHaveIds.has(i.ingredientId)).length,
    [groceryItems, boughtIds, alreadyHaveIds],
  );

  const handleTogglePlanActive = (planId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === planId ? { ...p, isActive: !p.isActive, isArchived: false } : p)),
    }));
  };

  const handleActivatePlan = (planId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === planId ? { ...p, isActive: true, isArchived: false } : p)),
    }));
  };

  const handleDuplicatePlan = (planId: string) => {
    setState((prev) => {
      const source = prev.plans.find((p) => p.id === planId);
      if (!source) return prev;
      const newId = `plan_${Date.now()}`;
      const copy: MealPlan = {
        ...source,
        id: newId,
        name: `${source.name} (Copy)`,
        isArchived: false,
        isActive: false,
        createdAt: new Date().toISOString(),
        meals: source.meals.map((m, idx) => ({ ...m, id: `m_${newId}_${idx}`, planId: newId })),
      };
      return { ...prev, plans: [copy, ...prev.plans] };
    });
  };

  const handleDeletePlan = (planId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== planId),
    }));
    if (selectedPlanId === planId) setSelectedPlanId(null);
  };

  const handleCompleteWizard = (draft: WizardDraft) => {
    const newPlan = generatePlanFromDraft(draft);
    setState((prev) => ({
      ...prev,
      plans: [newPlan, ...prev.plans],
    }));
    setShowWizard(false);
    setActiveTab('plan');
    setSelectedPlanId(newPlan.id);
  };

  const handleSwapRecipe = (mealId: string, newRecipeId: string) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => ({
        ...p,
        meals: p.meals.map((m) => (m.id === mealId ? { ...m, recipeId: newRecipeId } : m)),
      })),
    }));
    setRecipeContext((ctx) =>
      ctx && ctx.meal.id === mealId
        ? { ...ctx, meal: { ...ctx.meal, recipeId: newRecipeId } }
        : ctx,
    );
  };

  const handleQuickSwapMeal = (meal: PlannedMeal, plan: MealPlan) => {
    const alts = getSwapAlternatives(meal, plan);
    if (alts.length > 0) {
      handleSwapRecipe(meal.id, alts[0].id);
    }
  };

  const handleToggleBought = (id: string) => {
    setState((prev) => {
      const exists = prev.boughtIngredientIds.includes(id);
      return {
        ...prev,
        boughtIngredientIds: exists
          ? prev.boughtIngredientIds.filter((x) => x !== id)
          : [...prev.boughtIngredientIds, id],
        alreadyHaveIds: prev.alreadyHaveIds.filter((x) => x !== id),
      };
    });
  };

  const handleToggleAlreadyHave = (id: string) => {
    setState((prev) => {
      const exists = prev.alreadyHaveIds.includes(id);
      return {
        ...prev,
        alreadyHaveIds: exists
          ? prev.alreadyHaveIds.filter((x) => x !== id)
          : [...prev.alreadyHaveIds, id],
        boughtIngredientIds: prev.boughtIngredientIds.filter((x) => x !== id),
      };
    });
  };

  const handleMarkAllBought = () => {
    setState((prev) => ({
      ...prev,
      boughtIngredientIds: groceryItems
        .filter((i) => !prev.alreadyHaveIds.includes(i.ingredientId))
        .map((i) => i.ingredientId),
    }));
  };

  const handleClearBought = () => {
    setState((prev) => ({ ...prev, boughtIngredientIds: [] }));
  };

  const handleToggleReminder = (reminderId: string) => {
    setState((prev) => {
      const current = prev.reminderStates[reminderId] ?? false;
      return {
        ...prev,
        reminderStates: {
          ...prev.reminderStates,
          [reminderId]: !current,
        },
      };
    });
  };

  const handleChangeCompareMode = (mode: PriceCompareMode) => {
    setState((prev) => ({ ...prev, compareMode: mode }));
  };

  const handleResetDemoData = () => {
    const fresh = mealPlanRepository.resetAll();
    setState(fresh);
    setSelectedPlanId(null);
    setActiveTab('home');
  };

  const activeRecipeReminderEnabled = recipeContext
    ? (state.reminderStates[`rem_${recipeContext.meal.id}`] ?? false)
    : false;

  return (
    <div className="min-h-dvh bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100">
      {/* Crisp Top Bar — single row, 3 zones */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Icon + Wordmark */}
          <button
            type="button"
            onClick={() => {
              setShowWizard(false);
              setSelectedPlanId(null);
              setActiveTab('home');
            }}
            className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em] text-[#0F172A] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BaskitLogo size="sm" />
            <span>Baskit</span>
          </button>

          {/* Zone 2: Desktop 3-tab navigation */}
          <nav aria-label="Desktop navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
            {([
              { id: 'home', label: 'Home' },
              { id: 'plan', label: 'Plan' },
              { id: 'groceries', label: 'Groceries' },
            ] as Array<{ id: AppTab; label: string }>).map((tab) => {
              const active = !showWizard && activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setShowWizard(false);
                    setActiveTab(tab.id);
                    if (tab.id !== 'plan') setSelectedPlanId(null);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#2563EB] text-slate-900 dark:text-slate-100 font-semibold'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single subtle preferences action */}
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Open preferences"
            className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12">
        {showWizard ? (
          <PlanWizard
            onCancel={() => setShowWizard(false)}
            onComplete={handleCompleteWizard}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            activePlans={activePlans}
            comparison={comparison}
            totalBudget={totalBudget}
            totalItemsCount={groceryItems.length}
            boughtItemsCount={boughtCount}
            nutrition={nutrition}
            today={selectedDay}
            onSelectDay={setSelectedDay}
            onGoToGroceries={() => setActiveTab('groceries')}
            onOpenNutritionSheet={() => setShowNutritionSheet(true)}
            onOpenRecipe={(meal, plan) => setRecipeContext({ meal, plan })}
            onStartNewPlan={() => setShowWizard(true)}
            onGoToPlanHub={() => {
              setSelectedPlanId(null);
              setActiveTab('plan');
            }}
          />
        ) : activeTab === 'plan' ? (
          <PlanHubView
            plans={state.plans}
            selectedPlanId={selectedPlanId}
            onSelectPlanId={setSelectedPlanId}
            onTogglePlanActive={handleTogglePlanActive}
            onStartNewPlan={() => setShowWizard(true)}
            onOpenExistingPlans={() => setShowSavedPlans(true)}
            onOpenPrepSchedule={() => setShowPrepSchedule(true)}
            onGoToGroceries={() => setActiveTab('groceries')}
            onOpenRecipe={(meal, plan) => setRecipeContext({ meal, plan })}
            onQuickSwapMeal={handleQuickSwapMeal}
            boughtIds={boughtIds}
          />
        ) : (
          <GroceriesView
            items={groceryItems}
            comparison={comparison}
            boughtIds={boughtIds}
            alreadyHaveIds={alreadyHaveIds}
            compareMode={state.compareMode}
            onChangeCompareMode={handleChangeCompareMode}
            onToggleBought={handleToggleBought}
            onToggleAlreadyHave={handleToggleAlreadyHave}
            onMarkAllBought={handleMarkAllBought}
            onClearBought={handleClearBought}
            onStartNewPlan={() => setShowWizard(true)}
          />
        )}
      </main>

      {/* Strictly 3-Tab Mobile Bottom Navigation Bar */}
      {!showWizard && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            if (tab !== 'plan') setSelectedPlanId(null);
          }}
          remainingGroceries={remainingCount}
        />
      )}

      {/* Sheets & Modals */}
      {recipeContext && (
        <RecipeSheet
          meal={recipeContext.meal}
          plan={recipeContext.plan}
          reminderEnabled={activeRecipeReminderEnabled}
          onClose={() => setRecipeContext(null)}
          onSwapRecipe={handleSwapRecipe}
          onToggleReminder={(mealId) => handleToggleReminder(`rem_${mealId}`)}
        />
      )}

      {showNutritionSheet && (
        <NutritionSheet
          nutrition={nutrition}
          onUpdateGoal={(goal) => setState((prev) => ({ ...prev, dailyCalorieGoal: goal }))}
          onClose={() => setShowNutritionSheet(false)}
        />
      )}

      {showPrepSchedule && (
        <PrepScheduleModal
          reminders={prepReminders}
          onToggleReminder={handleToggleReminder}
          onClose={() => setShowPrepSchedule(false)}
        />
      )}

      {showSavedPlans && (
        <SavedPlansModal
          plans={state.plans}
          onClose={() => setShowSavedPlans(false)}
          onActivatePlan={handleActivatePlan}
          onDuplicatePlan={handleDuplicatePlan}
          onDeletePlan={handleDeletePlan}
          onOpenPlan={(id) => {
            setSelectedPlanId(id);
            setActiveTab('plan');
          }}
        />
      )}

      {showSettings && (
        <PlayStoreGuideModal
          darkMode={state.darkMode}
          onToggleDarkMode={() => setState((prev) => ({ ...prev, darkMode: !prev.darkMode }))}
          onResetDemoData={handleResetDemoData}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
