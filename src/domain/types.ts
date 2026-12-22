export enum StoreId {
  Blinkit = 'blinkit',
  Instamart = 'instamart',
  Zepto = 'zepto',
  BigBasket = 'bigbasket',
  DMart = 'dmart',
  RelianceSmart = 'reliance_smart',
  Lulu = 'lulu',
  LocalKirana = 'local_kirana',
}

export enum DietType {
  Veg = 'veg',
  NonVeg = 'non_veg',
  EggVeg = 'egg_veg',
  Jain = 'jain',
}

export enum MealSlot {
  Breakfast = 'breakfast',
  Lunch = 'lunch',
  Dinner = 'dinner',
  Snacks = 'snacks',
}

export enum ApplianceId {
  GasStove = 'gas_stove',
  ElectricStove = 'electric_stove',
  Microwave = 'microwave',
  ElectricKettle = 'electric_kettle',
}

export enum CuisineId {
  SouthIndian = 'south_indian',
  NorthIndian = 'north_indian',
  Maharashtrian = 'maharashtrian',
  Bengali = 'bengali',
  Continental = 'continental',
  All = 'all',
}

export enum PrepTimeFilter {
  Quick = 'quick',       // 5–10 min
  Medium = 'medium',     // 15–30 min
  Relaxed = 'relaxed',   // 30+ min
}

export enum GroceryCategory {
  Produce = 'Fresh Produce',
  Protein = 'Dairy, Meat & Protein',
  Grains = 'Grains & Pulses',
  Spices = 'Spices & Oils',
}

export enum PriceCompareMode {
  CheapestSplit = 'cheapest_split',
  SingleStore = 'single_store',
  PreferredOnly = 'preferred_only',
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DAY_NUMBERS: Record<DayOfWeek, number> = {
  Mon: 14,
  Tue: 15,
  Wed: 16,
  Thu: 17,
  Fri: 18,
  Sat: 19,
  Sun: 20,
};

export const DAY_FULL_NAMES: Record<DayOfWeek, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  [MealSlot.Breakfast]: 'Breakfast',
  [MealSlot.Lunch]: 'Lunch',
  [MealSlot.Dinner]: 'Dinner',
  [MealSlot.Snacks]: 'Snacks',
};

export const APPLIANCE_LABELS: Record<ApplianceId, string> = {
  [ApplianceId.GasStove]: 'Gas / Induction',
  [ApplianceId.ElectricStove]: 'Electric Stove',
  [ApplianceId.Microwave]: 'Microwave',
  [ApplianceId.ElectricKettle]: 'Electric Kettle',
};

export const DIET_LABELS: Record<DietType, string> = {
  [DietType.Veg]: 'Veg',
  [DietType.NonVeg]: 'Non-Veg',
  [DietType.EggVeg]: 'Egg-Veg',
  [DietType.Jain]: 'Jain',
};

export const CUISINE_LABELS: Record<CuisineId, string> = {
  [CuisineId.SouthIndian]: 'South Indian / Kerala',
  [CuisineId.NorthIndian]: 'North Indian',
  [CuisineId.Maharashtrian]: 'Maharashtrian',
  [CuisineId.Bengali]: 'Bengali',
  [CuisineId.Continental]: 'Continental / Indo-Chinese',
  [CuisineId.All]: 'Mix of All',
};

export interface StoreInfo {
  id: StoreId;
  name: string;
  shortName: string;
  channel: 'Quick-Commerce' | 'Supermarket';
  deliveryNote: string;
  accentHex: string;
  tintHex: string;
  monogram: string;
}

export type IngredientUnit = 'g' | 'kg' | 'ml' | 'L' | 'pcs' | 'tbsp' | 'tsp';

export interface IngredientCatalogItem {
  id: string;
  name: string;
  category: GroceryCategory;
  baseUnit: 'g' | 'ml' | 'pcs';
  referencePackLabel: string;
  referencePackQty: number;
  prices: Record<StoreId, number>; // INR per referencePackQty
  allergenTags?: string[];
}

export interface RecipeIngredient {
  ingredientId: string;
  qtyPerPerson: number; // in catalog baseUnit
}

export interface Recipe {
  id: string;
  name: string;
  cuisine: CuisineId;
  diet: DietType;
  slots: MealSlot[];
  prepMinutes: number;
  caloriesPerServing: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  appliances: ApplianceId[];
  primaryAppliance: ApplianceId;
  allergenTags: string[];
  accentPalette: {
    bg: string;
    fg: string;
    ring: string;
    motif: 'bowl' | 'skillet' | 'steam' | 'cup' | 'plate' | 'leaf';
  };
  ingredients: RecipeIngredient[];
  defaultSteps: string[];
  applianceSteps?: Partial<Record<ApplianceId, string[]>>;
  prepTip?: string; // used for prep calendar reminders
  prepLeadHours?: number; // hours before meal
}

export interface PlannedMeal {
  id: string;
  planId: string;
  day: DayOfWeek;
  slot: MealSlot;
  recipeId: string;
  peopleCount: number;
  appliance: ApplianceId;
}

export interface MealPlan {
  id: string;
  name: string;
  isActive: boolean;
  isArchived?: boolean;
  slots: MealSlot[];
  peopleCount: number;
  days: DayOfWeek[];
  diet: DietType;
  exclusions: string[];
  cuisine: CuisineId;
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
  weeklyBudget: number;
  preferredStores: StoreId[];
  meals: PlannedMeal[];
  createdAt: string;
}

export interface ConsolidatedGroceryItem {
  ingredientId: string;
  name: string;
  category: GroceryCategory;
  baseUnit: 'g' | 'ml' | 'pcs';
  totalQty: number;
  formattedQty: string;
  packsNeeded: number;
  referencePackLabel: string;
  assignedStore: StoreId;
  estimatedPrice: number; // INR
  storePrices: Record<StoreId, number>;
  usedInPlans: string[];
  usedInMeals: string[];
}

export interface StoreBasketTotal {
  storeId: StoreId;
  storeName: string;
  totalPrice: number;
  itemCount: number;
}

export interface StoreComparisonSummary {
  mode: PriceCompareMode;
  activeTotal: number;
  cheapestSplitTotal: number;
  singleBestStore: StoreBasketTotal;
  highestStoreTotal: number;
  savingsVsHighest: number;
  savingsVsSingleBest: number;
  splitBreakdown: Array<{ storeId: StoreId; storeName: string; itemCount: number; subtotal: number }>;
  allStoreTotals: StoreBasketTotal[];
}

export interface PrepReminder {
  id: string;
  mealId: string;
  planId: string;
  planName: string;
  dayLabel: string;
  timeLabel: string;
  sortOrder: number;
  title: string;
  recipeName: string;
  detail: string;
  enabled: boolean;
}

export interface NutritionSummary {
  avgDailyCalories: number;
  dailyGoalCalories: number;
  avgProteinG: number;
  avgCarbsG: number;
  avgFatsG: number;
  dailyBreakdown: Array<{
    day: DayOfWeek;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatsG: number;
    meals: Array<{
      slot: MealSlot;
      recipeName: string;
      calories: number;
      planName: string;
    }>;
  }>;
}

export interface WizardDraft {
  name: string;
  slots: MealSlot[];
  peopleCount: number;
  days: DayOfWeek[];
  diet: DietType;
  exclusionsText: string;
  cuisine: CuisineId;
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
  weeklyBudget: number;
  preferredStores: StoreId[];
}

export interface PersistedAppState {
  plans: MealPlan[];
  boughtIngredientIds: string[];
  alreadyHaveIds: string[];
  reminderStates: Record<string, boolean>;
  compareMode: PriceCompareMode;
  dailyCalorieGoal: number;
  darkMode: boolean;
}
