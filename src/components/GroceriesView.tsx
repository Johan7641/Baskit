import { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Home as HomeIcon,
  MessageCircle,
  RefreshCw,
  ShoppingBasket,
  X,
} from 'lucide-react';
import { CATEGORY_FALLBACK_BG, getIngredientImage } from '../data/media';
import { STORE_MAP, buildStoreDeepLinkHref } from '../data/stores';
import {
  formatFreshnessLabel,
  formatINR,
  formatStoreGroceryList,
  formatWhatsAppGroceryList,
} from '../domain/engine';
import {
  ConsolidatedGroceryItem,
  GroceryCategory,
  LivePriceSnapshot,
  PantryStockItem,
  PriceCompareMode,
  StockStatus,
  StoreComparisonSummary,
  StoreId,
  StorageType,
} from '../domain/types';
import {
  diffDaysISO,
  formatCompactQty,
  formatStockItemQty,
  getFreshnessCaption,
  getFreshnessRatio,
  toISODate,
} from '../domain/pantryEngine';
import { BaskitImage } from './BaskitImage';
import { PantryAdjustSheet } from './PantryAdjustSheet';
import { StoreBadge } from './StoreBadge';

type GroceryTab = 'list' | 'compare';
type ListFilter = 'all' | 'remaining' | 'bought' | 'at_home' | 'store';

interface GroceriesViewProps {
  items: ConsolidatedGroceryItem[];
  comparison: StoreComparisonSummary;
  boughtIds: Set<string>;
  alreadyHaveIds: Set<string>;
  pantryStock: PantryStockItem[];
  compareMode: PriceCompareMode;
  priceSnapshotSource: LivePriceSnapshot['source'];
  lastSyncedAt: string | null;
  isRefreshingPrices: boolean;
  onRefreshPrices: () => void;
  onChangeCompareMode: (mode: PriceCompareMode) => void;
  onToggleBought: (id: string) => void;
  onToggleAlreadyHave: (id: string) => void;
  onSetPantryOverride: (ingredientId: string, mode: 'buy_fresh' | 'use_home' | null) => void;
  onUpdatePantryStock: (
    stockId: string,
    patch: { quantityRemaining?: number; storageType?: StorageType },
  ) => void;
  onRemovePantryStock: (stockId: string) => void;
  onConfirmUseHomeStock: (item: ConsolidatedGroceryItem) => void;
  onMarkAllBought: () => void;
  onClearBought: () => void;
  onStartNewPlan: () => void;
}

export function GroceriesView({
  items,
  comparison,
  boughtIds,
  alreadyHaveIds,
  pantryStock,
  compareMode,
  priceSnapshotSource,
  lastSyncedAt,
  isRefreshingPrices,
  onRefreshPrices,
  onChangeCompareMode,
  onToggleBought,
  onToggleAlreadyHave,
  onSetPantryOverride,
  onUpdatePantryStock,
  onRemovePantryStock,
  onConfirmUseHomeStock,
  onMarkAllBought,
  onClearBought,
  onStartNewPlan,
}: GroceriesViewProps) {
  const [subTab, setSubTab] = useState<GroceryTab>('list');
  const [filter, setFilter] = useState<ListFilter>('all');
  const [showShareModal, setShowShareModal] = useState(false);
  const [adjustingStockId, setAdjustingStockId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedStoreId, setCopiedStoreId] = useState<StoreId | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const touchStartYRef = useRef<number | null>(null);

  const isAutoCovered = (i: ConsolidatedGroceryItem): boolean =>
    Boolean(i.pantryMatch && i.netQtyToBuy <= 0 && i.pantryMatch.overrideMode !== 'buy_fresh');

  const remainingItems = useMemo(
    () =>
      items.filter(
        (i) =>
          !boughtIds.has(i.ingredientId) &&
          !alreadyHaveIds.has(i.ingredientId) &&
          !isAutoCovered(i),
      ),
    [items, boughtIds, alreadyHaveIds],
  );
  const boughtItems = useMemo(
    () => items.filter((i) => boughtIds.has(i.ingredientId)),
    [items, boughtIds],
  );
  const pantryItems = useMemo(
    () =>
      items.filter(
        (i) => alreadyHaveIds.has(i.ingredientId) || isAutoCovered(i),
      ),
    [items, alreadyHaveIds],
  );

  // At Home filter shows every item with active leftover stock (fresh, partial, expiring, expired)
  // plus any grocery item manually marked alreadyHave
  const atHomeCount = pantryStock.length;

  const adjustingStock = useMemo(
    () => pantryStock.find((s) => s.id === adjustingStockId) ?? null,
    [pantryStock, adjustingStockId],
  );

  const remainingTotal = remainingItems.reduce((sum, i) => sum + i.estimatedPrice, 0);

  const filteredItems = useMemo(() => {
    if (filter === 'remaining') return remainingItems;
    if (filter === 'bought') return boughtItems;
    if (filter === 'at_home') {
      return items.filter(
        (i) => Boolean(i.pantryMatch) || alreadyHaveIds.has(i.ingredientId),
      );
    }
    return items;
  }, [filter, items, remainingItems, boughtItems, alreadyHaveIds]);

  const groupedByCategory = useMemo(() => {
    const groups = new Map<GroceryCategory, ConsolidatedGroceryItem[]>();
    for (const item of filteredItems) {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    }
    return Array.from(groups.entries());
  }, [filteredItems]);

  const groupedByStore = useMemo(() => {
    const groups = new Map<StoreId, ConsolidatedGroceryItem[]>();
    for (const item of filteredItems) {
      const list = groups.get(item.assignedStore) ?? [];
      list.push(item);
      groups.set(item.assignedStore, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);
  }, [filteredItems]);

  const whatsappText = useMemo(
    () => formatWhatsAppGroceryList(items, alreadyHaveIds, boughtIds, comparison),
    [items, alreadyHaveIds, boughtIds, comparison],
  );

  const freshnessText = formatFreshnessLabel(
    lastSyncedAt,
    priceSnapshotSource === 'offline_estimate',
  );
  const isOfflineEstimate = priceSnapshotSource === 'offline_estimate';

  const handleCopyList = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
    } catch {
      // Fallback confirmation when clipboard API is restricted in iframe
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyStoreList = async (storeId: StoreId) => {
    const text = formatStoreGroceryList(storeId, items, alreadyHaveIds, boughtIds);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Graceful fallback
    }
    setCopiedStoreId(storeId);
    window.setTimeout(() => setCopiedStoreId((prev) => (prev === storeId ? null : prev)), 2000);
  };

  const getStoreFirstQuery = (storeId: StoreId): string => {
    const match = remainingItems.find((i) => i.assignedStore === storeId)
      ?? items.find((i) => i.assignedStore === storeId);
    return match?.name ?? 'groceries';
  };

  // Touch pull-to-refresh gesture for mobile web & Android WebView
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 4 && !isRefreshingPrices) {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    } else {
      touchStartYRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null || isRefreshingPrices) return;
    const currentY = e.touches[0]?.clientY ?? touchStartYRef.current;
    const delta = currentY - touchStartYRef.current;
    if (delta > 0) {
      setPullDistance(Math.min(72, delta * 0.6));
    }
  };

  const handleTouchEnd = () => {
    if (pullDistance >= 48 && !isRefreshingPrices) {
      onRefreshPrices();
    }
    touchStartYRef.current = null;
    setPullDistance(0);
  };

  if (items.length === 0 && pantryStock.length === 0) {
    return (
      <section className="max-w-lg mx-auto py-10 sm:py-16 px-4 text-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] p-8 sm:p-10">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 flex items-center justify-center text-[#2563EB] dark:text-blue-400">
            <ShoppingBasket className="w-7 h-7" strokeWidth={1.75} />
          </div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100 mt-5">
            You&rsquo;re all clear!
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
            Nothing to buy here right now. Once you create a meal plan, your combined ingredients and cheapest store split will appear automatically.
          </p>
          <button
            type="button"
            onClick={onStartNewPlan}
            className="mt-6 px-6 py-3.5 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Plan a meal →
          </button>
        </div>
      </section>
    );
  }

  const topTwoStores = comparison.splitBreakdown
    .slice(0, 2)
    .map((s) => STORE_MAP[s.storeId].shortName)
    .join(' + ');

  return (
    <div
      className="space-y-4 pb-20 md:pb-6"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh indicator (visible only when pulling on touch devices) */}
      {pullDistance > 8 && (
        <div
          className="flex items-center justify-center gap-2 text-xs font-medium text-[#2563EB] dark:text-blue-400 transition-all"
          style={{ height: `${Math.round(pullDistance)}px` }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${pullDistance >= 48 ? 'animate-spin' : ''}`} />
          <span>{pullDistance >= 48 ? 'Release to refresh prices' : 'Pull down to refresh prices'}</span>
        </div>
      )}

      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            Groceries
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {remainingItems.length} to buy · {boughtItems.length} bought
            {pantryItems.length > 0 ? ` · ${pantryItems.length} already at home` : ''}
          </p>
        </div>

        {/* Segmented Pill Switcher: To-Buy List | Compare Stores */}
        <div
          role="tablist"
          aria-label="Grocery view mode"
          className="inline-flex p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800 self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'list'}
            onClick={() => setSubTab('list')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'list'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            To-Buy List
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'compare'}
            onClick={() => setSubTab('compare')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'compare'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Compare Stores
          </button>
        </div>
      </div>

      {/* Price Sync Freshness Row + Manual Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {isOfflineEstimate ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-900/60 px-2.5 py-0.5 rounded-full">
              Offline estimate
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
              {priceSnapshotSource === 'cached' ? `Cached · ${freshnessText}` : freshnessText}
            </span>
          )}
          <span className="hidden sm:inline text-slate-400">
            · Pack-rounded prices
          </span>
        </div>

        <button
          type="button"
          onClick={onRefreshPrices}
          disabled={isRefreshingPrices}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#2563EB] ${isRefreshingPrices ? 'animate-spin' : ''}`} />
          {isRefreshingPrices ? 'Refreshing…' : 'Refresh Prices'}
        </button>
      </div>

      {/* Compact Savings Banner */}
      <div className="rounded-[18px] bg-[#F0FDF4] dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 px-4 py-3.5 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#16A34A] dark:text-emerald-400 tabular-nums">
          {compareMode === PriceCompareMode.SingleStore
            ? `Best Single Store: ${comparison.singleBestStore.storeName} · Saved ${formatINR(comparison.savingsVsHighest)}`
            : `Cheapest Split: ${topTwoStores || 'Multi-Store'} · Saved ${formatINR(comparison.savingsVsHighest)}`}
        </p>
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
          {formatINR(comparison.activeTotal)}
        </span>
      </div>

      {subTab === 'list' ? (
        <div className="lg:grid lg:grid-cols-12 lg:gap-6 lg:items-start space-y-4 lg:space-y-0">
          {/* Left column: Filters + Grouped Grocery List */}
          <div className="lg:col-span-8 space-y-4">
            {/* Filter Pills + Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full">
                {[
                  { id: 'all' as const, label: `All (${items.length})` },
                  { id: 'remaining' as const, label: `Remaining (${remainingItems.length})` },
                  { id: 'bought' as const, label: `Bought (${boughtItems.length})` },
                  { id: 'at_home' as const, label: `At Home (${atHomeCount})` },
                  { id: 'store' as const, label: 'By Store' },
                ].map((pill) => {
                  const active = filter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setFilter(pill.id)}
                      className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                        active
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs font-medium">
                {boughtItems.length < remainingItems.length + boughtItems.length && (
                  <button
                    type="button"
                    onClick={onMarkAllBought}
                    className="text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Mark all bought
                  </button>
                )}
                {boughtItems.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearBought}
                    className="text-slate-500 dark:text-slate-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Reset checks
                  </button>
                )}
              </div>
            </div>

            {/* Grouped Grocery List */}
            {filter === 'at_home' ? (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between px-1">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Home Pantry &amp; Leftovers
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {pantryStock.length} {pantryStock.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {pantryStock.length === 0 ? (
                  <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      No leftover stock saved yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-xs mx-auto leading-relaxed">
                      Whenever you check off a grocery item whose pack size exceeds what your recipes need, Baskit saves the surplus here with a freshness countdown.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {pantryStock
                      .slice()
                      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
                      .map((stock) => {
                        const nowISO = toISODate();
                        const daysLeft = diffDaysISO(nowISO, stock.expiryDate);
                        const daysSince = Math.max(0, diffDaysISO(stock.purchasedDate, nowISO));
                        const ratio = getFreshnessRatio(stock, nowISO);
                        const barColor =
                          daysLeft < 0
                            ? 'bg-rose-500'
                            : daysLeft <= 2
                              ? 'bg-amber-500'
                              : 'bg-[#16A34A]';
                        const captionColor =
                          daysLeft < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : daysLeft <= 2
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400';

                        return (
                          <div key={stock.id} className="px-4 py-3.5 flex items-start gap-3">
                            <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shrink-0">
                              <BaskitImage
                                src={getIngredientImage(stock.ingredientId)}
                                alt={stock.ingredientName}
                                containerClassName="w-full h-full"
                                eager
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {stock.ingredientName}
                                  </p>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {stock.storageType}
                                    {stock.sourcePlanName ? ` · From ${stock.sourcePlanName}` : ''}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setAdjustingStockId(stock.id)}
                                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                                    daysLeft < 0
                                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-100'
                                      : daysLeft <= 2
                                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                                        : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-100'
                                  }`}
                                >
                                  {formatStockItemQty(stock)} left
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className={`font-medium ${captionColor}`}>
                                  {getFreshnessCaption(daysLeft, daysSince)}
                                </span>
                                <div className="flex items-center gap-3 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => setAdjustingStockId(stock.id)}
                                    className="text-[#2563EB] dark:text-blue-400 font-medium hover:underline cursor-pointer"
                                  >
                                    Adjust
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRemovePantryStock(stock.id)}
                                    className="text-slate-500 dark:text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >
                                    Discard
                                  </button>
                                </div>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                                  style={{ width: `${Math.max(5, Math.round(ratio * 100))}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            ) : filter === 'store'
              ? groupedByStore.map(([storeId, storeItems]) => {
                  const storeInfo = STORE_MAP[storeId];
                  const subtotal = storeItems
                    .filter((i) => !alreadyHaveIds.has(i.ingredientId) && !isAutoCovered(i))
                    .reduce((s, i) => s + i.estimatedPrice, 0);
                  const canOpenApp = Boolean(storeInfo.webSearchUrlTemplate);
                  const deepLinkHref = buildStoreDeepLinkHref(storeId, getStoreFirstQuery(storeId));
                  const isCopied = copiedStoreId === storeId;

                  return (
                    <section key={storeId} className="space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <StoreBadge storeId={storeId} size="sm" />
                          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {storeInfo.name}
                          </h2>
                          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {storeItems.length} {storeItems.length === 1 ? 'item' : 'items'} · {formatINR(subtotal)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyStoreList(storeId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                            {isCopied ? 'Copied!' : 'Copy Store List'}
                          </button>
                          {canOpenApp && (
                            <a
                              href={deepLinkHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              Open in {storeInfo.shortName} →
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                        {storeItems.map((item, idx) => (
                          <GroceryRow
                            key={item.ingredientId}
                            item={item}
                            eager={idx < 6}
                            isBought={boughtIds.has(item.ingredientId)}
                            isAlreadyHave={alreadyHaveIds.has(item.ingredientId)}
                            onToggleBought={() => onToggleBought(item.ingredientId)}
                            onToggleAlreadyHave={() => onToggleAlreadyHave(item.ingredientId)}
                            onOpenPantryAdjust={(stockId) => setAdjustingStockId(stockId)}
                            onSetPantryOverride={(mode) => onSetPantryOverride(item.ingredientId, mode)}
                            onDiscardPantryStock={onRemovePantryStock}
                            onConfirmUseHome={() => onConfirmUseHomeStock(item)}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })
              : groupedByCategory.map(([category, catItems], groupIdx) => (
                  <section key={category} className="space-y-2">
                    <div className="flex items-baseline justify-between px-1">
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {category}
                      </h2>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {catItems.length} items
                      </span>
                    </div>
                    <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                      {catItems.map((item, itemIdx) => (
                        <GroceryRow
                          key={item.ingredientId}
                          item={item}
                          eager={groupIdx === 0 && itemIdx < 6}
                          isBought={boughtIds.has(item.ingredientId)}
                          isAlreadyHave={alreadyHaveIds.has(item.ingredientId)}
                          onToggleBought={() => onToggleBought(item.ingredientId)}
                          onToggleAlreadyHave={() => onToggleAlreadyHave(item.ingredientId)}
                          onOpenPantryAdjust={(stockId) => setAdjustingStockId(stockId)}
                          onSetPantryOverride={(mode) => onSetPantryOverride(item.ingredientId, mode)}
                          onDiscardPantryStock={onRemovePantryStock}
                          onConfirmUseHome={() => onConfirmUseHomeStock(item)}
                        />
                      ))}
                    </div>
                  </section>
                ))}
          </div>

          {/* Right column (Desktop sticky Order Summary & Store Split) */}
          <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Remaining to buy</p>
                <p className="text-3xl font-bold tracking-[-0.02em] text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                  {formatINR(remainingTotal)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {remainingItems.length} left · {boughtItems.length} bought · {pantryItems.length} in pantry
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Store split summary</span>
                  <button
                    type="button"
                    onClick={() => setSubTab('compare')}
                    className="text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Compare all →
                  </button>
                </div>
                {comparison.splitBreakdown.slice(0, 4).map((bucket) => {
                  const storeInfo = STORE_MAP[bucket.storeId];
                  const canOpen = Boolean(storeInfo.webSearchUrlTemplate);
                  const isCopied = copiedStoreId === bucket.storeId;
                  return (
                    <div key={bucket.storeId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <StoreBadge storeId={bucket.storeId} size="sm" />
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                            {bucket.storeName}
                          </span>
                          <span className="text-slate-400 tabular-nums">({bucket.itemCount})</span>
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                          {formatINR(bucket.subtotal)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 pl-9 text-[11px]">
                        {canOpen && (
                          <a
                            href={buildStoreDeepLinkHref(bucket.storeId, getStoreFirstQuery(bucket.storeId))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#2563EB] dark:text-blue-400 hover:underline"
                          >
                            Open in {storeInfo.shortName}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyStoreList(bucket.storeId)}
                          className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {isCopied ? 'Copied!' : 'Copy list'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                Share List via WhatsApp
              </button>
            </div>

            <div className="rounded-[18px] bg-[#F0FDF4] dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 px-4 py-3">
              <p className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 tabular-nums">
                Saving {formatINR(comparison.savingsVsHighest)} vs highest store
              </p>
              <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                Single best store: {comparison.singleBestStore.storeName} ({formatINR(comparison.singleBestStore.totalPrice)})
              </p>
            </div>
          </aside>

          {/* Sticky summary bar + green WhatsApp share button (mobile/tablet only) */}
          <div className="lg:hidden sticky bottom-[72px] md:bottom-4 z-20 rounded-[20px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 p-3.5 sm:px-5 flex items-center justify-between gap-3 shadow-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Remaining to buy</p>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatINR(remainingTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#16A34A] hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Share List via WhatsApp
            </button>
          </div>
        </div>
      ) : (
        /* ── COMPARE STORES VIEW ─────────────────────────────────────────── */
        <div className="space-y-5">
          {/* 3 Mode Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: PriceCompareMode.CheapestSplit, label: 'Cheapest Split (Recommended)' },
              { id: PriceCompareMode.SingleStore, label: 'Single Cheapest Store' },
              { id: PriceCompareMode.PreferredOnly, label: 'Preferred Stores Only' },
            ].map((m) => {
              const active = compareMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeCompareMode(m.id)}
                  className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Active strategy summary with One-Tap Checkout & Copy Store List */}
          {compareMode !== PriceCompareMode.SingleStore && (
            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Your optimized basket split
                </h2>
                <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 tabular-nums">
                  Saves {formatINR(comparison.savingsVsSingleBest)} vs best single store
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {comparison.splitBreakdown.map((bucket) => {
                  const storeInfo = STORE_MAP[bucket.storeId];
                  const canOpen = Boolean(storeInfo.webSearchUrlTemplate);
                  const isCopied = copiedStoreId === bucket.storeId;

                  return (
                    <div
                      key={bucket.storeId}
                      className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <StoreBadge storeId={bucket.storeId} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {bucket.storeName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {bucket.itemCount} {bucket.itemCount === 1 ? 'item' : 'items'}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatINR(bucket.subtotal)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {canOpen && (
                          <a
                            href={buildStoreDeepLinkHref(bucket.storeId, getStoreFirstQuery(bucket.storeId))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            Open in {storeInfo.shortName} →
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleCopyStoreList(bucket.storeId)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap ${
                            canOpen ? '' : 'flex-1'
                          }`}
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCopied ? 'Copied!' : 'Copy List'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full 8-Store Price Ranking */}
          <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Full basket across 8 Indian stores
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {comparison.singleBestStore.itemCount} items
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {comparison.allStoreTotals.map((st, idx) => {
                const maxTotal = comparison.highestStoreTotal || 1;
                const widthPct = Math.round((st.totalPrice / maxTotal) * 100);
                const isBest = idx === 0;
                const delta = st.totalPrice - comparison.cheapestSplitTotal;
                const info = STORE_MAP[st.storeId];

                return (
                  <div key={st.storeId} className="px-5 py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <StoreBadge storeId={st.storeId} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {st.storeName}
                            {isBest && (
                              <span className="text-xs font-medium text-[#16A34A] dark:text-emerald-400">
                                {' · '}Cheapest single store
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {info.channel} · {info.deliveryNote}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatINR(st.totalPrice)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {delta > 0 ? `+${formatINR(delta)} vs split` : 'Best price'}
                        </p>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isBest ? 'bg-[#16A34A]' : 'bg-[#2563EB]/70'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Price Accuracy Disclaimer */}
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center px-4 leading-relaxed">
            Final checkout price may vary slightly due to delivery fees, surge pricing, or active app coupons.
          </p>
        </div>
      )}

      {/* WhatsApp Share Modal (iframe-safe copy & preview) */}
      {showShareModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowShareModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="whatsapp-share-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-sheet w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-h-[85dvh] flex flex-col"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 id="whatsapp-share-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Share via WhatsApp
              </h3>
              <button
                type="button"
                aria-label="Close share dialog"
                onClick={() => setShowShareModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Formatted checklist grouped by store and exact pack size (on Android, this opens <code className="font-mono">Intent.ACTION_SEND</code> directly into WhatsApp).
            </p>
            <pre className="flex-1 overflow-y-auto rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
              {whatsappText}
            </pre>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyList()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied checklist!' : 'Copy for WhatsApp'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Open WA
              </a>
            </div>
          </div>
        </div>
      )}
      {/* Quick Stock Adjuster Bottom Sheet */}
      {adjustingStock && (
        <PantryAdjustSheet
          stockItem={adjustingStock}
          onClose={() => setAdjustingStockId(null)}
          onSave={onUpdatePantryStock}
          onRemove={onRemovePantryStock}
        />
      )}
    </div>
  );
}

interface GroceryRowProps {
  item: ConsolidatedGroceryItem;
  eager?: boolean;
  isBought: boolean;
  isAlreadyHave: boolean;
  onToggleBought: () => void;
  onToggleAlreadyHave: () => void;
  onOpenPantryAdjust: (stockId: string) => void;
  onSetPantryOverride: (mode: 'buy_fresh' | 'use_home' | null) => void;
  onDiscardPantryStock: (stockId: string) => void;
  onConfirmUseHome: () => void;
}

function GroceryRow({
  item,
  eager = false,
  isBought,
  isAlreadyHave,
  onToggleBought,
  onToggleAlreadyHave,
  onOpenPantryAdjust,
  onSetPantryOverride,
  onDiscardPantryStock,
  onConfirmUseHome,
}: GroceryRowProps) {
  const pm = item.pantryMatch;
  const isCoveredFresh =
    Boolean(pm) &&
    pm!.overrideMode !== 'buy_fresh' &&
    (pm!.status === 'covered_fresh' ||
      (pm!.status === 'expiring_soon' && pm!.overrideMode === 'use_home' && item.netQtyToBuy <= 0));
  const isPartialFresh =
    Boolean(pm) &&
    pm!.overrideMode !== 'buy_fresh' &&
    (pm!.status === 'partial_fresh' ||
      (pm!.status === 'expiring_soon' && pm!.overrideMode === 'use_home' && item.netQtyToBuy > 0));
  const isExpiringWarn =
    Boolean(pm) && pm!.status === 'expiring_soon' && pm!.overrideMode !== 'use_home';
  const isExpiredWarn = Boolean(pm) && pm!.status === 'expired';

  const checked = isBought || isCoveredFresh;
  const dimmed = isBought || isAlreadyHave || isCoveredFresh;

  const stockMeta =
    item.stockStatus === StockStatus.OutOfStock
      ? { label: 'Out of Stock', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' }
      : item.stockStatus === StockStatus.LowStock
        ? { label: 'Low Stock', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-400' }
        : { label: 'In Stock', dot: 'bg-[#16A34A]', text: 'text-emerald-700 dark:text-emerald-400' };

  return (
    <div className={`flex items-start gap-3 px-4 py-3.5 transition-opacity ${dimmed ? 'opacity-75' : ''}`}>
      {/* Circular checkbox */}
      <button
        type="button"
        onClick={onToggleBought}
        aria-label={`Mark ${item.name} as ${checked ? 'not bought' : 'bought'}`}
        className={`mt-2 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          isCoveredFresh
            ? 'bg-[#16A34A] border-[#16A34A] text-white'
            : isBought
              ? 'bg-[#2563EB] border-[#2563EB] text-white'
              : 'border-slate-300 dark:border-slate-600 hover:border-[#2563EB]'
        }`}
      >
        {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      </button>

      {/* Isolated white-background ingredient studio photograph */}
      <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white overflow-hidden shrink-0 mt-0.5">
        <BaskitImage
          src={getIngredientImage(item.ingredientId)}
          alt={item.name}
          containerClassName="w-full h-full"
          fallbackBg={CATEGORY_FALLBACK_BG[item.category]}
          eager={eager}
        />
      </div>

      <div className="min-w-0 flex-1">
        {/* Ingredient Title & Actual Pack Checkout Total */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug ${
                isBought || isAlreadyHave ? 'line-through' : ''
              }`}
            >
              {item.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {item.matchedProductName}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span
              className={`text-sm font-bold tabular-nums block ${
                isCoveredFresh
                  ? 'text-[#16A34A] dark:text-emerald-400'
                  : 'text-slate-900 dark:text-slate-100'
              } ${isAlreadyHave ? 'line-through' : ''}`}
            >
              {isCoveredFresh ? '₹0' : formatINR(item.estimatedPrice)}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {isCoveredFresh
                ? `Saved ${formatINR(pm!.estimatedSavingsINR || item.fullPriceWithoutPantry)}`
                : `${formatINR(item.pricePerPack)}/pack · ${item.pricePerUnitLabel}`}
            </span>
          </div>
        </div>

        {/* Smart Pantry Carryover & Freshness Badges (Cases A / B / C) */}
        {pm && isCoveredFresh && (
          <div className="mt-2 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenPantryAdjust(pm.stockItem.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-[#16A34A] dark:text-emerald-400 hover:bg-emerald-100 transition-colors cursor-pointer tabular-nums"
              >
                <HomeIcon className="w-3 h-3" />
                Already at home · {formatCompactQty(pm.stockQtyBase, item.baseUnit)} left
              </button>
              <span className="text-[11px] text-emerald-700/90 dark:text-emerald-400/90 font-medium">
                {getFreshnessCaption(pm.daysUntilExpiry, pm.daysSincePurchase)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <button
                type="button"
                onClick={onConfirmUseHome}
                className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Confirm prep &amp; deduct {formatCompactQty(item.totalQty, item.baseUnit)}
              </button>
              <button
                type="button"
                onClick={() => onSetPantryOverride('buy_fresh')}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline cursor-pointer"
              >
                Buy fresh anyway
              </button>
            </div>
          </div>
        )}

        {pm && isPartialFresh && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenPantryAdjust(pm.stockItem.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[11px] font-semibold text-[#2563EB] dark:text-blue-300 hover:bg-blue-100 transition-colors cursor-pointer tabular-nums"
            >
              <HomeIcon className="w-3 h-3" />
              {formatCompactQty(pm.stockQtyBase, item.baseUnit)} at home · Need{' '}
              {formatCompactQty(pm.shortfallQtyBase, item.baseUnit)} more
            </button>
            <button
              type="button"
              onClick={() => onSetPantryOverride('buy_fresh')}
              className="text-[11px] text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
            >
              Buy fresh anyway
            </button>
          </div>
        )}

        {pm && isExpiringWarn && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenPantryAdjust(pm.stockItem.id)}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              {getFreshnessCaption(pm.daysUntilExpiry, pm.daysSincePurchase)}
            </button>
            <button
              type="button"
              onClick={() => onSetPantryOverride('use_home')}
              className="text-[11px] font-semibold text-[#16A34A] dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Use home stock
            </button>
            <button
              type="button"
              onClick={() => onSetPantryOverride('buy_fresh')}
              className="text-[11px] text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
            >
              Buy fresh
            </button>
          </div>
        )}

        {pm && isExpiredWarn && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              {getFreshnessCaption(pm.daysUntilExpiry, pm.daysSincePurchase)}
            </span>
            <button
              type="button"
              onClick={() => onDiscardPantryStock(pm.stockItem.id)}
              className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Discard &amp; clear stock
            </button>
          </div>
        )}

        {pm && pm.overrideMode === 'buy_fresh' && (
          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Buying fresh pack instead of home stock</span>
            <button
              type="button"
              onClick={() => onSetPantryOverride(null)}
              className="font-semibold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
            >
              Use home stock
            </button>
          </div>
        )}

        {/* Zero-Mistake Pack Size & Rounding Calculator */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
          <span className="text-slate-500 dark:text-slate-400">
            Needed: <strong className="font-medium text-slate-700 dark:text-slate-300">{item.formattedQty}</strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className="text-slate-700 dark:text-slate-200 font-medium">
            {isCoveredFresh ? 'Covered by Home Pantry' : `Buy on app: ${item.referencePackLabel}`}
          </span>
        </div>

        {/* Store Assignment, Stock Status, Fallback Notice & Already Have Toggle */}
        <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <StoreBadge storeId={item.assignedStore} size="sm" />
              <span className="font-medium">{STORE_MAP[item.assignedStore].shortName}</span>
            </span>
            <span className={`inline-flex items-center gap-1 font-medium ${stockMeta.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${stockMeta.dot}`} aria-hidden="true" />
              {stockMeta.label}
            </span>
            {item.fallbackFromStore && (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                (fallback from {STORE_MAP[item.fallbackFromStore].shortName})
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              pm ? onOpenPantryAdjust(pm.stockItem.id) : onToggleAlreadyHave()
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isAlreadyHave || isCoveredFresh
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-[#16A34A] dark:text-emerald-400'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <HomeIcon className="w-3.5 h-3.5" />
            {pm ? 'Adjust stock' : isAlreadyHave ? 'In pantry' : 'Already have'}
          </button>
        </div>
      </div>
    </div>
  );
}
