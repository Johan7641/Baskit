import { INGREDIENT_MAP } from '../data/ingredients';
import { RECIPE_MAP, RECIPES } from '../data/recipes';
import { STORE_MAP, STORES } from '../data/stores';
import {
  ApplianceId,
  ConsolidatedGroceryItem,
  CuisineId,
  DAYS_OF_WEEK,
  DayOfWeek,
  DietType,
  GroceryCategory,
  MealPlan,
  MealSlot,
  NutritionSummary,
  PlannedMeal,
  PrepReminder,
  PrepTimeFilter,
  PriceCompareMode,
  Recipe,
  StoreBasketTotal,
  StoreComparisonSummary,
  StoreId,
  WizardDraft,
} from './types';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatQuantity(qty: number, baseUnit: 'g' | 'ml' | 'pcs'): string {
  if (baseUnit === 'g') {
    if (qty >= 1000) {
      const kg = qty / 1000;
      return `${Number.isInteger(kg) ? kg : kg.toFixed(1)} kg`;
    }
    return `${Math.round(qty)} g`;
  }
  if (baseUnit === 'ml') {
    if (qty >= 1000) {
      const l = qty / 1000;
      return `${Number.isInteger(l) ? l : l.toFixed(1)} L`;
    }
    return `${Math.round(qty)} ml`;
  }
  const rounded = Math.ceil(qty);
  return `${rounded} ${rounded === 1 ? 'pc' : 'pcs'}`;
}

export function getActivePlans(plans: MealPlan[]): MealPlan[] {
  return plans.filter((p) => p.isActive && !p.isArchived);
}

export function getPreferredStorePool(activePlans: MealPlan[]): StoreId[] {
  const set = new Set<StoreId>();
  for (const plan of activePlans) {
    for (const storeId of plan.preferredStores) {
      set.add(storeId);
    }
  }
  return set.size > 0 ? Array.from(set) : STORES.map((s) => s.id);
}

export function getCheapestStoreForPrices(
  storePrices: Record<StoreId, number>,
  allowedStores?: StoreId[],
): { storeId: StoreId; price: number } {
  const pool = allowedStores && allowedStores.length > 0 ? allowedStores : STORES.map((s) => s.id);
  let bestStore = pool[0];
  let bestPrice = storePrices[bestStore];
  for (const storeId of pool) {
    const p = storePrices[storeId];
    if (p < bestPrice) {
      bestPrice = p;
      bestStore = storeId;
    }
  }
  return { storeId: bestStore, price: bestPrice };
}

export function consolidateGroceries(
  plans: MealPlan[],
  mode: PriceCompareMode = PriceCompareMode.CheapestSplit,
  overrideStores?: StoreId[],
): ConsolidatedGroceryItem[] {
  const totals = new Map<
    string,
    {
      totalQty: number;
      usedInPlans: Set<string>;
      usedInMeals: Set<string>;
    }
  >();

  for (const plan of plans) {
    for (const meal of plan.meals) {
      const recipe = RECIPE_MAP[meal.recipeId];
      if (!recipe) continue;
      for (const ing of recipe.ingredients) {
        if (!INGREDIENT_MAP[ing.ingredientId]) continue;
        const entry = totals.get(ing.ingredientId) ?? {
          totalQty: 0,
          usedInPlans: new Set<string>(),
          usedInMeals: new Set<string>(),
        };
        entry.totalQty += ing.qtyPerPerson * meal.peopleCount;
        entry.usedInPlans.add(plan.name);
        entry.usedInMeals.add(recipe.name);
        totals.set(ing.ingredientId, entry);
      }
    }
  }

  const allStoreIds = STORES.map((s) => s.id);
  const preferredPool = overrideStores && overrideStores.length > 0 ? overrideStores : getPreferredStorePool(plans);

  // Build provisional items with full store price map
  const provisional: ConsolidatedGroceryItem[] = [];
  totals.forEach((entry, ingredientId) => {
    const cat = INGREDIENT_MAP[ingredientId];
    if (!cat) return;
    const packsNeeded = Math.max(1, Math.ceil(entry.totalQty / cat.referencePackQty));
    const storePrices = {} as Record<StoreId, number>;
    for (const storeId of allStoreIds) {
      storePrices[storeId] = cat.prices[storeId] * packsNeeded;
    }
    provisional.push({
      ingredientId,
      name: cat.name,
      category: cat.category,
      baseUnit: cat.baseUnit,
      totalQty: entry.totalQty,
      formattedQty: formatQuantity(entry.totalQty, cat.baseUnit),
      packsNeeded,
      referencePackLabel: `${packsNeeded} × ${cat.referencePackLabel}`,
      assignedStore: StoreId.DMart,
      estimatedPrice: 0,
      storePrices,
      usedInPlans: Array.from(entry.usedInPlans),
      usedInMeals: Array.from(entry.usedInMeals),
    });
  });

  // Determine single cheapest store if needed
  let singleBestStoreId: StoreId = StoreId.DMart;
  if (mode === PriceCompareMode.SingleStore && provisional.length > 0) {
    let bestTotal = Infinity;
    for (const storeId of allStoreIds) {
      const sum = provisional.reduce((acc, item) => acc + item.storePrices[storeId], 0);
      if (sum < bestTotal) {
        bestTotal = sum;
        singleBestStoreId = storeId;
      }
    }
  }

  for (const item of provisional) {
    if (mode === PriceCompareMode.SingleStore) {
      item.assignedStore = singleBestStoreId;
      item.estimatedPrice = item.storePrices[singleBestStoreId];
    } else if (mode === PriceCompareMode.PreferredOnly) {
      const best = getCheapestStoreForPrices(item.storePrices, preferredPool);
      item.assignedStore = best.storeId;
      item.estimatedPrice = best.price;
    } else {
      const best = getCheapestStoreForPrices(item.storePrices, allStoreIds);
      item.assignedStore = best.storeId;
      item.estimatedPrice = best.price;
    }
  }

  const categoryOrder: Record<GroceryCategory, number> = {
    [GroceryCategory.Produce]: 0,
    [GroceryCategory.Protein]: 1,
    [GroceryCategory.Grains]: 2,
    [GroceryCategory.Spices]: 3,
  };

  return provisional.sort((a, b) => {
    const catDiff = categoryOrder[a.category] - categoryOrder[b.category];
    if (catDiff !== 0) return catDiff;
    return a.name.localeCompare(b.name);
  });
}

export function computeStoreComparison(
  items: ConsolidatedGroceryItem[],
  mode: PriceCompareMode,
  preferredStores: StoreId[],
  excludedIds: Set<string> = new Set(),
): StoreComparisonSummary {
  const included = items.filter((i) => !excludedIds.has(i.ingredientId));
  const allStoreIds = STORES.map((s) => s.id);

  const allStoreTotals: StoreBasketTotal[] = allStoreIds
    .map((storeId) => ({
      storeId,
      storeName: STORE_MAP[storeId].name,
      totalPrice: included.reduce((sum, item) => sum + item.storePrices[storeId], 0),
      itemCount: included.length,
    }))
    .sort((a, b) => a.totalPrice - b.totalPrice);

  const singleBestStore = allStoreTotals[0] ?? {
    storeId: StoreId.DMart,
    storeName: 'DMart',
    totalPrice: 0,
    itemCount: 0,
  };
  const highestStoreTotal = allStoreTotals[allStoreTotals.length - 1]?.totalPrice ?? 0;

  let cheapestSplitTotal = 0;
  const activeSplitMap = new Map<StoreId, { itemCount: number; subtotal: number }>();

  for (const item of included) {
    const splitBest = getCheapestStoreForPrices(item.storePrices, allStoreIds);
    cheapestSplitTotal += splitBest.price;

    const assigned =
      mode === PriceCompareMode.SingleStore
        ? { storeId: singleBestStore.storeId, price: item.storePrices[singleBestStore.storeId] }
        : mode === PriceCompareMode.PreferredOnly
          ? getCheapestStoreForPrices(item.storePrices, preferredStores)
          : splitBest;

    const bucket = activeSplitMap.get(assigned.storeId) ?? { itemCount: 0, subtotal: 0 };
    bucket.itemCount += 1;
    bucket.subtotal += assigned.price;
    activeSplitMap.set(assigned.storeId, bucket);
  }

  const splitBreakdown = Array.from(activeSplitMap.entries())
    .map(([storeId, data]) => ({
      storeId,
      storeName: STORE_MAP[storeId].name,
      itemCount: data.itemCount,
      subtotal: data.subtotal,
    }))
    .sort((a, b) => b.subtotal - a.subtotal);

  const activeTotal =
    mode === PriceCompareMode.SingleStore
      ? singleBestStore.totalPrice
      : splitBreakdown.reduce((sum, b) => sum + b.subtotal, 0);

  return {
    mode,
    activeTotal,
    cheapestSplitTotal,
    singleBestStore,
    highestStoreTotal,
    savingsVsHighest: Math.max(0, highestStoreTotal - activeTotal),
    savingsVsSingleBest: Math.max(0, singleBestStore.totalPrice - cheapestSplitTotal),
    splitBreakdown,
    allStoreTotals,
  };
}

export function isDietCompatible(recipeDiet: DietType, planDiet: DietType): boolean {
  if (planDiet === DietType.NonVeg) return true;
  if (planDiet === DietType.EggVeg) {
    return recipeDiet === DietType.Veg || recipeDiet === DietType.Jain || recipeDiet === DietType.EggVeg;
  }
  if (planDiet === DietType.Veg) {
    return recipeDiet === DietType.Veg || recipeDiet === DietType.Jain;
  }
  return recipeDiet === DietType.Jain;
}

export function filterMatchingRecipes(params: {
  slot: MealSlot;
  diet: DietType;
  exclusions: string[];
  cuisine: CuisineId;
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
}): Recipe[] {
  const normalizedExclusions = params.exclusions
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const strict = RECIPES.filter((r) => {
    if (!r.slots.includes(params.slot)) return false;
    if (!isDietCompatible(r.diet, params.diet)) return false;
    if (params.cuisine !== CuisineId.All && r.cuisine !== params.cuisine) return false;
    if (params.appliances.length > 0 && !r.appliances.some((a) => params.appliances.includes(a))) {
      return false;
    }
    if (params.prepTime === PrepTimeFilter.Quick && r.prepMinutes > 12) return false;
    if (params.prepTime === PrepTimeFilter.Medium && r.prepMinutes > 30) return false;
    if (normalizedExclusions.length > 0) {
      const hay = [
        r.name.toLowerCase(),
        ...r.allergenTags.map((t) => t.toLowerCase()),
        ...r.ingredients.map((i) => INGREDIENT_MAP[i.ingredientId]?.name.toLowerCase() ?? ''),
      ].join(' ');
      if (normalizedExclusions.some((ex) => hay.includes(ex))) return false;
    }
    return true;
  });

  if (strict.length >= 2) return strict;

  // Relax cuisine & prep time strictly while preserving diet, exclusions, and appliances
  const medium = RECIPES.filter((r) => {
    if (!r.slots.includes(params.slot)) return false;
    if (!isDietCompatible(r.diet, params.diet)) return false;
    if (params.appliances.length > 0 && !r.appliances.some((a) => params.appliances.includes(a))) {
      return false;
    }
    if (normalizedExclusions.length > 0) {
      const hay = [
        r.name.toLowerCase(),
        ...r.allergenTags.map((t) => t.toLowerCase()),
        ...r.ingredients.map((i) => INGREDIENT_MAP[i.ingredientId]?.name.toLowerCase() ?? ''),
      ].join(' ');
      if (normalizedExclusions.some((ex) => hay.includes(ex))) return false;
    }
    return true;
  });

  if (medium.length > 0) return medium;

  // Last resort: diet + exclusions only
  return RECIPES.filter((r) => {
    if (!isDietCompatible(r.diet, params.diet)) return false;
    if (normalizedExclusions.length > 0) {
      const hay = r.allergenTags.join(' ').toLowerCase();
      if (normalizedExclusions.some((ex) => hay.includes(ex))) return false;
    }
    return true;
  });
}

export function generatePlanFromDraft(draft: WizardDraft, existingId?: string): MealPlan {
  const planId = existingId ?? `plan_${Date.now()}`;
  const exclusions = draft.exclusionsText
    .split(/[,;\n]+/)
    .map((s) => s.trim().replace(/^no\s+/i, ''))
    .filter(Boolean);

  const slots = draft.slots.length > 0 ? draft.slots : [MealSlot.Dinner];
  const days: DayOfWeek[] = draft.days.length > 0 ? draft.days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const appliances = draft.appliances.length > 0 ? draft.appliances : [ApplianceId.GasStove];

  const meals: PlannedMeal[] = [];
  const usedCounts = new Map<string, number>();

  for (const slot of slots) {
    const candidates = filterMatchingRecipes({
      slot,
      diet: draft.diet,
      exclusions,
      cuisine: draft.cuisine,
      appliances,
      prepTime: draft.prepTime,
    });

    // Sort candidates gently toward lower cost if budget is tight
    const estimatedPerMealBudget = draft.weeklyBudget / Math.max(1, days.length * slots.length * draft.peopleCount);
    const ranked = [...candidates].sort((a, b) => {
      const costA = estimateRecipePerPersonCost(a);
      const costB = estimateRecipePerPersonCost(b);
      if (estimatedPerMealBudget < 90) return costA - costB;
      return a.prepMinutes - b.prepMinutes;
    });

    for (const day of days) {
      // Pick least-used recipe for variety
      const pick = ranked.reduce((best, r) => {
        const cBest = usedCounts.get(best.id) ?? 0;
        const cR = usedCounts.get(r.id) ?? 0;
        return cR < cBest ? r : best;
      }, ranked[0] ?? RECIPES[0]);

      usedCounts.set(pick.id, (usedCounts.get(pick.id) ?? 0) + 1);
      const matchedAppliance = pick.appliances.find((a) => appliances.includes(a)) ?? pick.primaryAppliance;

      meals.push({
        id: `m_${planId}_${day}_${slot}`,
        planId,
        day,
        slot,
        recipeId: pick.id,
        peopleCount: draft.peopleCount,
        appliance: matchedAppliance,
      });
    }
  }

  const slotLabel =
    slots.length === 1
      ? `${slots[0].charAt(0).toUpperCase() + slots[0].slice(1)} Plan`
      : slots.length === 2
        ? `${slots.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' & ')}`
        : 'Full Week Plan';

  return {
    id: planId,
    name: draft.name.trim() || `${draft.peopleCount}-Person ${slotLabel}`,
    isActive: true,
    slots,
    peopleCount: draft.peopleCount,
    days,
    diet: draft.diet,
    exclusions,
    cuisine: draft.cuisine,
    appliances,
    prepTime: draft.prepTime,
    weeklyBudget: draft.weeklyBudget,
    preferredStores: draft.preferredStores.length > 0 ? draft.preferredStores : [StoreId.Blinkit, StoreId.DMart],
    meals,
    createdAt: new Date().toISOString(),
  };
}

export function estimateRecipePerPersonCost(recipe: Recipe): number {
  return recipe.ingredients.reduce((sum, ing) => {
    const item = INGREDIENT_MAP[ing.ingredientId];
    if (!item) return sum;
    const minPrice = Math.min(...Object.values(item.prices));
    const unitPrice = minPrice / item.referencePackQty;
    return sum + unitPrice * ing.qtyPerPerson;
  }, 0);
}

export function getSwapAlternatives(meal: PlannedMeal, plan: MealPlan): Recipe[] {
  const candidates = filterMatchingRecipes({
    slot: meal.slot,
    diet: plan.diet,
    exclusions: plan.exclusions,
    cuisine: CuisineId.All,
    appliances: plan.appliances,
    prepTime: PrepTimeFilter.Relaxed,
  });
  return candidates.filter((r) => r.id !== meal.recipeId).slice(0, 6);
}

export function getMergedNutritionSummary(
  activePlans: MealPlan[],
  dailyCalorieGoal: number,
): NutritionSummary {
  const dailyBreakdown = DAYS_OF_WEEK.map((day) => {
    let calories = 0;
    let proteinG = 0;
    let carbsG = 0;
    let fatsG = 0;
    const meals: NutritionSummary['dailyBreakdown'][number]['meals'] = [];

    for (const plan of activePlans) {
      for (const meal of plan.meals) {
        if (meal.day !== day) continue;
        const recipe = RECIPE_MAP[meal.recipeId];
        if (!recipe) continue;
        calories += recipe.caloriesPerServing;
        proteinG += recipe.proteinG;
        carbsG += recipe.carbsG;
        fatsG += recipe.fatsG;
        meals.push({
          slot: meal.slot,
          recipeName: recipe.name,
          calories: recipe.caloriesPerServing,
          planName: plan.name,
        });
      }
    }
    return { day, calories, proteinG, carbsG, fatsG, meals };
  });

  const activeDays = dailyBreakdown.filter((d) => d.calories > 0);
  const divisor = Math.max(1, activeDays.length);
  return {
    avgDailyCalories: Math.round(activeDays.reduce((s, d) => s + d.calories, 0) / divisor),
    dailyGoalCalories: dailyCalorieGoal,
    avgProteinG: Math.round(activeDays.reduce((s, d) => s + d.proteinG, 0) / divisor),
    avgCarbsG: Math.round(activeDays.reduce((s, d) => s + d.carbsG, 0) / divisor),
    avgFatsG: Math.round(activeDays.reduce((s, d) => s + d.fatsG, 0) / divisor),
    dailyBreakdown,
  };
}

export function buildPrepReminders(
  activePlans: MealPlan[],
  reminderStates: Record<string, boolean>,
): PrepReminder[] {
  const reminders: PrepReminder[] = [];
  const dayIndex: Record<DayOfWeek, number> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };
  const prevDay: Record<DayOfWeek, DayOfWeek> = {
    Mon: 'Sun',
    Tue: 'Mon',
    Wed: 'Tue',
    Thu: 'Wed',
    Fri: 'Thu',
    Sat: 'Fri',
    Sun: 'Sat',
  };

  for (const plan of activePlans) {
    for (const meal of plan.meals) {
      const recipe = RECIPE_MAP[meal.recipeId];
      if (!recipe) continue;
      const lead = recipe.prepLeadHours ?? 1;
      const isOvernight = lead >= 8;
      const reminderDay = isOvernight ? prevDay[meal.day] : meal.day;
      const timeLabel = isOvernight
        ? '8:30 PM'
        : meal.slot === MealSlot.Breakfast
          ? '7:00 AM'
          : meal.slot === MealSlot.Lunch
            ? '11:00 AM'
            : meal.slot === MealSlot.Snacks
              ? '4:15 PM'
              : '6:00 PM';

      const id = `rem_${meal.id}`;
      const sortBase = reminderDay === 'Sun' && meal.day === 'Mon' ? 0 : dayIndex[reminderDay];
      const sortHour = isOvernight ? 20.5 : meal.slot === MealSlot.Breakfast ? 7 : meal.slot === MealSlot.Lunch ? 11 : meal.slot === MealSlot.Snacks ? 16.25 : 18;

      reminders.push({
        id,
        mealId: meal.id,
        planId: plan.id,
        planName: plan.name,
        dayLabel: reminderDay,
        timeLabel,
        sortOrder: sortBase * 100 + sortHour,
        title: recipe.prepTip ?? `Prep ${recipe.name}`,
        recipeName: recipe.name,
        detail: `For ${meal.day} ${meal.slot.charAt(0).toUpperCase() + meal.slot.slice(1)} · ${meal.peopleCount} ${meal.peopleCount === 1 ? 'person' : 'people'}`,
        enabled: reminderStates[id] ?? Boolean(recipe.prepTip),
      });
    }
  }

  return reminders.sort((a, b) => a.sortOrder - b.sortOrder);
}

export function formatWhatsAppGroceryList(
  items: ConsolidatedGroceryItem[],
  alreadyHaveIds: Set<string>,
  boughtIds: Set<string>,
  comparison: StoreComparisonSummary,
): string {
  const remaining = items.filter((i) => !alreadyHaveIds.has(i.ingredientId) && !boughtIds.has(i.ingredientId));
  const lines: string[] = [
    `*Baskit Weekly Grocery List*`,
    `Estimated Total: ${formatINR(comparison.activeTotal)}`,
  ];
  if (comparison.savingsVsHighest > 0) {
    lines.push(`Savings vs highest store: ${formatINR(comparison.savingsVsHighest)}`);
  }
  lines.push('');

  const byStore = new Map<StoreId, ConsolidatedGroceryItem[]>();
  for (const item of remaining) {
    const arr = byStore.get(item.assignedStore) ?? [];
    arr.push(item);
    byStore.set(item.assignedStore, arr);
  }

  byStore.forEach((storeItems, storeId) => {
    lines.push(`*${STORE_MAP[storeId].name}*`);
    for (const item of storeItems) {
      lines.push(`☐ ${item.name} — ${item.formattedQty} (${formatINR(item.estimatedPrice)})`);
    }
    lines.push('');
  });

  if (alreadyHaveIds.size > 0) {
    lines.push(`_Skipped ${alreadyHaveIds.size} pantry items already at home._`);
  }
  return lines.join('\n').trim();
}

export function getActiveSummaryLabel(activePlans: MealPlan[]): string {
  if (activePlans.length === 0) return 'No active plans';
  const totalMeals = activePlans.reduce((s, p) => s + p.meals.length, 0);
  const maxPeople = Math.max(...activePlans.map((p) => p.peopleCount));
  return `${totalMeals} Meals · ${activePlans.length} ${activePlans.length === 1 ? 'Plan' : 'Plans'} · up to ${maxPeople} People`;
}
