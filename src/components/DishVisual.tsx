import { getRecipeImage } from '../data/media';
import { DietType, Recipe } from '../domain/types';
import { BaskitImage } from './BaskitImage';

interface DishVisualProps {
  recipe: Recipe;
  size?: 'sm' | 'md' | 'lg';
}

export function DishVisual({ recipe, size = 'md' }: DishVisualProps) {
  const dim =
    size === 'sm'
      ? 'w-11 h-11 rounded-[10px]'
      : size === 'lg'
        ? 'w-20 h-20 rounded-2xl'
        : 'w-16 h-16 rounded-xl';

  const isNonVeg = recipe.diet === DietType.NonVeg;
  const isEgg = recipe.diet === DietType.EggVeg;
  const dotColor = isNonVeg ? '#DC2626' : isEgg ? '#D97706' : '#16A34A';

  return (
    <div
      className={`${dim} relative shrink-0 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden bg-slate-100 dark:bg-slate-800`}
    >
      <BaskitImage
        src={getRecipeImage(recipe.id)}
        alt={recipe.name}
        containerClassName="w-full h-full"
        fallbackBg={recipe.accentPalette.bg}
      />

      {/* Subtle Indian dietary indicator (square with dot, standard on Indian packaging) */}
      <span
        className="absolute bottom-1 right-1 w-3 h-3 rounded-[3px] bg-white/95 shadow-xs flex items-center justify-center border"
        style={{ borderColor: dotColor }}
        title={isNonVeg ? 'Non-Vegetarian' : isEgg ? 'Contains Egg' : 'Vegetarian'}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      </span>
    </div>
  );
}
