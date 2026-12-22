import { getMatchedProductMeta } from '../data/livePriceSync';
import { INGREDIENT_MAP } from '../data/ingredients';
import { RECIPE_MAP, RECIPES } from '../data/recipes';
import { STORE_MAP, STORES } from '../data/stores';
import {
  computePantryMatch,
  getCandidatePackQty,
} from './pantryEngine';
import {
  ApplianceId,
  ConsolidatedGroceryItem,
  CuisineId,
  DAYS_OF_WEEK,
  DayOfWeek,
  DietType,
  GroceryCategory,
  LivePriceSnapshot,
  MealPlan,
  MealSlot,
  NutritionSummary,
  PantryStockItem,
  PlannedMeal,
  PrepReminder,
  PrepTimeFilter,
  PriceCompareMode,
  Recipe,
  StockStatus,
  StoreBasketTotal,
  StoreComparisonSummary,
  StoreId,
  StoreQuoteSummary,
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

export function formatPricePerUnit(
  pricePerPack: number,
  packQty: number,
  baseUnit: 'g' | 'ml' | 'pcs',
): string {
  if (packQty <= 0) return `${formatINR(pricePerPack)}/pack`;
  if (baseUnit === 'g') {
    const perKg = (pricePerPack / packQty) * 1000;
    return `${formatINR(perKg)}/kg`;
  }
  if (baseUnit === 'ml') {
    const perL = (pricePerPack / packQty) * 1000;
    return `${formatINR(perL)}/L`;
  }
  const perPc = pricePerPack / packQty;
  return `${formatINR(perPc)}/pc`;
}

export function formatFreshnessLabel(
  isoTimestamp: string | null,
  isEstimated: boolean,
  nowMs: number = Date.now(),
): string {
  if (isEstimated || !isoTimestamp) return 'Estimated';
  const parsed = Date.parse(isoTimestamp);
  if (!Number.isFinite(parsed)) return 'Estimated';
  const diffMin = Math.max(0, Math.floor((nowMs - parsed) / 60000));
  if (diffMin < 1) return 'Updated just now';
  if (diffMin < 60) return `Updated ${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Updated ${diffHr} hr ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `Updated ${diffDay}d ago`;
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
  storeQuotes?: Record<StoreId, StoreQuoteSummary>,
): { storeId: StoreId; price: number; fallbackFromStore?: StoreId } {
  const pool = allowedStores && allowedStores.length > 0 ? allowedStores : STORES.map((s) => s.id);
  // First find the absolute cheapest store (even if out of stock) to report fallback cleanly
  let rawBestStore = pool[0];
  let rawBestPrice = storePrices[rawBestStore];
  for (const storeId of pool) {
    const p = storePrices[storeId];
    if (p < rawBestPrice) {
      rawBestPrice = p;
      rawBestStore = storeId;
    }
  }

  if (!storeQuotes) {
    return { storeId: rawBestStore, price: rawBestPrice };
  }

  const inStockPool = pool.filter(
    (storeId) => storeQuotes[storeId]?.stockStatus !== StockStatus.OutOfStock,
  );
  if (inStockPool.length === 0) {
    return { storeId: rawBestStore, price: rawBestPrice };
  }

  let bestStore = inStockPool[0];
  let bestPrice = storePrices[bestStore];
  for (const storeId of inStockPool) {
    const p = storePrices[storeId];
    if (p < bestPrice) {
      bestPrice = p;
      bestStore = storeId;
    }
  }

  const fellBack =
    storeQuotes[rawBestStore]?.stockStatus === StockStatus.OutOfStock && bestStore !== rawBestStore;

  return {
    storeId: bestStore,
    price: bestPrice,
    fallbackFromStore: fellBack ? rawBestStore : undefined,
  };
}

export function consolidateGroceries(
  plans: MealPlan[],
  mode: PriceCompareMode = PriceCompareMode.CheapestSplit,
  overrideStores?: StoreId[],
  liveSnapshot?: LivePriceSnapshot | null,
  pantryStock: PantryStockItem[] = [],
  pantryOverrides: Record<string, 'buy_fresh' | 'use_home'> = {},
  nowISO?: string,
): ConsolidatedGroceryItem[] {
  const totals = new Map<
    string,
    {
      totalQty: number;
      usedInPlans: Set<string>;
      usedInPlanIds: Set<string>;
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
          usedInPlanIds: new Set<string>(),
          usedInMeals: new Set<string>(),
        };
        entry.totalQty += ing.qtyPerPerson * meal.peopleCount;
        entry.usedInPlans.add(plan.name);
        entry.usedInPlanIds.add(plan.id);
        entry.usedInMeals.add(recipe.name);
        totals.set(ing.ingredientId, entry);
      }
    }
  }

  const allStoreIds = STORES.map((s) => s.id);
  const preferredPool = overrideStores && overrideStores.length > 0 ? overrideStores : getPreferredStorePool(plans);

  // Build provisional items with exact purchasable pack prices & store availability
  const provisional: ConsolidatedGroceryItem[] = [];
  totals.forEach((entry, ingredientId) => {
    const cat = INGREDIENT_MAP[ingredientId];
    if (!cat) return;
    const sku = getMatchedProductMeta(ingredientId);
    const liveQuotesForItem = liveSnapshot?.quotes?.[ingredientId];

    // First compute full baseline store quotes (without pantry deduction) so savings are exact
    const fullStorePrices = {} as Record<StoreId, number>;
    for (const storeId of allStoreIds) {
      const q = liveQuotesForItem?.[storeId];
      const basePackQty = q?.packQty && q.packQty > 0 ? q.packQty : sku.packQty;
      const ratio = basePackQty / cat.referencePackQty;
      const fallbackPackPrice = Math.max(5, Math.round(cat.prices[storeId] * ratio));
      const basePricePerPack = q?.pricePerPack && q.pricePerPack > 0 ? q.pricePerPack : fallbackPackPrice;
      const fullPacks = Math.max(1, Math.ceil(entry.totalQty / basePackQty));
      fullStorePrices[storeId] = basePricePerPack * fullPacks;
    }

    const bestFull = getCheapestStoreForPrices(
      fullStorePrices,
      mode === PriceCompareMode.PreferredOnly ? preferredPool : allStoreIds,
    );

    const pantryMatch = computePantryMatch({
      ingredientId,
      requiredQtyBase: entry.totalQty,
      baseUnit: cat.baseUnit,
      fullPriceWithoutPantry: bestFull.price,
      pantryStock,
      overrideMode: pantryOverrides[ingredientId],
      nowISO,
    });

    const isBuyFreshOverride = pantryMatch?.overrideMode === 'buy_fresh';
    const isUsingExpiringHome =
      pantryMatch?.status === 'expiring_soon' && pantryMatch.overrideMode === 'use_home';
    const appliesPantryDeduction =
      pantryMatch &&
      !isBuyFreshOverride &&
      (pantryMatch.status === 'covered_fresh' ||
        pantryMatch.status === 'partial_fresh' ||
        isUsingExpiringHome);

    const netQtyToBuy = appliesPantryDeduction ? pantryMatch.shortfallQtyBase : entry.totalQty;
    const isFullyCoveredByPantry = Boolean(appliesPantryDeduction && netQtyToBuy <= 0);

    const storePrices = {} as Record<StoreId, number>;
    const storeQuotes = {} as Record<StoreId, StoreQuoteSummary>;

    for (const storeId of allStoreIds) {
      const q = liveQuotesForItem?.[storeId];
      const basePackQty = q?.packQty && q.packQty > 0 ? q.packQty : sku.packQty;
      const basePackLabel = q?.packSizeLabel ?? sku.packSizeLabel;
      const matchedProductName = q?.matchedProductName ?? sku.name;
      const baseRatio = basePackQty / cat.referencePackQty;
      const fallbackBasePackPrice = Math.max(5, Math.round(cat.prices[storeId] * baseRatio));
      const basePricePerPack =
        q?.pricePerPack && q.pricePerPack > 0 ? q.pricePerPack : fallbackBasePackPrice;

      // For shortfall orders, pick the smallest purchasable pack size when smaller pack fits
      const chosen = isFullyCoveredByPantry
        ? { packQty: basePackQty, packSizeLabel: basePackLabel, packsNeeded: 0 }
        : appliesPantryDeduction && netQtyToBuy < entry.totalQty
          ? getCandidatePackQty(netQtyToBuy, basePackQty, basePackLabel, cat.baseUnit)
          : {
              packQty: basePackQty,
              packSizeLabel: basePackLabel,
              packsNeeded: Math.max(1, Math.ceil(netQtyToBuy / basePackQty)),
            };

      const pricePerPack =
        chosen.packQty === basePackQty
          ? basePricePerPack
          : Math.max(5, Math.round(basePricePerPack * (chosen.packQty / basePackQty)));

      const totalPrice = isFullyCoveredByPantry ? 0 : pricePerPack * chosen.packsNeeded;
      const stockStatus = q?.stockStatus ?? StockStatus.InStock;
      const lastUpdatedAt = q?.lastUpdatedAt ?? liveSnapshot?.syncedAt ?? null;
      const isEstimated = q ? q.isEstimated : true;

      storePrices[storeId] = totalPrice;
      storeQuotes[storeId] = {
        matchedProductName,
        packSizeLabel: chosen.packSizeLabel,
        packQty: chosen.packQty,
        packsNeeded: chosen.packsNeeded,
        pricePerPack,
        totalPrice,
        pricePerUnitLabel: formatPricePerUnit(pricePerPack, chosen.packQty, cat.baseUnit),
        stockStatus,
        lastUpdatedAt,
        isEstimated,
      };
    }

    const defaultQuote = storeQuotes[StoreId.DMart];
    provisional.push({
      ingredientId,
      name: cat.name,
      category: cat.category,
      baseUnit: cat.baseUnit,
      totalQty: entry.totalQty,
      netQtyToBuy,
      formattedQty: formatQuantity(entry.totalQty, cat.baseUnit),
      packsNeeded: defaultQuote.packsNeeded,
      referencePackLabel: isFullyCoveredByPantry
        ? '0 packs (at home)'
        : `${defaultQuote.packsNeeded} × ${defaultQuote.packSizeLabel}`,
      matchedProductName: defaultQuote.matchedProductName,
      packQty: defaultQuote.packQty,
      pricePerPack: defaultQuote.pricePerPack,
      pricePerUnitLabel: defaultQuote.pricePerUnitLabel,
      stockStatus: defaultQuote.stockStatus,
      lastUpdatedAt: defaultQuote.lastUpdatedAt,
      isEstimated: defaultQuote.isEstimated,
      assignedStore: StoreId.DMart,
      estimatedPrice: defaultQuote.totalPrice,
      fullPriceWithoutPantry: bestFull.price,
      storePrices,
      storeQuotes,
      usedInPlans: Array.from(entry.usedInPlans),
      usedInPlanIds: Array.from(entry.usedInPlanIds),
      usedInMeals: Array.from(entry.usedInMeals),
      pantryMatch,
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
    let assignedStore = singleBestStoreId;
    let fallbackFromStore: StoreId | undefined;
    if (mode === PriceCompareMode.PreferredOnly) {
      const best = getCheapestStoreForPrices(item.storePrices, preferredPool, item.storeQuotes);
      assignedStore = best.storeId;
      fallbackFromStore = best.fallbackFromStore;
    } else if (mode === PriceCompareMode.CheapestSplit) {
      const best = getCheapestStoreForPrices(item.storePrices, allStoreIds, item.storeQuotes);
      assignedStore = best.storeId;
      fallbackFromStore = best.fallbackFromStore;
    }
    const q = item.storeQuotes[assignedStore];
    const isCovered = item.netQtyToBuy <= 0;
    item.assignedStore = assignedStore;
    item.fallbackFromStore = fallbackFromStore;
    item.estimatedPrice = q.totalPrice;
    item.packsNeeded = q.packsNeeded;
    item.packQty = q.packQty;
    item.pricePerPack = q.pricePerPack;
    item.pricePerUnitLabel = q.pricePerUnitLabel;
    item.matchedProductName = q.matchedProductName;
    item.referencePackLabel = isCovered
      ? '0 packs (at home)'
      : `${q.packsNeeded} × ${q.packSizeLabel}`;
    item.stockStatus = q.stockStatus;
    item.lastUpdatedAt = q.lastUpdatedAt;
    item.isEstimated = q.isEstimated;

    // Update exact savings based on real pack-size price delta vs full price
    if (item.pantryMatch && item.pantryMatch.overrideMode !== 'buy_fresh') {
      const realDelta = Math.max(0, item.fullPriceWithoutPantry - q.totalPrice);
      const allowsSavings =
        item.pantryMatch.status === 'covered_fresh' ||
        item.pantryMatch.status === 'partial_fresh' ||
        (item.pantryMatch.status === 'expiring_soon' && item.pantryMatch.overrideMode === 'use_home');
      if (allowsSavings) {
        item.pantryMatch.estimatedSavingsINR = realDelta;
      }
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
  const included = items.filter((i) => !excludedIds.has(i.ingredientId) && i.netQtyToBuy > 0);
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
    const splitBest = getCheapestStoreForPrices(item.storePrices, allStoreIds, item.storeQuotes);
    cheapestSplitTotal += splitBest.price;

    const assigned =
      mode === PriceCompareMode.SingleStore
        ? { storeId: singleBestStore.storeId, price: item.storePrices[singleBestStore.storeId] }
        : mode === PriceCompareMode.PreferredOnly
          ? getCheapestStoreForPrices(item.storePrices, preferredStores, item.storeQuotes)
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
  cuisines?: CuisineId[];
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
}): Recipe[] {
  const normalizedExclusions = params.exclusions
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const selectedCuisines =
    params.cuisines && params.cuisines.length > 0 ? params.cuisines : [params.cuisine];
  const allowAllCuisines =
    selectedCuisines.length === 0 || selectedCuisines.includes(CuisineId.All);

  const strict = RECIPES.filter((r) => {
    if (!r.slots.includes(params.slot)) return false;
    if (!isDietCompatible(r.diet, params.diet)) return false;
    if (!allowAllCuisines && !selectedCuisines.includes(r.cuisine)) return false;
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

  // Relax prep time first while keeping selected cuisines when possible
  const sameCuisineRelaxed = RECIPES.filter((r) => {
    if (!r.slots.includes(params.slot)) return false;
    if (!isDietCompatible(r.diet, params.diet)) return false;
    if (!allowAllCuisines && !selectedCuisines.includes(r.cuisine)) return false;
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
  if (sameCuisineRelaxed.length >= 2) return sameCuisineRelaxed;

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
  const selectedCuisines =
    draft.cuisines && draft.cuisines.length > 0 ? draft.cuisines : [draft.cuisine];
  const primaryCuisine = selectedCuisines.includes(CuisineId.All)
    ? CuisineId.All
    : (selectedCuisines[0] ?? CuisineId.All);

  const meals: PlannedMeal[] = [];
  const usedCounts = new Map<string, number>();

  for (const slot of slots) {
    const candidates = filterMatchingRecipes({
      slot,
      diet: draft.diet,
      exclusions,
      cuisine: primaryCuisine,
      cuisines: selectedCuisines,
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
    cuisine: primaryCuisine,
    cuisines: selectedCuisines,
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
      lines.push(`☐ ${item.matchedProductName} — ${item.referencePackLabel} (${formatINR(item.estimatedPrice)})`);
    }
    lines.push('');
  });

  if (alreadyHaveIds.size > 0) {
    lines.push(`_Skipped ${alreadyHaveIds.size} pantry items already at home._`);
  }
  return lines.join('\n').trim();
}

export function formatStoreGroceryList(
  storeId: StoreId,
  items: ConsolidatedGroceryItem[],
  alreadyHaveIds: Set<string>,
  boughtIds: Set<string>,
): string {
  const storeName = STORE_MAP[storeId].name;
  const remaining = items.filter(
    (i) => i.assignedStore === storeId && !alreadyHaveIds.has(i.ingredientId) && !boughtIds.has(i.ingredientId),
  );
  const subtotal = remaining.reduce((sum, item) => sum + item.estimatedPrice, 0);
  const lines: string[] = [
    `${storeName} Shopping List (${remaining.length} items · ~${formatINR(subtotal)})`,
  ];
  for (const item of remaining) {
    lines.push(`- ${item.matchedProductName} (${item.referencePackLabel}) — ${formatINR(item.estimatedPrice)}`);
  }
  return lines.join('\n').trim();
}

export function getActiveSummaryLabel(activePlans: MealPlan[]): string {
  if (activePlans.length === 0) return 'No active plans';
  const totalMeals = activePlans.reduce((s, p) => s + p.meals.length, 0);
  const maxPeople = Math.max(...activePlans.map((p) => p.peopleCount));
  return `${totalMeals} Meals · ${activePlans.length} ${activePlans.length === 1 ? 'Plan' : 'Plans'} · up to ${maxPeople} People`;
}
