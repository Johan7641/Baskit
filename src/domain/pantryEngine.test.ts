import assert from 'node:assert/strict';
import test from 'node:test';
import { INGREDIENT_MAP } from '../data/ingredients';
import { getIngredientShelfLife, getShelfLifeDaysForStorage } from '../data/shelfLife';
import {
  calculatePackLeftoverCarryover,
  computePantryMatch,
  deductUsageFromPantry,
  getCandidatePackQty,
  getFreshnessCaption,
  removePantryStockEntry,
  updatePantryStockEntry,
} from './pantryEngine';
import {
  ConsolidatedGroceryItem,
  GroceryCategory,
  PantryStockItem,
  StockStatus,
  StoreId,
} from './types';

function makeDummyGroceryItem(overrides?: Partial<ConsolidatedGroceryItem>): ConsolidatedGroceryItem {
  return {
    ingredientId: 'tomato',
    name: 'Tomatoes (Desi)',
    category: GroceryCategory.Produce,
    baseUnit: 'g',
    totalQty: 300,
    netQtyToBuy: 300,
    formattedQty: '300 g',
    packsNeeded: 1,
    referencePackLabel: '1 × 500 g pack',
    matchedProductName: 'Desi Tomatoes',
    packQty: 500,
    pricePerPack: 26,
    pricePerUnitLabel: '₹52/kg',
    stockStatus: StockStatus.InStock,
    lastUpdatedAt: null,
    isEstimated: true,
    assignedStore: StoreId.DMart,
    estimatedPrice: 26,
    fullPriceWithoutPantry: 26,
    storePrices: {} as Record<StoreId, number>,
    storeQuotes: {} as ConsolidatedGroceryItem['storeQuotes'],
    usedInPlans: ['Weekly Plan'],
    usedInPlanIds: ['plan_1'],
    usedInMeals: ['Dal Tadka'],
    ...overrides,
  };
}

test('shelf-life table covers high, medium, and long-life categories accurately', () => {
  const coriander = getIngredientShelfLife('coriander', INGREDIENT_MAP.coriander);
  const chicken = getIngredientShelfLife('chicken', INGREDIENT_MAP.chicken);
  const tomato = getIngredientShelfLife('tomato', INGREDIENT_MAP.tomato);
  const onion = getIngredientShelfLife('onion', INGREDIENT_MAP.onion);
  const rice = getIngredientShelfLife('basmati_rice', INGREDIENT_MAP.basmati_rice);

  assert.ok(coriander.shelfLifeDays >= 2 && coriander.shelfLifeDays <= 4);
  assert.ok(chicken.shelfLifeDays >= 2 && chicken.shelfLifeDays <= 3);
  assert.ok(tomato.shelfLifeDays >= 5 && tomato.shelfLifeDays <= 10);
  assert.ok(onion.shelfLifeDays >= 14 && onion.shelfLifeDays <= 30);
  assert.ok(rice.shelfLifeDays >= 90);

  // Moving chicken to Freezer dramatically extends shelf life
  const frozenChickenDays = getShelfLifeDaysForStorage('chicken', 'Freezer', INGREDIENT_MAP.chicken);
  assert.ok(frozenChickenDays >= 60);
});

test('carryover saves 200g surplus from 500g pack when 300g is needed', () => {
  const item = makeDummyGroceryItem({ totalQty: 300, netQtyToBuy: 300, packQty: 500, packsNeeded: 1 });
  const result = calculatePackLeftoverCarryover(item, [], '2026-12-22');

  assert.equal(result.surplusQtyBase, 200);
  assert.ok(result.savedItem);
  assert.equal(result.savedItem!.quantityRemaining, 200);
  assert.equal(result.savedItem!.unit, 'g');
  assert.equal(result.savedItem!.purchasedDate, '2026-12-22');
  assert.equal(result.savedItem!.expiryDate, '2026-12-29');
  assert.match(result.toastMessage ?? '', /Saved 200g leftover/);
});

test('Case A: fresh sufficient stock covers 100g need and deduction leaves 100g', () => {
  const stock: PantryStockItem[] = [
    {
      id: 'p1',
      ingredientId: 'tomato',
      ingredientName: 'Tomatoes (Desi)',
      category: 'Produce',
      quantityRemaining: 200,
      unit: 'g',
      sourcePlanId: 'plan_prev',
      purchasedDate: '2026-12-20',
      estimatedShelfLifeDays: 7,
      storageType: 'Fridge',
      expiryDate: '2026-12-27',
    },
  ];
  const match = computePantryMatch({
    ingredientId: 'tomato',
    requiredQtyBase: 100,
    baseUnit: 'g',
    fullPriceWithoutPantry: 26,
    pantryStock: stock,
    nowISO: '2026-12-22',
  });
  assert.ok(match);
  assert.equal(match!.status, 'covered_fresh');
  assert.equal(match!.shortfallQtyBase, 0);
  assert.equal(match!.daysUntilExpiry, 5);
  assert.equal(match!.estimatedSavingsINR, 26);

  const afterDeduct = deductUsageFromPantry(stock, 'tomato', 100, 'g');
  assert.equal(afterDeduct[0].quantityRemaining, 100);
});

test('Case B: partial fresh stock computes 150g shortfall and matches 250g pack instead of 500g', () => {
  const stock: PantryStockItem[] = [
    {
      id: 'p2',
      ingredientId: 'tomato',
      ingredientName: 'Tomatoes (Desi)',
      category: 'Produce',
      quantityRemaining: 200,
      unit: 'g',
      sourcePlanId: 'plan_prev',
      purchasedDate: '2026-12-20',
      estimatedShelfLifeDays: 7,
      storageType: 'Fridge',
      expiryDate: '2026-12-27',
    },
  ];
  const match = computePantryMatch({
    ingredientId: 'tomato',
    requiredQtyBase: 350,
    baseUnit: 'g',
    fullPriceWithoutPantry: 26,
    pantryStock: stock,
    nowISO: '2026-12-22',
  });
  assert.ok(match);
  assert.equal(match!.status, 'partial_fresh');
  assert.equal(match!.shortfallQtyBase, 150);

  const chosenPack = getCandidatePackQty(150, 500, '500 g pack', 'g');
  assert.equal(chosenPack.packQty, 250);
  assert.equal(chosenPack.packSizeLabel, '250 g pack');
  assert.equal(chosenPack.packsNeeded, 1);
});

test('Case C: expiring soon (<=2d) and expired (<0d) are flagged instead of auto-excluded', () => {
  const expiringSoon: PantryStockItem[] = [
    {
      id: 'p3',
      ingredientId: 'tomato',
      ingredientName: 'Tomatoes (Desi)',
      category: 'Produce',
      quantityRemaining: 250,
      unit: 'g',
      sourcePlanId: 'plan_prev',
      purchasedDate: '2026-12-16',
      estimatedShelfLifeDays: 7,
      storageType: 'Fridge',
      expiryDate: '2026-12-23',
    },
  ];
  const mSoon = computePantryMatch({
    ingredientId: 'tomato',
    requiredQtyBase: 150,
    baseUnit: 'g',
    fullPriceWithoutPantry: 26,
    pantryStock: expiringSoon,
    nowISO: '2026-12-22',
  });
  assert.equal(mSoon?.status, 'expiring_soon');
  assert.equal(mSoon?.daysUntilExpiry, 1);
  assert.equal(mSoon?.shortfallQtyBase, 150); // does not silently assume safe
  assert.match(getFreshnessCaption(1, 6), /use soon \(1 day left\)/);

  const expired: PantryStockItem[] = [
    {
      ...expiringSoon[0],
      id: 'p4',
      purchasedDate: '2026-12-13',
      expiryDate: '2026-12-20',
    },
  ];
  const mExp = computePantryMatch({
    ingredientId: 'tomato',
    requiredQtyBase: 150,
    baseUnit: 'g',
    fullPriceWithoutPantry: 26,
    pantryStock: expired,
    nowISO: '2026-12-22',
  });
  assert.equal(mExp?.status, 'expired');
  assert.equal(mExp?.daysSincePurchase, 9);
  assert.match(getFreshnessCaption(-2, 9), /Likely expired \(bought 9 days ago\)/);
});

test('switching storage to Freezer extends expiry date and mark finished removes entry', () => {
  const initial: PantryStockItem[] = [
    {
      id: 'p_paneer',
      ingredientId: 'paneer',
      ingredientName: 'Fresh Paneer',
      category: 'Dairy',
      quantityRemaining: 100,
      unit: 'g',
      sourcePlanId: 'plan_1',
      purchasedDate: '2026-12-22',
      estimatedShelfLifeDays: 3,
      storageType: 'Fridge',
      expiryDate: '2026-12-25',
    },
  ];
  const frozen = updatePantryStockEntry(
    initial,
    'p_paneer',
    { storageType: 'Freezer', quantityRemaining: 150 },
    '2026-12-22',
  );
  assert.equal(frozen[0].storageType, 'Freezer');
  assert.equal(frozen[0].quantityRemaining, 150);
  assert.ok(frozen[0].estimatedShelfLifeDays >= 30);
  assert.equal(frozen[0].expiryDate, '2027-01-21');

  const cleared = removePantryStockEntry(frozen, 'p_paneer');
  assert.equal(cleared.length, 0);
});
