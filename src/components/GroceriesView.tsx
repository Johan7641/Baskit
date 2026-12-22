import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Home as HomeIcon,
  MessageCircle,
  X,
} from 'lucide-react';
import { STORE_MAP } from '../data/stores';
import {
  formatINR,
  formatWhatsAppGroceryList,
} from '../domain/engine';
import {
  ConsolidatedGroceryItem,
  GroceryCategory,
  PriceCompareMode,
  StoreComparisonSummary,
  StoreId,
} from '../domain/types';
import { StoreBadge } from './StoreBadge';

type GroceryTab = 'list' | 'compare';
type ListFilter = 'all' | 'remaining' | 'bought' | 'store';

interface GroceriesViewProps {
  items: ConsolidatedGroceryItem[];
  comparison: StoreComparisonSummary;
  boughtIds: Set<string>;
  alreadyHaveIds: Set<string>;
  compareMode: PriceCompareMode;
  onChangeCompareMode: (mode: PriceCompareMode) => void;
  onToggleBought: (id: string) => void;
  onToggleAlreadyHave: (id: string) => void;
  onMarkAllBought: () => void;
  onClearBought: () => void;
  onStartNewPlan: () => void;
}

export function GroceriesView({
  items,
  comparison,
  boughtIds,
  alreadyHaveIds,
  compareMode,
  onChangeCompareMode,
  onToggleBought,
  onToggleAlreadyHave,
  onMarkAllBought,
  onClearBought,
  onStartNewPlan,
}: GroceriesViewProps) {
  const [subTab, setSubTab] = useState<GroceryTab>('list');
  const [filter, setFilter] = useState<ListFilter>('all');
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const remainingItems = useMemo(
    () => items.filter((i) => !boughtIds.has(i.ingredientId) && !alreadyHaveIds.has(i.ingredientId)),
    [items, boughtIds, alreadyHaveIds],
  );
  const boughtItems = useMemo(
    () => items.filter((i) => boughtIds.has(i.ingredientId)),
    [items, boughtIds],
  );
  const pantryItems = useMemo(
    () => items.filter((i) => alreadyHaveIds.has(i.ingredientId)),
    [items, alreadyHaveIds],
  );

  const remainingTotal = remainingItems.reduce((sum, i) => sum + i.estimatedPrice, 0);

  const filteredItems = useMemo(() => {
    if (filter === 'remaining') return remainingItems;
    if (filter === 'bought') return boughtItems;
    return items;
  }, [filter, items, remainingItems, boughtItems]);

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

  const handleCopyList = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (items.length === 0) {
    return (
      <section className="max-w-xl mx-auto py-14 px-4 text-center">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-8">
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Your grocery list is empty
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Activate or create a meal plan to automatically aggregate ingredients and compare Indian grocery prices.
          </p>
          <button
            type="button"
            onClick={onStartNewPlan}
            className="mt-6 px-5 py-3 rounded-2xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            + New Plan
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
    <div className="space-y-5 pb-20 md:pb-6">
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
        <div className="space-y-4">
          {/* Filter Pills + Quick Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {[
                { id: 'all' as const, label: `All (${items.length})` },
                { id: 'remaining' as const, label: `Remaining (${remainingItems.length})` },
                { id: 'bought' as const, label: `Bought (${boughtItems.length})` },
                { id: 'store' as const, label: 'By Store' },
              ].map((pill) => {
                const active = filter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFilter(pill.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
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
          {filter === 'store'
            ? groupedByStore.map(([storeId, storeItems]) => {
                const subtotal = storeItems
                  .filter((i) => !alreadyHaveIds.has(i.ingredientId))
                  .reduce((s, i) => s + i.estimatedPrice, 0);
                return (
                  <section key={storeId} className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <StoreBadge storeId={storeId} size="sm" />
                        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {STORE_MAP[storeId].name}
                        </h2>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {storeItems.length} items
                        </span>
                      </div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatINR(subtotal)}
                      </span>
                    </div>
                    <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                      {storeItems.map((item) => (
                        <GroceryRow
                          key={item.ingredientId}
                          item={item}
                          isBought={boughtIds.has(item.ingredientId)}
                          isAlreadyHave={alreadyHaveIds.has(item.ingredientId)}
                          onToggleBought={() => onToggleBought(item.ingredientId)}
                          onToggleAlreadyHave={() => onToggleAlreadyHave(item.ingredientId)}
                        />
                      ))}
                    </div>
                  </section>
                );
              })
            : groupedByCategory.map(([category, catItems]) => (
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
                    {catItems.map((item) => (
                      <GroceryRow
                        key={item.ingredientId}
                        item={item}
                        isBought={boughtIds.has(item.ingredientId)}
                        isAlreadyHave={alreadyHaveIds.has(item.ingredientId)}
                        onToggleBought={() => onToggleBought(item.ingredientId)}
                        onToggleAlreadyHave={() => onToggleAlreadyHave(item.ingredientId)}
                      />
                    ))}
                  </div>
                </section>
              ))}

          {/* Sticky summary bar + green WhatsApp share button */}
          <div className="sticky bottom-[72px] md:bottom-4 z-20 rounded-[20px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 p-3.5 sm:px-5 flex items-center justify-between gap-3 shadow-sm">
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

          {/* Active strategy summary */}
          {compareMode !== PriceCompareMode.SingleStore && (
            <div className="rounded-[20px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-baseline justify-between gap-2 mb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Your optimized basket split
                </h2>
                <span className="text-xs font-semibold text-[#16A34A] dark:text-emerald-400 tabular-nums">
                  Saves {formatINR(comparison.savingsVsSingleBest)} vs best single store
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {comparison.splitBreakdown.map((bucket) => (
                  <div
                    key={bucket.storeId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-3"
                  >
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
                ))}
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
              Formatted checklist grouped by store (on Android, this opens <code className="font-mono">Intent.ACTION_SEND</code> directly into WhatsApp).
            </p>
            <pre className="flex-1 overflow-y-auto rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
              {whatsappText}
            </pre>
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyList}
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
    </div>
  );
}

interface GroceryRowProps {
  item: ConsolidatedGroceryItem;
  isBought: boolean;
  isAlreadyHave: boolean;
  onToggleBought: () => void;
  onToggleAlreadyHave: () => void;
}

function GroceryRow({
  item,
  isBought,
  isAlreadyHave,
  onToggleBought,
  onToggleAlreadyHave,
}: GroceryRowProps) {
  const dimmed = isBought || isAlreadyHave;
  return (
    <div className={`flex items-start gap-3 px-4 py-3.5 transition-opacity ${dimmed ? 'opacity-55' : ''}`}>
      {/* Circular checkbox */}
      <button
        type="button"
        onClick={onToggleBought}
        aria-label={`Mark ${item.name} as ${isBought ? 'not bought' : 'bought'}`}
        className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
          isBought
            ? 'bg-[#2563EB] border-[#2563EB] text-white'
            : 'border-slate-300 dark:border-slate-600 hover:border-[#2563EB]'
        }`}
      >
        {isBought && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p
            className={`text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug ${
              dimmed ? 'line-through' : ''
            }`}
          >
            {item.name}
          </p>
          <span
            className={`text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums shrink-0 ${
              isAlreadyHave ? 'line-through' : ''
            }`}
          >
            {formatINR(item.estimatedPrice)}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
          {item.formattedQty} · {item.referencePackLabel}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <StoreBadge storeId={item.assignedStore} size="sm" />
            <span>{STORE_MAP[item.assignedStore].shortName}</span>
          </span>

          <button
            type="button"
            onClick={onToggleAlreadyHave}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              isAlreadyHave
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-[#16A34A] dark:text-emerald-400'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <HomeIcon className="w-3.5 h-3.5" />
            {isAlreadyHave ? 'In pantry' : 'Already have'}
          </button>
        </div>
      </div>
    </div>
  );
}
