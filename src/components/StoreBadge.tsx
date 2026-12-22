import { Store } from 'lucide-react';
import { STORE_MAP } from '../data/stores';
import { StoreId } from '../domain/types';

interface StoreBadgeProps {
  storeId: StoreId;
  size?: 'sm' | 'md';
}

/**
 * Clean white rounded containers with authentic, recognizable brand marks
 * for every Indian quick-commerce app and supermarket chain in Baskit.
 */
export function StoreBadge({ storeId, size = 'sm' }: StoreBadgeProps) {
  const store = STORE_MAP[storeId];
  const isMd = size === 'md';
  const boxClass = isMd ? 'w-11 h-11 rounded-xl p-1' : 'w-7 h-7 rounded-lg p-[2px]';

  const renderBrandMark = () => {
    switch (storeId) {
      case StoreId.Blinkit:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#F8CB46" />
            <text
              x="24"
              y="26"
              textAnchor="middle"
              fill="#1C1C1C"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="11.5"
              letterSpacing="-0.5"
            >
              blink
            </text>
            <text
              x="24"
              y="36.5"
              textAnchor="middle"
              fill="#0C831F"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="11.5"
              letterSpacing="-0.3"
            >
              it
            </text>
          </svg>
        );

      case StoreId.Instamart:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#FC8019" />
            <path
              d="M24 10c-5.8 0-10.5 4.5-10.5 10.1 0 6.5 7.6 13.7 9.7 16.5.4.6 1.2.6 1.6 0 2.1-2.8 9.7-10 9.7-16.5C34.5 14.5 29.8 10 24 10zm0 14.2a4.1 4.1 0 110-8.2 4.1 4.1 0 010 8.2z"
              fill="#FFFFFF"
            />
          </svg>
        );

      case StoreId.Zepto:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#3B0B6E" />
            <text
              x="24"
              y="30"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="13.5"
              letterSpacing="-0.6"
            >
              zepto
            </text>
            <path d="M12 34.5h24" stroke="#FF3269" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        );

      case StoreId.BigBasket:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#689F38" />
            <text
              x="16.5"
              y="31"
              textAnchor="middle"
              fill="#E53935"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="900"
              fontSize="20"
            >
              b
            </text>
            <text
              x="31.5"
              y="31"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="900"
              fontSize="20"
            >
              b
            </text>
            <path d="M9 36.5h30" stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.65" strokeLinecap="round" />
          </svg>
        );

      case StoreId.DMart:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#0B7A3E" />
            <path
              d="M9 21l15-10 15 10"
              stroke="#FACC15"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <text
              x="24"
              y="33.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="11.5"
              letterSpacing="-0.3"
            >
              DMart
            </text>
          </svg>
        );

      case StoreId.RelianceSmart:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#0A3A82" />
            <rect x="6" y="13" width="36" height="22" rx="4" fill="#E31E24" />
            <text
              x="24"
              y="28"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="9.8"
              letterSpacing="0.2"
            >
              SMART
            </text>
          </svg>
        );

      case StoreId.Lulu:
        return (
          <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
            <rect width="48" height="48" rx="10" fill="#007A3D" />
            <text
              x="24"
              y="28"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="13.5"
              letterSpacing="-0.3"
            >
              LuLu
            </text>
            <path d="M12 33.5h24" stroke="#E31837" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );

      case StoreId.LocalKirana:
      default:
        return (
          <div className="w-full h-full rounded-md bg-[#EFF6FF] flex items-center justify-center text-[#2563EB]">
            <Store className={isMd ? 'w-5 h-5' : 'w-3.5 h-3.5'} strokeWidth={2.2} />
          </div>
        );
    }
  };

  return (
    <span
      className={`${boxClass} inline-flex items-center justify-center shrink-0 bg-white border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xs`}
      title={store.name}
      aria-hidden="true"
    >
      {renderBrandMark()}
    </span>
  );
}
