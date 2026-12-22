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
  // Indian Regional
  SouthIndian = 'south_indian',
  NorthIndian = 'north_indian',
  Punjabi = 'punjabi',
  Maharashtrian = 'maharashtrian',
  Bengali = 'bengali',
  Gujarati = 'gujarati',
  Hyderabadi = 'hyderabadi',
  CoastalKonkani = 'coastal_konkani',
  // European & Western
  Italian = 'italian',
  American = 'american',
  Mexican = 'mexican',
  Mediterranean = 'mediterranean',
  French = 'french',
  Spanish = 'spanish',
  British = 'british',
  // Asian & Middle Eastern
  Chinese = 'chinese',
  Japanese = 'japanese',
  Korean = 'korean',
  Thai = 'thai',
  Vietnamese = 'vietnamese',
  MiddleEastern = 'middle_eastern',
  // Lifestyle & Quick Options
  Continental = 'continental',
  HealthyBowls = 'healthy_bowls',
  HostelKettle = 'hostel_kettle',
  All = 'all',
}

export interface CuisineGroup {
  id: string;
  label: string;
  cuisines: CuisineId[];
}

export const CUISINE_GROUPS: CuisineGroup[] = [
  {
    id: 'indian_regional',
    label: 'Indian Regional',
    cuisines: [
      CuisineId.SouthIndian,
      CuisineId.NorthIndian,
      CuisineId.Punjabi,
      CuisineId.Maharashtrian,
      CuisineId.Bengali,
      CuisineId.Gujarati,
      CuisineId.Hyderabadi,
      CuisineId.CoastalKonkani,
    ],
  },
  {
    id: 'european_western',
    label: 'European & Western',
    cuisines: [
      CuisineId.Italian,
      CuisineId.American,
      CuisineId.Mexican,
      CuisineId.Mediterranean,
      CuisineId.French,
      CuisineId.Spanish,
      CuisineId.British,
    ],
  },
  {
    id: 'asian_middle_eastern',
    label: 'Asian & Middle Eastern',
    cuisines: [
      CuisineId.Chinese,
      CuisineId.Japanese,
      CuisineId.Korean,
      CuisineId.Thai,
      CuisineId.Vietnamese,
      CuisineId.MiddleEastern,
    ],
  },
  {
    id: 'lifestyle_quick',
    label: 'Lifestyle & Quick Options',
    cuisines: [
      CuisineId.Continental,
      CuisineId.HealthyBowls,
      CuisineId.HostelKettle,
      CuisineId.All,
    ],
  },
];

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
  [CuisineId.Punjabi]: 'Punjabi',
  [CuisineId.Maharashtrian]: 'Maharashtrian',
  [CuisineId.Bengali]: 'Bengali',
  [CuisineId.Gujarati]: 'Gujarati',
  [CuisineId.Hyderabadi]: 'Hyderabadi',
  [CuisineId.CoastalKonkani]: 'Coastal / Konkani',
  [CuisineId.Italian]: 'Italian',
  [CuisineId.American]: 'American',
  [CuisineId.Mexican]: 'Mexican & Tex-Mex',
  [CuisineId.Mediterranean]: 'Mediterranean & Greek',
  [CuisineId.French]: 'French',
  [CuisineId.Spanish]: 'Spanish',
  [CuisineId.British]: 'British / Classic Comfort',
  [CuisineId.Chinese]: 'Chinese & Indo-Chinese',
  [CuisineId.Japanese]: 'Japanese',
  [CuisineId.Korean]: 'Korean',
  [CuisineId.Thai]: 'Thai',
  [CuisineId.Vietnamese]: 'Vietnamese',
  [CuisineId.MiddleEastern]: 'Middle Eastern / Lebanese',
  [CuisineId.Continental]: 'Continental',
  [CuisineId.HealthyBowls]: 'Healthy / High-Protein Bowls',
  [CuisineId.HostelKettle]: 'Quick Hostel / Kettle Meals',
  [CuisineId.All]: 'Mix of All',
};

export enum StockStatus {
  InStock = 'in_stock',
  LowStock = 'low_stock',
  OutOfStock = 'out_of_stock',
}

export interface LiveStoreQuote {
  matchedProductName: string;
  packSizeLabel: string;
  packQty: number; // in ingredient baseUnit
  pricePerPack: number; // INR for one purchasable pack
  stockStatus: StockStatus;
  lastUpdatedAt: string | null;
  isEstimated: boolean;
}

export interface LivePriceSnapshot {
  quotes: Record<string, Partial<Record<StoreId, LiveStoreQuote>>>;
  syncedAt: string | null;
  source: 'live_proxy' | 'cached' | 'offline_estimate';
}

export interface StoreInfo {
  id: StoreId;
  name: string;
  shortName: string;
  channel: 'Quick-Commerce' | 'Supermarket';
  deliveryNote: string;
  accentHex: string;
  tintHex: string;
  monogram: string;
  androidPackage?: string;
  deepLinkScheme?: string;
  webSearchUrlTemplate?: string;
  playStoreUrl?: string;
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
  cuisines?: CuisineId[];
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
  weeklyBudget: number;
  preferredStores: StoreId[];
  meals: PlannedMeal[];
  createdAt: string;
}

export interface StoreQuoteSummary {
  matchedProductName: string;
  packSizeLabel: string;
  packQty: number;
  packsNeeded: number;
  pricePerPack: number;
  totalPrice: number;
  pricePerUnitLabel: string;
  stockStatus: StockStatus;
  lastUpdatedAt: string | null;
  isEstimated: boolean;
}

export type PantryCategory =
  | 'Produce'
  | 'Dairy'
  | 'Meat & Fish'
  | 'Grains & Pulses'
  | 'Spices & Oils'
  | 'Bakery'
  | 'Frozen';

export type StorageType = 'Pantry' | 'Fridge' | 'Freezer';

export type PantryStockUnit = 'g' | 'kg' | 'ml' | 'L' | 'pcs';

export interface PantryStockItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  category: PantryCategory;
  quantityRemaining: number;
  unit: PantryStockUnit;
  sourcePlanId: string;
  sourcePlanName?: string;
  purchasedDate: string; // ISO date YYYY-MM-DD
  estimatedShelfLifeDays: number;
  storageType: StorageType;
  expiryDate: string; // ISO date YYYY-MM-DD
}

export type PantryMatchStatus =
  | 'none'
  | 'covered_fresh'      // Case A: Fresh & enough in stock
  | 'partial_fresh'      // Case B: Fresh, partial stock (buy shortfall)
  | 'expiring_soon'      // Case C1: <= 2 days left
  | 'expired';           // Case C2: Past expiryDate

export interface PantryItemMatch {
  status: PantryMatchStatus;
  stockItem: PantryStockItem;
  stockQtyBase: number;          // normalized to g | ml | pcs
  requiredQtyBase: number;
  shortfallQtyBase: number;
  daysUntilExpiry: number;       // negative when expired
  daysSincePurchase: number;
  estimatedSavingsINR: number;   // value saved by reusing leftover stock
  overrideMode?: 'buy_fresh' | 'use_home';
}

export interface ConsolidatedGroceryItem {
  ingredientId: string;
  name: string;
  category: GroceryCategory;
  baseUnit: 'g' | 'ml' | 'pcs';
  totalQty: number;              // raw recipe qty required
  netQtyToBuy: number;           // after fresh pantry stock deduction (equals totalQty if none or buy_fresh)
  formattedQty: string;
  packsNeeded: number;
  referencePackLabel: string;
  matchedProductName: string;
  packQty: number;
  pricePerPack: number;
  pricePerUnitLabel: string;
  stockStatus: StockStatus;
  lastUpdatedAt: string | null;
  isEstimated: boolean;
  fallbackFromStore?: StoreId;
  assignedStore: StoreId;
  estimatedPrice: number;        // INR total for actual purchasable packs of netQtyToBuy (0 if fully covered)
  fullPriceWithoutPantry: number;
  storePrices: Record<StoreId, number>;
  storeQuotes: Record<StoreId, StoreQuoteSummary>;
  usedInPlans: string[];
  usedInPlanIds: string[];
  usedInMeals: string[];
  pantryMatch?: PantryItemMatch;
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
  cuisines?: CuisineId[];
  appliances: ApplianceId[];
  prepTime: PrepTimeFilter;
  weeklyBudget: number;
  preferredStores: StoreId[];
}

export type AuthProviderType = 'google' | 'phone_password';

export interface PersistedAppState {
  plans: MealPlan[];
  boughtIngredientIds: string[];
  alreadyHaveIds: string[];
  pantryStock: PantryStockItem[];
  pantryOverrides: Record<string, 'buy_fresh' | 'use_home'>;
  reminderStates: Record<string, boolean>;
  compareMode: PriceCompareMode;
  dailyCalorieGoal: number;
  darkMode: boolean;
}
