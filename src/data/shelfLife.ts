import { GroceryCategory, IngredientCatalogItem, PantryCategory, StorageType } from '../domain/types';

export interface IngredientShelfLifeMeta {
  pantryCategory: PantryCategory;
  defaultStorage: StorageType;
  shelfLifeDays: number;
  /** Extended shelf life when moved to Freezer (undefined = stays same / not ideal to freeze) */
  freezerShelfLifeDays: number;
  /** Typical shelf life when kept in Fridge */
  fridgeShelfLifeDays: number;
  /** Typical shelf life at ambient Pantry temperature */
  pantryShelfLifeDays: number;
}

/**
 * Exact shelf-life reference windows tailored to Indian kitchens:
 * - High-perishability (2–4 days fridge): coriander, mint, spinach, basil, methi, chicken, fish, prawns, mutton, paneer, curd, bread, batter
 * - Medium-perishability (5–10 days fridge): tomatoes, bell peppers, carrots, fresh peas, broccoli, mushrooms, eggs (14d), milk (4d opened)
 * - Long-life pantry / dry goods (21–180+ days): onions, potatoes, garlic, ginger, rice, dal, atta, oats, pasta, oil, ghee, spices, sauces
 */
const SHELF_LIFE_OVERRIDES: Record<string, Partial<IngredientShelfLifeMeta>> = {
  // ── High-Perishability Produce (2–4 days in fridge) ────────────────────────
  coriander: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  fresh_mint: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  spinach: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  curry_leaves: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 2 },
  fresh_basil: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 30, pantryShelfLifeDays: 2 },
  fresh_parsley: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  methi_leaves: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  bean_sprouts: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 14, pantryShelfLifeDays: 1 },
  lettuce: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 14, pantryShelfLifeDays: 1 },
  kale: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  bok_choy: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  strawberries: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 180, pantryShelfLifeDays: 1 },
  blueberries: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 180, pantryShelfLifeDays: 1 },
  coconut: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  spring_onion: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 2 },
  asparagus: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  banana: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 4, pantryShelfLifeDays: 4, fridgeShelfLifeDays: 6, freezerShelfLifeDays: 90 },
  avocado: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 3 },

  // ── Medium-Perishability Produce (5–10 days in fridge) ─────────────────────
  tomato: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 4 },
  cherry_tomatoes: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 4 },
  capsicum: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 3 },
  red_bell_pepper: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 3 },
  yellow_bell_pepper: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 3 },
  carrot: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 10, fridgeShelfLifeDays: 10, freezerShelfLifeDays: 180, pantryShelfLifeDays: 4 },
  green_peas: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 180, pantryShelfLifeDays: 2 },
  broccoli: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 180, pantryShelfLifeDays: 2 },
  mushroom: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  cucumber: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 6, fridgeShelfLifeDays: 6, freezerShelfLifeDays: 30, pantryShelfLifeDays: 3 },
  zucchini: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 6, fridgeShelfLifeDays: 6, freezerShelfLifeDays: 90, pantryShelfLifeDays: 3 },
  eggplant: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 60, pantryShelfLifeDays: 3 },
  okra: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 90, pantryShelfLifeDays: 2 },
  french_beans: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 6, fridgeShelfLifeDays: 6, freezerShelfLifeDays: 180, pantryShelfLifeDays: 2 },
  cauliflower: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 180, pantryShelfLifeDays: 3 },
  cabbage: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 10, fridgeShelfLifeDays: 10, freezerShelfLifeDays: 120, pantryShelfLifeDays: 5 },
  bottle_gourd: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 60, pantryShelfLifeDays: 4 },
  green_chilli: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 9, fridgeShelfLifeDays: 9, freezerShelfLifeDays: 120, pantryShelfLifeDays: 4 },
  jalapeno: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 9, fridgeShelfLifeDays: 9, freezerShelfLifeDays: 120, pantryShelfLifeDays: 4 },
  sweet_corn: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 180, pantryShelfLifeDays: 2 },
  celery: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 8, fridgeShelfLifeDays: 8, freezerShelfLifeDays: 90, pantryShelfLifeDays: 2 },
  lemongrass: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 10, fridgeShelfLifeDays: 10, freezerShelfLifeDays: 120, pantryShelfLifeDays: 4 },
  drumstick: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 6, fridgeShelfLifeDays: 6, freezerShelfLifeDays: 90, pantryShelfLifeDays: 2 },
  raw_mango: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 120, pantryShelfLifeDays: 4 },
  radish: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 8, fridgeShelfLifeDays: 8, freezerShelfLifeDays: 60, pantryShelfLifeDays: 3 },
  lemon: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, freezerShelfLifeDays: 90, pantryShelfLifeDays: 7 },
  lime: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, freezerShelfLifeDays: 90, pantryShelfLifeDays: 7 },

  // ── Long-Life Produce (14–45 days) ─────────────────────────────────────────
  onion: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 21, pantryShelfLifeDays: 21, fridgeShelfLifeDays: 30, freezerShelfLifeDays: 120 },
  red_onion: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 21, pantryShelfLifeDays: 21, fridgeShelfLifeDays: 30, freezerShelfLifeDays: 120 },
  potato: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 28, pantryShelfLifeDays: 28, fridgeShelfLifeDays: 35, freezerShelfLifeDays: 180 },
  sweet_potato: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 21, pantryShelfLifeDays: 21, fridgeShelfLifeDays: 30, freezerShelfLifeDays: 180 },
  garlic: { pantryCategory: 'Produce', defaultStorage: 'Pantry', shelfLifeDays: 35, pantryShelfLifeDays: 35, fridgeShelfLifeDays: 45, freezerShelfLifeDays: 180 },
  ginger: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 21, fridgeShelfLifeDays: 21, pantryShelfLifeDays: 12, freezerShelfLifeDays: 150 },
  beetroot: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, pantryShelfLifeDays: 7, freezerShelfLifeDays: 150 },
  pumpkin: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, pantryShelfLifeDays: 10, freezerShelfLifeDays: 150 },
  apple: { pantryCategory: 'Produce', defaultStorage: 'Fridge', shelfLifeDays: 21, fridgeShelfLifeDays: 21, pantryShelfLifeDays: 7, freezerShelfLifeDays: 180 },
  olives: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 60, fridgeShelfLifeDays: 60, pantryShelfLifeDays: 180, freezerShelfLifeDays: 120 },

  // ── Dairy & Eggs ───────────────────────────────────────────────────────────
  paneer: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  curd: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  greek_yogurt: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  ricotta: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  sour_cream: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 30, pantryShelfLifeDays: 1 },
  milk: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  fresh_cream: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 45, pantryShelfLifeDays: 1 },
  mozzarella: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  halloumi: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  feta: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 10, fridgeShelfLifeDays: 10, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  cheddar: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 21, fridgeShelfLifeDays: 21, freezerShelfLifeDays: 120, pantryShelfLifeDays: 1 },
  parmesan: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 45, fridgeShelfLifeDays: 45, freezerShelfLifeDays: 180, pantryShelfLifeDays: 2 },
  butter: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 30, fridgeShelfLifeDays: 30, freezerShelfLifeDays: 180, pantryShelfLifeDays: 3 },
  eggs: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, freezerShelfLifeDays: 90, pantryShelfLifeDays: 7 },
  tofu: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  tempeh: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 5, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  edamame: { pantryCategory: 'Frozen', defaultStorage: 'Freezer', shelfLifeDays: 180, freezerShelfLifeDays: 180, fridgeShelfLifeDays: 5, pantryShelfLifeDays: 1 },
  coconut_milk: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },

  // ── Meat & Fish (2–3 days in fridge, 60–90+ days frozen) ───────────────────
  chicken: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  chicken_mince: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  fish_fillet: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  salmon: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 60, pantryShelfLifeDays: 1 },
  prawns: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 2, fridgeShelfLifeDays: 2, freezerShelfLifeDays: 90, pantryShelfLifeDays: 1 },
  mutton: { pantryCategory: 'Meat & Fish', defaultStorage: 'Fridge', shelfLifeDays: 3, fridgeShelfLifeDays: 3, freezerShelfLifeDays: 120, pantryShelfLifeDays: 1 },
  tuna: { pantryCategory: 'Meat & Fish', defaultStorage: 'Pantry', shelfLifeDays: 180, pantryShelfLifeDays: 180, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 90 },

  // ── Nuts & Dry Proteins ────────────────────────────────────────────────────
  peanuts: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 90, pantryShelfLifeDays: 90, fridgeShelfLifeDays: 180, freezerShelfLifeDays: 270 },
  almonds: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 150, pantryShelfLifeDays: 150, fridgeShelfLifeDays: 240, freezerShelfLifeDays: 365 },
  cashews: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 120, pantryShelfLifeDays: 120, fridgeShelfLifeDays: 210, freezerShelfLifeDays: 365 },
  walnuts: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 90, pantryShelfLifeDays: 90, fridgeShelfLifeDays: 180, freezerShelfLifeDays: 365 },
  peanut_butter: { pantryCategory: 'Spices & Oils', defaultStorage: 'Pantry', shelfLifeDays: 120, pantryShelfLifeDays: 120, fridgeShelfLifeDays: 180, freezerShelfLifeDays: 180 },
  soya_chunks: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 180, pantryShelfLifeDays: 180, fridgeShelfLifeDays: 180, freezerShelfLifeDays: 270 },
  black_beans: { pantryCategory: 'Grains & Pulses', defaultStorage: 'Pantry', shelfLifeDays: 180, pantryShelfLifeDays: 180, fridgeShelfLifeDays: 180, freezerShelfLifeDays: 270 },

  // ── Bakery & Fresh Batter (2–4 days) ───────────────────────────────────────
  bread: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 4, pantryShelfLifeDays: 4, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 60 },
  sourdough: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 4, pantryShelfLifeDays: 4, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 60 },
  baguette: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 2, pantryShelfLifeDays: 2, fridgeShelfLifeDays: 4, freezerShelfLifeDays: 45 },
  burger_buns: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 4, pantryShelfLifeDays: 4, fridgeShelfLifeDays: 7, freezerShelfLifeDays: 60 },
  pav_buns: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 3, pantryShelfLifeDays: 3, fridgeShelfLifeDays: 5, freezerShelfLifeDays: 45 },
  pita_bread: { pantryCategory: 'Bakery', defaultStorage: 'Pantry', shelfLifeDays: 4, pantryShelfLifeDays: 4, fridgeShelfLifeDays: 8, freezerShelfLifeDays: 60 },
  tortillas: { pantryCategory: 'Bakery', defaultStorage: 'Fridge', shelfLifeDays: 10, fridgeShelfLifeDays: 10, pantryShelfLifeDays: 5, freezerShelfLifeDays: 90 },
  idli_batter: { pantryCategory: 'Dairy', defaultStorage: 'Fridge', shelfLifeDays: 4, fridgeShelfLifeDays: 4, pantryShelfLifeDays: 1, freezerShelfLifeDays: 30 },

  // ── Refrigerated Sauces / Ferments ─────────────────────────────────────────
  kimchi: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 45, fridgeShelfLifeDays: 45, pantryShelfLifeDays: 2, freezerShelfLifeDays: 90 },
  miso_paste: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 120, fridgeShelfLifeDays: 120, pantryShelfLifeDays: 30, freezerShelfLifeDays: 240 },
  gochujang: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 120, fridgeShelfLifeDays: 120, pantryShelfLifeDays: 30, freezerShelfLifeDays: 240 },
  salsa: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 14, fridgeShelfLifeDays: 14, pantryShelfLifeDays: 2, freezerShelfLifeDays: 60 },
  tomato_paste: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 7, fridgeShelfLifeDays: 7, pantryShelfLifeDays: 2, freezerShelfLifeDays: 90 },
  thai_curry_paste: { pantryCategory: 'Spices & Oils', defaultStorage: 'Fridge', shelfLifeDays: 30, fridgeShelfLifeDays: 30, pantryShelfLifeDays: 7, freezerShelfLifeDays: 120 },
  ghee: { pantryCategory: 'Spices & Oils', defaultStorage: 'Pantry', shelfLifeDays: 180, pantryShelfLifeDays: 180, fridgeShelfLifeDays: 240, freezerShelfLifeDays: 365 },
};

const CATEGORY_DEFAULTS: Record<GroceryCategory, IngredientShelfLifeMeta> = {
  [GroceryCategory.Produce]: {
    pantryCategory: 'Produce',
    defaultStorage: 'Fridge',
    shelfLifeDays: 7,
    fridgeShelfLifeDays: 7,
    pantryShelfLifeDays: 3,
    freezerShelfLifeDays: 90,
  },
  [GroceryCategory.Protein]: {
    pantryCategory: 'Dairy',
    defaultStorage: 'Fridge',
    shelfLifeDays: 4,
    fridgeShelfLifeDays: 4,
    pantryShelfLifeDays: 1,
    freezerShelfLifeDays: 60,
  },
  [GroceryCategory.Grains]: {
    pantryCategory: 'Grains & Pulses',
    defaultStorage: 'Pantry',
    shelfLifeDays: 120,
    pantryShelfLifeDays: 120,
    fridgeShelfLifeDays: 180,
    freezerShelfLifeDays: 270,
  },
  [GroceryCategory.Spices]: {
    pantryCategory: 'Spices & Oils',
    defaultStorage: 'Pantry',
    shelfLifeDays: 180,
    pantryShelfLifeDays: 180,
    fridgeShelfLifeDays: 210,
    freezerShelfLifeDays: 300,
  },
};

export function getIngredientShelfLife(
  ingredientId: string,
  catalogItem?: IngredientCatalogItem,
): IngredientShelfLifeMeta {
  const base = catalogItem ? CATEGORY_DEFAULTS[catalogItem.category] : CATEGORY_DEFAULTS[GroceryCategory.Produce];
  const override = SHELF_LIFE_OVERRIDES[ingredientId];
  if (!override) return base;
  return {
    pantryCategory: override.pantryCategory ?? base.pantryCategory,
    defaultStorage: override.defaultStorage ?? base.defaultStorage,
    shelfLifeDays: override.shelfLifeDays ?? base.shelfLifeDays,
    fridgeShelfLifeDays: override.fridgeShelfLifeDays ?? override.shelfLifeDays ?? base.fridgeShelfLifeDays,
    pantryShelfLifeDays: override.pantryShelfLifeDays ?? base.pantryShelfLifeDays,
    freezerShelfLifeDays: override.freezerShelfLifeDays ?? base.freezerShelfLifeDays,
  };
}

export function getShelfLifeDaysForStorage(
  ingredientId: string,
  storageType: StorageType,
  catalogItem?: IngredientCatalogItem,
): number {
  const meta = getIngredientShelfLife(ingredientId, catalogItem);
  if (storageType === 'Freezer') return meta.freezerShelfLifeDays;
  if (storageType === 'Fridge') return meta.fridgeShelfLifeDays;
  return meta.pantryShelfLifeDays;
}
