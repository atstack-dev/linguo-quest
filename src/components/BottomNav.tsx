import { BookOpen, Compass, RotateCcw, ShoppingBag, User } from 'lucide-react';
import type { AppTab } from '../types/progress';

interface BottomNavProps {
  activeTab: AppTab;
  mistakesCount: number;
  onChangeTab: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'learn', label: 'Уроки', icon: Compass },
  { id: 'vocab', label: 'Словарь', icon: BookOpen },
  { id: 'review', label: 'Повтор', icon: RotateCcw },
  { id: 'shop', label: 'Магазин', icon: ShoppingBag },
  { id: 'profile', label: 'Профиль', icon: User },
];

export function BottomNav({ activeTab, mistakesCount, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed bottom-0 left-0 right-0 z-30 border-t-2 border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 safe-bottom"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1 px-2 pt-1.5 pb-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-extrabold transition ${
                active
                  ? 'bg-emerald-50 text-emerald-600 ring-2 ring-emerald-400/70 dark:bg-emerald-950/70 dark:text-emerald-400 dark:ring-emerald-500/60'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
              <span>{item.label}</span>
              {item.id === 'review' && mistakesCount > 0 && (
                <span className="absolute right-2.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white">
                  {mistakesCount > 9 ? '9+' : mistakesCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
