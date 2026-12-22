import { DietType, Recipe } from '../domain/types';

interface DishVisualProps {
  recipe: Recipe;
  size?: 'sm' | 'md' | 'lg';
}

export function DishVisual({ recipe, size = 'md' }: DishVisualProps) {
  const { bg, fg, ring, motif } = recipe.accentPalette;
  const dim =
    size === 'sm' ? 'w-11 h-11 rounded-xl' : size === 'lg' ? 'w-20 h-20 rounded-2xl' : 'w-14 h-14 rounded-2xl';
  const svgDim = size === 'sm' ? 22 : size === 'lg' ? 38 : 28;

  const isNonVeg = recipe.diet === DietType.NonVeg;
  const isEgg = recipe.diet === DietType.EggVeg;

  return (
    <div
      className={`${dim} relative flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70 overflow-hidden`}
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      <svg
        width={svgDim}
        height={svgDim}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="18" cy="18" r="14" stroke={ring} strokeWidth="2" strokeOpacity="0.85" />
        {motif === 'bowl' && (
          <>
            <path d="M9 17.5C9 22.5 13 26 18 26C23 26 27 22.5 27 17.5H9Z" fill={fg} fillOpacity="0.16" stroke={fg} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M12.5 14C13.5 12.2 15.6 11 18 11C20.4 11 22.5 12.2 23.5 14" stroke={fg} strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="15.5" cy="15" r="1.1" fill={fg} />
            <circle cx="20.5" cy="15" r="1.1" fill={fg} />
          </>
        )}
        {motif === 'skillet' && (
          <>
            <circle cx="17" cy="18.5" r="8" fill={fg} fillOpacity="0.16" stroke={fg} strokeWidth="1.75" />
            <circle cx="15" cy="16.5" r="1.5" fill={fg} fillOpacity="0.65" />
            <circle cx="19.5" cy="19.5" r="1.8" fill={fg} fillOpacity="0.5" />
            <path d="M23.5 13.5L28 9" stroke={fg} strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {motif === 'steam' && (
          <>
            <path d="M10 21C10 24.3 13.6 26 18 26C22.4 26 26 24.3 26 21H10Z" fill={fg} fillOpacity="0.16" stroke={fg} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M14 16C14 14 15.2 13 14.5 11" stroke={fg} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M18 16.5C18 14 19.2 12.8 18.5 10.5" stroke={fg} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M22 16C22 14 23.2 13 22.5 11" stroke={fg} strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
        {motif === 'cup' && (
          <>
            <path d="M11 13H23V20.5C23 23.8 20.3 26.5 17 26.5C13.7 26.5 11 23.8 11 20.5V13Z" fill={fg} fillOpacity="0.16" stroke={fg} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M23 15.5H25C26.4 15.5 27.5 16.6 27.5 18C27.5 19.4 26.4 20.5 25 20.5H23" stroke={fg} strokeWidth="1.75" strokeLinecap="round" />
            <path d="M14.5 10.5C14.5 9.2 15.5 8.8 15.5 8" stroke={fg} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M18.5 10.5C18.5 9.2 19.5 8.8 19.5 8" stroke={fg} strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {motif === 'plate' && (
          <>
            <circle cx="18" cy="18" r="9" fill={fg} fillOpacity="0.12" stroke={fg} strokeWidth="1.75" />
            <circle cx="18" cy="18" r="5" stroke={fg} strokeWidth="1.4" strokeDasharray="2.5 2.5" />
            <circle cx="18" cy="18" r="2" fill={fg} fillOpacity="0.65" />
          </>
        )}
        {motif === 'leaf' && (
          <>
            <path d="M12 24C12 16 17.5 11 25 11C25 18.5 20 24 12 24Z" fill={fg} fillOpacity="0.18" stroke={fg} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M12 24L20.5 15.5" stroke={fg} strokeWidth="1.6" strokeLinecap="round" />
          </>
        )}
      </svg>

      {/* Subtle Indian dietary indicator (square with dot, standard on Indian packaging) */}
      <span
        className="absolute bottom-1 right-1 w-3 h-3 rounded-[3px] bg-white flex items-center justify-center border"
        style={{
          borderColor: isNonVeg ? '#DC2626' : isEgg ? '#D97706' : '#16A34A',
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{
            backgroundColor: isNonVeg ? '#DC2626' : isEgg ? '#D97706' : '#16A34A',
          }}
        />
      </span>
    </div>
  );
}
