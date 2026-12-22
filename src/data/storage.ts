import { INGREDIENTS } from './ingredients';
import {
  IngredientCatalogItem,
  PersistedAppState,
  PriceCompareMode,
} from '../domain/types';

export interface MealPlanRepository {
  loadState(): PersistedAppState;
  saveState(state: PersistedAppState): void;
  clearState(): void;
  resetAll(): PersistedAppState;
}

export interface GroceryPriceRepository {
  getCatalog(): IngredientCatalogItem[];
}

const STORAGE_KEY = 'baskit_app_state_v2';

export function getDefaultState(preserveDarkMode = false): PersistedAppState {
  return {
    plans: [],
    boughtIngredientIds: [],
    alreadyHaveIds: [],
    pantryStock: [],
    pantryOverrides: {},
    reminderStates: {},
    compareMode: PriceCompareMode.CheapestSplit,
    dailyCalorieGoal: 1950,
    darkMode: preserveDarkMode,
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
        pantryStock: Array.isArray(parsed.pantryStock) ? parsed.pantryStock : [],
        pantryOverrides:
          parsed.pantryOverrides && typeof parsed.pantryOverrides === 'object'
            ? parsed.pantryOverrides
            : {},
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

  clearState(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanly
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
