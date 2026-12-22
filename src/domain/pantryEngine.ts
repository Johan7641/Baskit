import { INGREDIENT_MAP } from '../data/ingredients';
import { getIngredientShelfLife, getShelfLifeDaysForStorage } from '../data/shelfLife';
import {
  ConsolidatedGroceryItem,
  PantryItemMatch,
  PantryStockItem,
  PantryStockUnit,
  StorageType,
} from './types';

export function toISODate(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const base = parseISODateUTC(isoDate);
  base.setUTCDate(base.getUTCDate() + Math.round(days));
  return toISODate(base);
}

export function parseISODateUTC(isoDate: string): Date {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(Date.UTC(y, m - 1, d));
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseISODateUTC(fromISO).getTime();
  const b = parseISODateUTC(toISO).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function toBaseQty(quantity: number, unit: PantryStockUnit): number {
  if (unit === 'kg' || unit === 'L') return quantity * 1000;
  return quantity;
}

export function fromBaseQtyToStockUnit(
  qtyBase: number,
  baseUnit: 'g' | 'ml' | 'pcs',
): { quantity: number; unit: PantryStockUnit } {
  if (baseUnit === 'g') {
    return { quantity: Math.max(0, Math.round(qtyBase)), unit: 'g' };
  }
  if (baseUnit === 'ml') {
    return { quantity: Math.max(0, Math.round(qtyBase)), unit: 'ml' };
  }
  return { quantity: Math.max(0, Math.round(qtyBase * 10) / 10), unit: 'pcs' };
}

export function formatCompactQty(qtyBase: number, baseUnit: 'g' | 'ml' | 'pcs'): string {
  if (baseUnit === 'g') {
    if (qtyBase >= 1000) {
      const kg = qtyBase / 1000;
      return `${Number.isInteger(kg) ? kg : kg.toFixed(1)}kg`;
    }
    return `${Math.round(qtyBase)}g`;
  }
  if (baseUnit === 'ml') {
    if (qtyBase >= 1000) {
      const l = qtyBase / 1000;
      return `${Number.isInteger(l) ? l : l.toFixed(1)}L`;
    }
    return `${Math.round(qtyBase)}ml`;
  }
  const n = Math.ceil(qtyBase);
  return `${n} ${n === 1 ? 'pc' : 'pcs'}`;
}

export function formatStockItemQty(item: PantryStockItem): string {
  const baseUnit: 'g' | 'ml' | 'pcs' =
    item.unit === 'kg' || item.unit === 'g'
      ? 'g'
      : item.unit === 'L' || item.unit === 'ml'
        ? 'ml'
        : 'pcs';
  return formatCompactQty(toBaseQty(item.quantityRemaining, item.unit), baseUnit);
}

/**
 * Returns realistic Indian quick-commerce/supermarket pack options smaller than or equal
 * to the catalog's default referencePackQty so shortfalls buy the smallest practical pack
 * (e.g. 150g shortfall matches a 250g pack instead of a 500g pack).
 */
export function getCandidatePackQty(
  shortfallQtyBase: number,
  defaultPackQty: number,
  defaultPackLabel: string,
  baseUnit: 'g' | 'ml' | 'pcs',
): { packQty: number; packSizeLabel: string; packsNeeded: number } {
  if (shortfallQtyBase <= 0) {
    return { packQty: defaultPackQty, packSizeLabel: defaultPackLabel, packsNeeded: 0 };
  }

  let options: number[] = [defaultPackQty];
  if (baseUnit === 'g') {
    if (defaultPackQty >= 1000) options = [250, 500, defaultPackQty];
    else if (defaultPackQty >= 500) options = [250, defaultPackQty];
    else if (defaultPackQty >= 400) options = [200, defaultPackQty];
    else if (defaultPackQty >= 250) options = [100, defaultPackQty];
    else if (defaultPackQty >= 200) options = [100, defaultPackQty];
  } else if (baseUnit === 'ml') {
    if (defaultPackQty >= 1000) options = [250, 500, defaultPackQty];
    else if (defaultPackQty >= 500) options = [250, defaultPackQty];
    else if (defaultPackQty >= 250) options = [100, defaultPackQty];
  } else if (baseUnit === 'pcs') {
    if (defaultPackQty >= 12) options = [6, defaultPackQty];
    else if (defaultPackQty >= 6) options = [3, defaultPackQty];
    else if (defaultPackQty >= 4) options = [2, defaultPackQty];
  }

  // Only pick a smaller pack if it actually reduces total leftover cost for the shortfall
  const smallerFit = options.find((opt) => opt < defaultPackQty && shortfallQtyBase <= opt);
  if (smallerFit) {
    const label =
      baseUnit === 'g'
        ? smallerFit >= 1000
          ? `${smallerFit / 1000} kg pack`
          : `${smallerFit} g pack`
        : baseUnit === 'ml'
          ? smallerFit >= 1000
            ? `${smallerFit / 1000} L pack`
            : `${smallerFit} ml pack`
          : `${smallerFit} pcs pack`;
    return { packQty: smallerFit, packSizeLabel: label, packsNeeded: 1 };
  }

  return {
    packQty: defaultPackQty,
    packSizeLabel: defaultPackLabel,
    packsNeeded: Math.max(1, Math.ceil(shortfallQtyBase / defaultPackQty)),
  };
}

export function getActivePantryItem(
  pantryStock: PantryStockItem[],
  ingredientId: string,
): PantryStockItem | undefined {
  // Prefer freshest non-zero stock entry for this ingredient
  const matches = pantryStock.filter(
    (s) => s.ingredientId === ingredientId && s.quantityRemaining > 0,
  );
  if (matches.length === 0) return undefined;
  return matches.sort((a, b) => b.expiryDate.localeCompare(a.expiryDate))[0];
}

export function computePantryMatch(params: {
  ingredientId: string;
  requiredQtyBase: number;
  baseUnit: 'g' | 'ml' | 'pcs';
  fullPriceWithoutPantry: number;
  pantryStock: PantryStockItem[];
  overrideMode?: 'buy_fresh' | 'use_home';
  nowISO?: string;
}): PantryItemMatch | undefined {
  const {
    ingredientId,
    requiredQtyBase,
    baseUnit,
    fullPriceWithoutPantry,
    pantryStock,
    overrideMode,
    nowISO = toISODate(),
  } = params;

  const stockItem = getActivePantryItem(pantryStock, ingredientId);
  if (!stockItem) return undefined;

  const stockQtyBase = toBaseQty(stockItem.quantityRemaining, stockItem.unit);
  if (stockQtyBase <= 0) return undefined;

  const daysUntilExpiry = diffDaysISO(nowISO, stockItem.expiryDate);
  const daysSincePurchase = Math.max(0, diffDaysISO(stockItem.purchasedDate, nowISO));
  const shortfallQtyBase = Math.max(0, requiredQtyBase - stockQtyBase);
  const coveredFraction =
    requiredQtyBase > 0 ? Math.min(1, stockQtyBase / requiredQtyBase) : 1;
  const estimatedSavingsINR = Math.round(fullPriceWithoutPantry * coveredFraction);

  // Case C2: Expired (past expiryDate)
  if (daysUntilExpiry < 0) {
    return {
      status: 'expired',
      stockItem,
      stockQtyBase,
      requiredQtyBase,
      shortfallQtyBase: requiredQtyBase,
      daysUntilExpiry,
      daysSincePurchase,
      estimatedSavingsINR: 0,
      overrideMode,
    };
  }

  // Case C1: Expiring soon (<= 2 days left)
  if (daysUntilExpiry <= 2) {
    const useHome = overrideMode === 'use_home';
    return {
      status: 'expiring_soon',
      stockItem,
      stockQtyBase,
      requiredQtyBase,
      shortfallQtyBase: useHome ? shortfallQtyBase : requiredQtyBase,
      daysUntilExpiry,
      daysSincePurchase,
      estimatedSavingsINR: useHome ? estimatedSavingsINR : 0,
      overrideMode,
    };
  }

  // Case A: Fresh & enough in stock
  if (stockQtyBase >= requiredQtyBase) {
    return {
      status: 'covered_fresh',
      stockItem,
      stockQtyBase,
      requiredQtyBase,
      shortfallQtyBase: 0,
      daysUntilExpiry,
      daysSincePurchase,
      estimatedSavingsINR: overrideMode === 'buy_fresh' ? 0 : estimatedSavingsINR,
      overrideMode,
    };
  }

  // Case B: Fresh, partial stock
  return {
    status: 'partial_fresh',
    stockItem,
    stockQtyBase,
    requiredQtyBase,
    shortfallQtyBase: overrideMode === 'buy_fresh' ? requiredQtyBase : shortfallQtyBase,
    daysUntilExpiry,
    daysSincePurchase,
    estimatedSavingsINR: overrideMode === 'buy_fresh' ? 0 : estimatedSavingsINR,
    overrideMode,
  };
}

export interface CarryoverResult {
  updatedStock: PantryStockItem[];
  savedItem: PantryStockItem | null;
  surplusQtyBase: number;
  toastMessage: string | null;
}

/**
 * Automatically computes leftover surplus when a pack is bought/checked out:
 * e.g. 500g pack bought - 300g needed = 200g saved to Home Pantry.
 */
export function calculatePackLeftoverCarryover(
  item: ConsolidatedGroceryItem,
  existingStock: PantryStockItem[],
  nowISO: string = toISODate(),
): CarryoverResult {
  const purchasedQtyBase = item.packsNeeded * item.packQty;
  const usedQtyBase = item.netQtyToBuy > 0 ? item.netQtyToBuy : item.totalQty;
  const surplusQtyBase = Math.max(0, Math.round((purchasedQtyBase - usedQtyBase) * 10) / 10);

  if (surplusQtyBase <= 0 || item.packsNeeded <= 0) {
    return {
      updatedStock: existingStock,
      savedItem: null,
      surplusQtyBase: 0,
      toastMessage: null,
    };
  }

  const cat = INGREDIENT_MAP[item.ingredientId];
  const shelfLife = getIngredientShelfLife(item.ingredientId, cat);
  const { quantity, unit } = fromBaseQtyToStockUnit(surplusQtyBase, item.baseUnit);
  const sourcePlanId = item.usedInPlanIds[0] ?? 'manual';
  const sourcePlanName = item.usedInPlans[0];

  const existing = existingStock.find((s) => s.ingredientId === item.ingredientId);
  let nextStock: PantryStockItem[];
  let savedItem: PantryStockItem;

  if (existing && diffDaysISO(nowISO, existing.expiryDate) >= 0) {
    // Merge surplus into existing fresh stock
    const existingBase = toBaseQty(existing.quantityRemaining, existing.unit);
    const merged = fromBaseQtyToStockUnit(existingBase + surplusQtyBase, item.baseUnit);
    const days = getShelfLifeDaysForStorage(item.ingredientId, existing.storageType, cat);
    savedItem = {
      ...existing,
      quantityRemaining: merged.quantity,
      unit: merged.unit,
      purchasedDate: nowISO,
      estimatedShelfLifeDays: days,
      expiryDate: addDaysISO(nowISO, days),
      sourcePlanId,
      sourcePlanName: sourcePlanName ?? existing.sourcePlanName,
    };
    nextStock = existingStock.map((s) => (s.id === existing.id ? savedItem : s));
  } else {
    const days = shelfLife.shelfLifeDays;
    savedItem = {
      id: `pantry_${item.ingredientId}_${Date.now()}`,
      ingredientId: item.ingredientId,
      ingredientName: item.name,
      category: shelfLife.pantryCategory,
      quantityRemaining: quantity,
      unit,
      sourcePlanId,
      sourcePlanName,
      purchasedDate: nowISO,
      estimatedShelfLifeDays: days,
      storageType: shelfLife.defaultStorage,
      expiryDate: addDaysISO(nowISO, days),
    };
    nextStock = [...existingStock.filter((s) => s.ingredientId !== item.ingredientId), savedItem];
  }

  const label = formatCompactQty(surplusQtyBase, item.baseUnit);
  const daysLeft = savedItem.estimatedShelfLifeDays;
  const toastMessage = `Saved ${label} leftover ${item.name} to Home Pantry (Fresh for ~${daysLeft} ${daysLeft === 1 ? 'day' : 'days'})`;

  return { updatedStock: nextStock, savedItem, surplusQtyBase, toastMessage };
}

/**
 * Deducts planned usage for a single meal-prep ingredient or entire plan
 * from pantryStock (leaving any remaining surplus intact for future meals).
 */
export function deductUsageFromPantry(
  pantryStock: PantryStockItem[],
  ingredientId: string,
  qtyToDeductBase: number,
  baseUnit: 'g' | 'ml' | 'pcs',
): PantryStockItem[] {
  if (qtyToDeductBase <= 0) return pantryStock;
  return pantryStock
    .map((s) => {
      if (s.ingredientId !== ingredientId) return s;
      const remainingBase = Math.max(0, toBaseQty(s.quantityRemaining, s.unit) - qtyToDeductBase);
      if (remainingBase <= 0) return null;
      const converted = fromBaseQtyToStockUnit(remainingBase, baseUnit);
      return {
        ...s,
        quantityRemaining: converted.quantity,
        unit: converted.unit,
      };
    })
    .filter((s): s is PantryStockItem => s !== null);
}

/**
 * Adjusts quantity remaining and/or storage type (automatically extending shelf life
 * when switched to Freezer).
 */
export function updatePantryStockEntry(
  pantryStock: PantryStockItem[],
  stockId: string,
  patch: { quantityRemaining?: number; storageType?: StorageType },
  nowISO: string = toISODate(),
): PantryStockItem[] {
  return pantryStock
    .map((item) => {
      if (item.id !== stockId) return item;
      const nextQty =
        patch.quantityRemaining !== undefined
          ? Math.max(0, patch.quantityRemaining)
          : item.quantityRemaining;
      if (nextQty <= 0) return null;

      let nextStorage = item.storageType;
      let nextShelfLife = item.estimatedShelfLifeDays;
      let nextExpiry = item.expiryDate;

      if (patch.storageType && patch.storageType !== item.storageType) {
        nextStorage = patch.storageType;
        const cat = INGREDIENT_MAP[item.ingredientId];
        nextShelfLife = getShelfLifeDaysForStorage(item.ingredientId, nextStorage, cat);
        // Moving to Freezer or Fridge recalculates freshness window from today
        const baseDate = nextStorage === 'Freezer' ? nowISO : item.purchasedDate;
        nextExpiry = addDaysISO(baseDate, nextShelfLife);
      }

      return {
        ...item,
        quantityRemaining: nextQty,
        storageType: nextStorage,
        estimatedShelfLifeDays: nextShelfLife,
        expiryDate: nextExpiry,
      };
    })
    .filter((s): s is PantryStockItem => s !== null);
}

export function removePantryStockEntry(
  pantryStock: PantryStockItem[],
  stockIdOrIngredientId: string,
): PantryStockItem[] {
  return pantryStock.filter(
    (item) => item.id !== stockIdOrIngredientId && item.ingredientId !== stockIdOrIngredientId,
  );
}

export function getFreshnessRatio(item: PantryStockItem, nowISO: string = toISODate()): number {
  const remaining = diffDaysISO(nowISO, item.expiryDate);
  if (remaining <= 0) return 0;
  const total = Math.max(1, item.estimatedShelfLifeDays);
  return Math.min(1, remaining / total);
}

export function getFreshnessCaption(daysUntilExpiry: number, daysSincePurchase: number): string {
  if (daysUntilExpiry < 0) {
    return `Likely expired (bought ${daysSincePurchase} ${daysSincePurchase === 1 ? 'day' : 'days'} ago) — Buy fresh recommended`;
  }
  if (daysUntilExpiry === 0) return 'At home, use today (expires today)';
  if (daysUntilExpiry <= 2) {
    return `At home, use soon (${daysUntilExpiry} ${daysUntilExpiry === 1 ? 'day' : 'days'} left)`;
  }
  return `Fresh · ~${daysUntilExpiry} days left`;
}
