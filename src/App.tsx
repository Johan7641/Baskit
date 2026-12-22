import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { livePriceSyncRepository } from './data/livePriceSync';
import { getDefaultState, mealPlanRepository } from './data/storage';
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
  calculatePackLeftoverCarryover,
  deductUsageFromPantry,
  formatCompactQty,
  removePantryStockEntry,
  updatePantryStockEntry,
} from './domain/pantryEngine';
import {
  ConsolidatedGroceryItem,
  DayOfWeek,
  LivePriceSnapshot,
  MealPlan,
  PantryStockItem,
  PersistedAppState,
  PlannedMeal,
  PriceCompareMode,
  StorageType,
  WizardDraft,
} from './domain/types';
import {
  User,
  auth,
  loadUserWorkspace,
  onAuthStateChanged,
  saveUserWorkspace,
  signInWithGoogle,
  signInWithPhonePassword,
  signOutUser,
  signUpWithPhonePassword,
  syncPantryStockDiff,
  upsertUserProfile,
} from './lib/firebase';
import { queueWelcomeEmail } from './services/emailService';
import { AuthModal } from './components/AuthModal';
import { AppTab, BottomNav } from './components/BottomNav';
import { BaskitLogo } from './components/BaskitLogo';
import { GroceriesView } from './components/GroceriesView';
import { HomeView } from './components/HomeView';
import { NutritionSheet } from './components/NutritionSheet';
import { PlanHubView } from './components/PlanHubView';
import { PlanWizard } from './components/PlanWizard';
import { PlayStoreGuideModal } from './components/PlayStoreGuideModal';
import { PlayStorePrompt } from './components/PlayStorePrompt';
import { PrepScheduleModal } from './components/PrepScheduleModal';
import { ProfileMenu, SyncState } from './components/ProfileMenu';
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
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [recipeContext, setRecipeContext] = useState<{ meal: PlannedMeal; plan: MealPlan } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 4200);
  }, []);

  // Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>('guest');
  const [authError, setAuthError] = useState<string | null>(null);
  const hydratedUidRef = useRef<string | null>(null);
  const lastSyncedPantryRef = useRef<PantryStockItem[]>([]);
  const stateRef = useRef<PersistedAppState>(state);
  stateRef.current = state;

  // Live Price Sync state (cached offline-first + manual refresh)
  const [liveSnapshot, setLiveSnapshot] = useState<LivePriceSnapshot | null>(() =>
    livePriceSyncRepository.getCachedSnapshot(),
  );
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false,
  );

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Persist to offline-first localStorage immediately
  useEffect(() => {
    mealPlanRepository.saveState(state);
  }, [state]);

  // Sync dark theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode]);

  // Watch Google Auth state and hydrate cloud workspace
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);

      if (!nextUser) {
        hydratedUidRef.current = null;
        setSyncState('guest');
        return;
      }

      setSyncState('loading');
      try {
        const profile = await upsertUserProfile(nextUser);

        // Queue welcome email exactly once for first-time Google sign-ins
        if (profile.authProvider === 'google' && !profile.welcomeEmailSent && nextUser.email) {
          const firstName =
            nextUser.displayName?.trim().split(/\s+/)[0] ||
            nextUser.email.split('@')[0] ||
            'Chef';
          void queueWelcomeEmail({
            uid: nextUser.uid,
            to: nextUser.email,
            firstName,
          });
        }

        const remote = await loadUserWorkspace(nextUser.uid);
        if (remote) {
          hydratedUidRef.current = nextUser.uid;
          lastSyncedPantryRef.current = remote.pantryStock;
          setState(remote);
          setSyncState('synced');
        } else {
          // Brand-new accounts start cleanly with empty plans & groceries
          const empty = getDefaultState(stateRef.current.darkMode);
          await saveUserWorkspace(nextUser.uid, empty);
          hydratedUidRef.current = nextUser.uid;
          lastSyncedPantryRef.current = [];
          setState(empty);
          setSyncState('synced');
        }
      } catch {
        setSyncState('error');
      }
    });
    return () => unsubscribe();
  }, []);

  // Debounced cloud sync whenever signed-in user updates local workspace or pantryStock
  useEffect(() => {
    if (!user || hydratedUidRef.current !== user.uid) return;
    setSyncState('saving');
    const timer = window.setTimeout(async () => {
      try {
        const prevPantry = lastSyncedPantryRef.current;
        const nextPantry = state.pantryStock;
        await Promise.all([
          saveUserWorkspace(user.uid, state),
          syncPantryStockDiff(user.uid, prevPantry, nextPantry),
        ]);
        lastSyncedPantryRef.current = nextPantry;
        setSyncState('synced');
      } catch {
        setSyncState('error');
      }
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [state, user]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    await signInWithGoogle();
  };

  const handlePhoneSignIn = async (countryCode: string, phone: string, password: string) => {
    setAuthError(null);
    await signInWithPhonePassword(countryCode, phone, password);
  };

  const handlePhoneSignUp = async (
    countryCode: string,
    phone: string,
    password: string,
    displayName: string,
  ) => {
    setAuthError(null);
    await signUpWithPhonePassword(countryCode, phone, password, displayName);
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOutUser();
      // Immediately clear user session state so Home, Plan, and Groceries revert to empty states
      hydratedUidRef.current = null;
      const clean = getDefaultState(stateRef.current.darkMode);
      mealPlanRepository.clearState();
      setState(clean);
      setSelectedPlanId(null);
      setRecipeContext(null);
      setShowWizard(false);
      setActiveTab('home');
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    }
  };

  const activePlans = useMemo(() => getActivePlans(state.plans), [state.plans]);
  const preferredPool = useMemo(() => getPreferredStorePool(activePlans), [activePlans]);
  const boughtIds = useMemo(() => new Set(state.boughtIngredientIds), [state.boughtIngredientIds]);
  const alreadyHaveIds = useMemo(() => new Set(state.alreadyHaveIds), [state.alreadyHaveIds]);

  const groceryItems = useMemo(
    () =>
      consolidateGroceries(
        activePlans,
        state.compareMode,
        preferredPool,
        liveSnapshot,
        state.pantryStock,
        state.pantryOverrides,
      ),
    [activePlans, state.compareMode, preferredPool, liveSnapshot, state.pantryStock, state.pantryOverrides],
  );

  const handleRefreshPrices = useCallback(async () => {
    if (isRefreshingPrices) return;
    const ids = Array.from(new Set(groceryItems.map((i) => i.ingredientId)));
    if (ids.length === 0) return;
    setIsRefreshingPrices(true);
    try {
      const fresh = await livePriceSyncRepository.fetchLatestPrices(ids);
      setLiveSnapshot(fresh);
    } finally {
      setIsRefreshingPrices(false);
    }
  }, [groceryItems, isRefreshingPrices]);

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
  const { pantryExcludedCount, pantrySavedINR } = useMemo(() => {
    let count = 0;
    let saved = 0;
    for (const item of groceryItems) {
      const manual = alreadyHaveIds.has(item.ingredientId);
      const pm = item.pantryMatch;
      const autoSavings =
        pm && pm.overrideMode !== 'buy_fresh' ? pm.estimatedSavingsINR : 0;
      const isAutoCovered =
        Boolean(pm) && item.netQtyToBuy <= 0 && pm!.overrideMode !== 'buy_fresh';
      if (manual || isAutoCovered) {
        count += 1;
        saved += manual ? item.fullPriceWithoutPantry : autoSavings;
      } else if (autoSavings > 0) {
        count += 1;
        saved += autoSavings;
      }
    }
    return { pantryExcludedCount: count, pantrySavedINR: saved };
  }, [groceryItems, alreadyHaveIds]);

  const remainingCount = useMemo(
    () =>
      groceryItems.filter(
        (i) =>
          !boughtIds.has(i.ingredientId) &&
          !alreadyHaveIds.has(i.ingredientId) &&
          !(i.pantryMatch && i.netQtyToBuy <= 0 && i.pantryMatch.overrideMode !== 'buy_fresh'),
      ).length,
    [groceryItems, boughtIds, alreadyHaveIds],
  );
  const nextPrepReminder = useMemo(
    () => prepReminders.find((r) => r.enabled) ?? prepReminders[0] ?? null,
    [prepReminders],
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
    const target = stateRef.current.plans.find((p) => p.id === planId);
    setState((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== planId),
    }));
    if (selectedPlanId === planId) setSelectedPlanId(null);
    if (target) {
      showToast(`Deleted "${target.name}"`);
    }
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
    const matchedItem = groceryItems.find((i) => i.ingredientId === id);
    const wasBought = stateRef.current.boughtIngredientIds.includes(id);
    let carryoverToast: string | null = null;

    setState((prev) => {
      const exists = prev.boughtIngredientIds.includes(id);
      let nextPantry = prev.pantryStock;

      // Automatically save leftover pack surplus to Home Pantry when checked as Bought
      if (!exists && matchedItem && matchedItem.netQtyToBuy > 0) {
        const res = calculatePackLeftoverCarryover(matchedItem, prev.pantryStock);
        nextPantry = res.updatedStock;
        carryoverToast = res.toastMessage;
      }

      return {
        ...prev,
        pantryStock: nextPantry,
        boughtIngredientIds: exists
          ? prev.boughtIngredientIds.filter((x) => x !== id)
          : [...prev.boughtIngredientIds, id],
        alreadyHaveIds: prev.alreadyHaveIds.filter((x) => x !== id),
      };
    });

    if (!wasBought && carryoverToast) {
      showToast(carryoverToast);
    }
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

  const handleSetPantryOverride = (ingredientId: string, mode: 'buy_fresh' | 'use_home' | null) => {
    setState((prev) => {
      const next = { ...prev.pantryOverrides };
      if (mode === null) {
        delete next[ingredientId];
      } else {
        next[ingredientId] = mode;
      }
      return { ...prev, pantryOverrides: next };
    });
  };

  const handleUpdatePantryStock = (
    stockId: string,
    patch: { quantityRemaining?: number; storageType?: StorageType },
  ) => {
    setState((prev) => ({
      ...prev,
      pantryStock: updatePantryStockEntry(prev.pantryStock, stockId, patch),
    }));
    showToast(
      patch.storageType === 'Freezer'
        ? 'Moved to Freezer — shelf life extended automatically'
        : 'Updated Home Pantry stock',
    );
  };

  const handleRemovePantryStock = (stockId: string) => {
    setState((prev) => ({
      ...prev,
      pantryStock: removePantryStockEntry(prev.pantryStock, stockId),
    }));
    showToast('Cleared item from Home Pantry');
  };

  const handleConfirmUseHomeStock = (item: ConsolidatedGroceryItem) => {
    setState((prev) => {
      const nextPantry = deductUsageFromPantry(
        prev.pantryStock,
        item.ingredientId,
        item.totalQty,
        item.baseUnit,
      );
      return {
        ...prev,
        pantryStock: nextPantry,
        boughtIngredientIds: prev.boughtIngredientIds.includes(item.ingredientId)
          ? prev.boughtIngredientIds
          : [...prev.boughtIngredientIds, item.ingredientId],
      };
    });
    showToast(
      `Deducted ${formatCompactQty(item.totalQty, item.baseUnit)} ${item.name} from Home Pantry`,
    );
  };

  const handleMarkAllBought = () => {
    let savedSurplusCount = 0;
    setState((prev) => {
      let nextPantry = prev.pantryStock;
      const toBuyIds: string[] = [];
      for (const item of groceryItems) {
        if (prev.alreadyHaveIds.includes(item.ingredientId)) continue;
        toBuyIds.push(item.ingredientId);
        if (!prev.boughtIngredientIds.includes(item.ingredientId) && item.netQtyToBuy > 0) {
          const res = calculatePackLeftoverCarryover(item, nextPantry);
          if (res.savedItem) savedSurplusCount += 1;
          nextPantry = res.updatedStock;
        }
      }
      return {
        ...prev,
        pantryStock: nextPantry,
        boughtIngredientIds: toBuyIds,
      };
    });
    if (savedSurplusCount > 0) {
      showToast(
        `Saved ${savedSurplusCount} leftover ${savedSurplusCount === 1 ? 'item' : 'items'} to Home Pantry`,
      );
    }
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Icon + Wordmark */}
          <button
            type="button"
            onClick={() => {
              setShowWizard(false);
              setSelectedPlanId(null);
              setRecipeContext(null);
              setShowNutritionSheet(false);
              setShowPrepSchedule(false);
              setShowSavedPlans(false);
              setShowSettings(false);
              setActiveTab('home');
            }}
            className="inline-flex items-center gap-2 text-lg font-bold tracking-[-0.03em] text-[#0F172A] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BaskitLogo size="sm" />
            <span>Baskit</span>
          </button>

          {/* Zone 2: Desktop 3-tab navigation */}
          <nav aria-label="Desktop navigation" className="hidden md:flex items-center gap-8 text-sm font-medium">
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
                    setRecipeContext(null);
                    setShowNutritionSheet(false);
                    setShowPrepSchedule(false);
                    setShowSavedPlans(false);
                    setShowSettings(false);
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

          {/* Zone 3: Top-right Profile & Account menu */}
          <ProfileMenu
            user={user}
            authReady={authReady}
            syncState={syncState}
            authError={authError}
            onOpenAuthModal={() => setShowAuthModal(true)}
            onSignOut={handleSignOut}
            onOpenPreferences={() => setShowSettings(true)}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-14">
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
            pantryExcludedCount={pantryExcludedCount}
            pantrySavedINR={pantrySavedINR}
            nextPrepReminder={nextPrepReminder}
            nutrition={nutrition}
            today={selectedDay}
            onSelectDay={setSelectedDay}
            onGoToGroceries={() => setActiveTab('groceries')}
            onOpenNutritionSheet={() => setShowNutritionSheet(true)}
            onOpenPrepSchedule={() => setShowPrepSchedule(true)}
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
            onDeletePlan={handleDeletePlan}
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
            pantryStock={state.pantryStock}
            compareMode={state.compareMode}
            priceSnapshotSource={isOffline ? 'offline_estimate' : (liveSnapshot?.source ?? 'offline_estimate')}
            lastSyncedAt={liveSnapshot?.syncedAt ?? null}
            isRefreshingPrices={isRefreshingPrices}
            onRefreshPrices={() => void handleRefreshPrices()}
            onChangeCompareMode={handleChangeCompareMode}
            onToggleBought={handleToggleBought}
            onToggleAlreadyHave={handleToggleAlreadyHave}
            onSetPantryOverride={handleSetPantryOverride}
            onUpdatePantryStock={handleUpdatePantryStock}
            onRemovePantryStock={handleRemovePantryStock}
            onConfirmUseHomeStock={handleConfirmUseHomeStock}
            onMarkAllBought={handleMarkAllBought}
            onClearBought={handleClearBought}
            onStartNewPlan={() => setShowWizard(true)}
          />
        )}
      </main>

      {/* Mobile-only dismissible Play Store prompt */}
      <PlayStorePrompt />

      {/* Strictly 3-Tab Mobile Bottom Navigation Bar */}
      {!showWizard && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setRecipeContext(null);
            setShowNutritionSheet(false);
            setShowPrepSchedule(false);
            setShowSavedPlans(false);
            setShowSettings(false);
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

      {showAuthModal && (
        <AuthModal
          authReady={authReady}
          onClose={() => setShowAuthModal(false)}
          onGoogleSignIn={handleGoogleSignIn}
          onPhoneSignIn={handlePhoneSignIn}
          onPhoneSignUp={handlePhoneSignUp}
        />
      )}

      {/* Subtle leftover carryover toast banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] sm:max-w-md px-4 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs sm:text-sm font-medium shadow-lg border border-slate-800 dark:border-slate-200 flex items-center gap-2.5"
        >
          <span className="w-2 h-2 rounded-full bg-[#16A34A] shrink-0" aria-hidden="true" />
          <span className="leading-snug">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
