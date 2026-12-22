import { STORE_MAP } from '../data/stores';
import { StoreId } from '../domain/types';

interface StoreBadgeProps {
  storeId: StoreId;
  size?: 'sm' | 'md';
}

export function StoreBadge({ storeId, size = 'sm' }: StoreBadgeProps) {
  const store = STORE_MAP[storeId];
  const dim = size === 'sm' ? 'w-7 h-7 text-[10px] rounded-lg' : 'w-10 h-10 text-xs rounded-xl';

  return (
    <span
      className={`${dim} inline-flex items-center justify-center font-bold tracking-tight shrink-0 border border-black/5`}
      style={{
        backgroundColor: store.tintHex,
        color: store.accentHex,
      }}
      aria-hidden="true"
    >
      {store.monogram}
    </span>
  );
}
