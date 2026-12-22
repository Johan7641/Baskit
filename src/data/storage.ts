import { INGREDIENTS } from './ingredients';
import { SEED_PLANS } from './seedPlans';
import {
  IngredientCatalogItem,
  MealPlan,
  PersistedAppState,
  PriceCompareMode,
} from '../domain/types';

export interface MealPlanRepository {
  loadState(): PersistedAppState;
  saveState(state: PersistedAppState): void;
  resetAll(): PersistedAppState;
}

export interface GroceryPriceRepository {
  getCatalog(): IngredientCatalogItem[];
}

const STORAGE_KEY = 'baskit_app_state_v1';

export function getDefaultState(): PersistedAppState {
  return {
    plans: SEED_PLANS,
    boughtIngredientIds: [],
    alreadyHaveIds: [],
    reminderStates: {},
    compareMode: PriceCompareMode.CheapestSplit,
    dailyCalorieGoal: 1950,
    darkMode: false,
  };
}

export class LocalMealPlanRepository implements MealPlanRepository {
  loadState(): PersistedAppState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      if (!Array.isArray(parsed.plans)) return getDefaultState();
      return {
        plans: parsed.plans,
        boughtIngredientIds: Array.isArray(parsed.boughtIngredientIds) ? parsed.boughtIngredientIds : [],
        alreadyHaveIds: Array.isArray(parsed.alreadyHaveIds) ? parsed.alreadyHaveIds : [],
        reminderStates: parsed.reminderStates && typeof parsed.reminderStates === 'object' ? parsed.reminderStates : {},
        compareMode: parsed.compareMode ?? PriceCompareMode.CheapestSplit,
        dailyCalorieGoal: typeof parsed.dailyCalorieGoal === 'number' ? parsed.dailyCalorieGoal : 1950,
        darkMode: Boolean(parsed.darkMode),
      };
    } catch {
      return getDefaultState();
    }
  }

  saveState(state: PersistedAppState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  resetAll(): PersistedAppState {
    const fresh = getDefaultState();
    this.saveState(fresh);
    return fresh;
  }
}

export class LocalGroceryPriceRepository implements GroceryPriceRepository {
  getCatalog(): IngredientCatalogItem[] {
    return INGREDIENTS;
  }
}

export const mealPlanRepository = new LocalMealPlanRepository();
export const groceryPriceRepository = new LocalGroceryPriceRepository();
