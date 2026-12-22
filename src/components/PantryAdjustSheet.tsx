import { useState } from 'react';
import { Minus, Plus, Snowflake, Thermometer, Trash2, Warehouse, X } from 'lucide-react';
import { INGREDIENT_MAP } from '../data/ingredients';
import { getIngredientImage } from '../data/media';
import { getShelfLifeDaysForStorage } from '../data/shelfLife';
import {
  addDaysISO,
  diffDaysISO,
  formatCompactQty,
  getFreshnessCaption,
  getFreshnessRatio,
  toBaseQty,
  toISODate,
} from '../domain/pantryEngine';
import { PantryStockItem, StorageType } from '../domain/types';
import { BaskitImage } from './BaskitImage';

interface PantryAdjustSheetProps {
  stockItem: PantryStockItem;
  onClose: () => void;
  onSave: (stockId: string, patch: { quantityRemaining: number; storageType: StorageType }) => void;
  onRemove: (stockId: string) => void;
}

const STORAGE_OPTIONS: Array<{ id: StorageType; label: string; icon: typeof Warehouse }> = [
  { id: 'Pantry', label: 'Pantry', icon: Warehouse },
  { id: 'Fridge', label: 'Fridge', icon: Thermometer },
  { id: 'Freezer', label: 'Freezer', icon: Snowflake },
];

export function PantryAdjustSheet({
  stockItem,
  onClose,
  onSave,
  onRemove,
}: PantryAdjustSheetProps) {
  const cat = INGREDIENT_MAP[stockItem.ingredientId];
  const baseUnit: 'g' | 'ml' | 'pcs' =
    stockItem.unit === 'kg' || stockItem.unit === 'g'
      ? 'g'
      : stockItem.unit === 'L' || stockItem.unit === 'ml'
        ? 'ml'
        : 'pcs';

  const [qty, setQty] = useState<number>(stockItem.quantityRemaining);
  const [storage, setStorage] = useState<StorageType>(stockItem.storageType);

  const nowISO = toISODate();
  const shelfLifeDays = getShelfLifeDaysForStorage(stockItem.ingredientId, storage, cat);
  const previewExpiryISO =
    storage === stockItem.storageType
      ? stockItem.expiryDate
      : addDaysISO(storage === 'Freezer' ? nowISO : stockItem.purchasedDate, shelfLifeDays);

  const previewItem: PantryStockItem = {
    ...stockItem,
    quantityRemaining: qty,
    storageType: storage,
    estimatedShelfLifeDays: shelfLifeDays,
    expiryDate: previewExpiryISO,
  };

  const daysUntilExpiry = diffDaysISO(nowISO, previewExpiryISO);
  const daysSincePurchase = Math.max(0, diffDaysISO(stockItem.purchasedDate, nowISO));
  const ratio = getFreshnessRatio(previewItem, nowISO);

  const stepSize =
    stockItem.unit === 'pcs'
      ? 1
      : stockItem.unit === 'kg' || stockItem.unit === 'L'
        ? 0.1
        : qty >= 200
          ? 50
          : 25;

  const adjustQty = (delta: number) => {
    setQty((prev) => {
      const next = Math.round((prev + delta) * 10) / 10;
      return Math.max(0, next);
    });
  };

  const barColor =
    daysUntilExpiry < 0
      ? 'bg-rose-500'
      : daysUntilExpiry <= 2
        ? 'bg-amber-500'
        : 'bg-[#16A34A]';

  const captionColor =
    daysUntilExpiry < 0
      ? 'text-rose-600 dark:text-rose-400'
      : daysUntilExpiry <= 2
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-emerald-700 dark:text-emerald-400';

  const displayQty = formatCompactQty(toBaseQty(qty, stockItem.unit), baseUnit);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pantry-adjust-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-sheet w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shrink-0">
              <BaskitImage
                src={getIngredientImage(stockItem.ingredientId)}
                alt={stockItem.ingredientName}
                containerClassName="w-full h-full"
                eager
              />
            </div>
            <div className="min-w-0">
              <h2
                id="pantry-adjust-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                {stockItem.ingredientName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {stockItem.category}
                {stockItem.sourcePlanName ? ` · From ${stockItem.sourcePlanName}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close pantry adjuster"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quantity Stepper */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 text-center">
            Remaining at home
          </p>
          <div className="mt-3 flex items-center justify-center gap-6">
            <button
              type="button"
              aria-label="Decrease remaining quantity"
              onClick={() => adjustQty(-stepSize)}
              className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] flex items-center justify-center text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="text-3xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums min-w-[96px] text-center">
              {displayQty}
            </span>
            <button
              type="button"
              aria-label="Increase remaining quantity"
              onClick={() => adjustQty(stepSize)}
              className="w-11 h-11 rounded-full bg-[#2563EB] hover:bg-blue-700 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Storage Switcher (automatically extends shelf life when moved to Freezer) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">Storage location</span>
            {storage === 'Freezer' && stockItem.storageType !== 'Freezer' && (
              <span className="font-medium text-[#2563EB] dark:text-blue-400">
                Extends to ~{shelfLifeDays} days
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STORAGE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = storage === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStorage(opt.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#2563EB] text-[#2563EB] dark:text-blue-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Freshness Countdown Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className={`font-medium ${captionColor}`}>
              {getFreshnessCaption(daysUntilExpiry, daysSincePurchase)}
            </span>
            <span className="text-slate-400 tabular-nums">
              {stockItem.purchasedDate}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
              style={{ width: `${Math.max(4, Math.round(ratio * 100))}%` }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onRemove(stockItem.id);
              onClose();
            }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:border-rose-200 hover:text-rose-600 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Mark as finished
          </button>
          <button
            type="button"
            onClick={() => {
              if (qty <= 0) {
                onRemove(stockItem.id);
              } else {
                onSave(stockItem.id, { quantityRemaining: qty, storageType: storage });
              }
              onClose();
            }}
            className="flex-1 py-3 px-4 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}
