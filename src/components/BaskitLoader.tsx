interface BaskitLoaderProps {
  /** Increments as each checklist step drops into the basket (0, 1, 2, 3). */
  phase: number;
}

/**
 * Minimalist Baskit thinking animation:
 * Small geometric produce items fall smoothly inside the open top of the Baskit
 * (clipped behind the basket front rim), causing the Baskit mark to dip and swing
 * with damped pendulum motion until it settles cleanly to a stop.
 */
export function BaskitLoader({ phase }: BaskitLoaderProps) {
  const settled = phase >= 3;
  const swingKey = phase === 0 ? 'idle' : `swing-${phase}`;

  return (
    <div
      className="relative flex flex-col items-center justify-center w-40 h-40 mx-auto select-none"
      role="status"
      aria-label={settled ? 'Plan ready' : 'Packing your meal plan into Baskit'}
    >
      {/* Whole swinging Baskit icon mark (handle + basket body + interior pocket) */}
      <div
        key={swingKey}
        className={`relative ${phase > 0 ? 'baskit-swing-settle' : ''}`}
        style={{ willChange: 'transform' }}
      >
        <div className="relative w-[96px] h-[96px] rounded-[26px] bg-[#1C45B8] flex items-center justify-center shadow-[0_16px_34px_-12px_rgba(28,69,184,0.48)] overflow-hidden">
          <svg
            width="70"
            height="70"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="overflow-visible"
          >
            {/* Layer 1 (Back): Leaf + dome arch handle */}
            <g className={phase > 0 ? 'baskit-leaf-settle' : ''}>
              <path
                d="M52 25C53 16 61 11 69 11C69 19 63 26 52 26Z"
                stroke="#FFFFFF"
                strokeWidth="6.5"
                strokeLinejoin="round"
                fill="none"
              />
            </g>
            <path
              d="M29 48C29 35 38.5 26 50 26C61.5 26 71 35 71 48"
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>

          {/* Layer 2 (Middle): Falling grocery item clipped neatly behind the basket rim */}
          {!settled && (
            <div
              key={`drop-${phase}`}
              className="baskit-drop-1 absolute top-[6px] pointer-events-none"
              style={{ left: phase % 2 === 0 ? '40%' : '48%' }}
            >
              {phase === 0 && (
                <span className="block w-4 h-4 rounded-full bg-amber-300 shadow-xs" />
              )}
              {phase === 1 && (
                <span className="block w-4 h-4 rounded-full bg-emerald-300 shadow-xs" />
              )}
              {phase === 2 && (
                <span className="block w-4 h-4 rounded-[5px] bg-sky-200 shadow-xs" />
              )}
            </div>
          )}

          {/* Layer 3 (Front): Solid blue-backed basket front hides items once they pass the rim */}
          <svg
            width="70"
            height="70"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="absolute pointer-events-none"
          >
            <path
              d="M17 48H83L75.5 76C74.5 79.5 71.5 82 67.5 82H32.5C28.5 82 25.5 79.5 24.5 76L17 48Z"
              fill="#1C45B8"
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path
              d="M32 58H68C66.5 68 59 73.5 50 73.5C41 73.5 33.5 68 32 58Z"
              stroke="#FFFFFF"
              strokeWidth="6.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* Subtle grounded shadow pulsing in sync with the basket dip */}
      <span
        key={`shadow-${swingKey}`}
        className={`mt-4 block w-16 h-2 rounded-full bg-slate-900/18 dark:bg-black/45 ${
          phase > 0 ? 'baskit-shadow-pulse' : ''
        }`}
        aria-hidden="true"
      />
    </div>
  );
}
