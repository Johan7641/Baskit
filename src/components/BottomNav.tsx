import { CalendarDays, Home, ShoppingBag } from 'lucide-react';

export type AppTab = 'home' | 'plan' | 'groceries';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  remainingGroceries: number;
}

const TABS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'plan', label: 'Plan', icon: CalendarDays },
  { id: 'groceries', label: 'Groceries', icon: ShoppingBag },
];

export function BottomNav({ activeTab, onSelectTab, remainingGroceries }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-3 h-16 items-center max-w-lg mx-auto px-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[48px] rounded-xl transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#2563EB] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <span
                className={`relative flex items-center justify-center px-4 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-[#EFF6FF] dark:bg-blue-950/70' : ''
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
                {tab.id === 'groceries' && remainingGroceries > 0 && (
                  <span className="sr-only">{remainingGroceries} items remaining</span>
                )}
              </span>
              <span className={`text-[11px] leading-none mt-1 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
