import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStoreComparison,
  consolidateGroceries,
  filterMatchingRecipes,
  formatQuantity,
  formatWhatsAppGroceryList,
  generatePlanFromDraft,
  getActivePlans,
  getMergedNutritionSummary,
} from './engine';
import {
  ApplianceId,
  CuisineId,
  DietType,
  MealSlot,
  PrepTimeFilter,
  PriceCompareMode,
  StoreId,
} from './types';
import { SEED_PLANS } from '../data/seedPlans';

test('formatQuantity converts metric units cleanly', () => {
  assert.equal(formatQuantity(450, 'g'), '450 g');
  assert.equal(formatQuantity(1500, 'g'), '1.5 kg');
  assert.equal(formatQuantity(2000, 'ml'), '2 L');
  assert.equal(formatQuantity(2.2, 'pcs'), '3 pcs');
  assert.equal(formatQuantity(1, 'pcs'), '1 pc');
});

test('consolidateGroceries deduplicates onions across active stacked plans and scales by peopleCount', () => {
  const active = getActivePlans(SEED_PLANS);
  assert.equal(active.length, 2);

  const items = consolidateGroceries(active, PriceCompareMode.CheapestSplit);
  const onion = items.find((i) => i.ingredientId === 'onion');
  assert.ok(onion, 'Onions should exist in consolidated grocery list');
  // Family Dinners (4 people): dal_tadka(45) + paneer_bhurji(45) + chana_masala(55) + palak_paneer(40) = 185*4 = 740g
  // Quick Breakfast (2 people): kanda_poha(45) + rava_upma(35) + puttu_kadala(45) = 125*2 = 250g
  // Total = 990g
  assert.equal(onion.totalQty, 990);
  assert.equal(onion.usedInPlans.length, 2);
});

test('computeStoreComparison ensures cheapest split <= single cheapest store and subtracts pantry exclusions', () => {
  const active = getActivePlans(SEED_PLANS);
  const items = consolidateGroceries(active, PriceCompareMode.CheapestSplit);

  const full = computeStoreComparison(items, PriceCompareMode.CheapestSplit, [StoreId.Blinkit, StoreId.DMart]);
  assert.ok(full.cheapestSplitTotal <= full.singleBestStore.totalPrice);
  assert.ok(full.activeTotal > 0);
  assert.equal(full.allStoreTotals.length, 8);

  const withoutOnions = computeStoreComparison(
    items,
    PriceCompareMode.CheapestSplit,
    [StoreId.Blinkit, StoreId.DMart],
    new Set(['onion']),
  );
  assert.ok(withoutOnions.activeTotal < full.activeTotal);
});

test('filterMatchingRecipes enforces Jain diet and allergy exclusions', () => {
  const jainNoPeanut = filterMatchingRecipes({
    slot: MealSlot.Breakfast,
    diet: DietType.Jain,
    exclusions: ['peanut'],
    cuisine: CuisineId.All,
    appliances: [ApplianceId.GasStove, ApplianceId.Microwave],
    prepTime: PrepTimeFilter.Relaxed,
  });
  assert.ok(jainNoPeanut.length > 0);
  for (const r of jainNoPeanut) {
    assert.equal(r.diet, DietType.Jain);
    assert.ok(!r.allergenTags.includes('peanut'));
  }
});

test('filterMatchingRecipes supports Electric Kettle hostel recipes', () => {
  const kettle = filterMatchingRecipes({
    slot: MealSlot.Breakfast,
    diet: DietType.Veg,
    exclusions: [],
    cuisine: CuisineId.All,
    appliances: [ApplianceId.ElectricKettle],
    prepTime: PrepTimeFilter.Quick,
  });
  assert.ok(kettle.some((r) => r.id === 'masala_oats_kettle'));
});

test('generatePlanFromDraft builds scaled plan and WhatsApp text omits already-have items', () => {
  const plan = generatePlanFromDraft({
    name: 'Test Dinner Plan',
    slots: [MealSlot.Dinner],
    peopleCount: 6,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    diet: DietType.Veg,
    exclusionsText: 'no mushrooms, no peanuts',
    cuisine: CuisineId.All,
    appliances: [ApplianceId.GasStove, ApplianceId.Microwave],
    prepTime: PrepTimeFilter.Medium,
    weeklyBudget: 3500,
    preferredStores: [StoreId.DMart, StoreId.Blinkit],
  });

  assert.equal(plan.meals.length, 5);
  assert.equal(plan.peopleCount, 6);
  assert.equal(plan.isActive, true);

  const items = consolidateGroceries([plan], PriceCompareMode.CheapestSplit);
  const comp = computeStoreComparison(items, PriceCompareMode.CheapestSplit, plan.preferredStores);
  const firstId = items[0].ingredientId;
  const text = formatWhatsAppGroceryList(items, new Set([firstId]), new Set(), comp);
  assert.ok(text.includes('Baskit Weekly Grocery List'));
  assert.ok(!text.includes(items[0].name));

  const nutrition = getMergedNutritionSummary([plan], 1950);
  assert.ok(nutrition.avgDailyCalories > 0);
});
