import { useState } from 'react';
import { Award, CheckCircle2, Gem, Snowflake, Trophy, Zap } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_QUESTS, getTotalXp } from '../data/achievements';
import { buildWeeklyLeaderboard, getUserLeague } from '../data/league';
import { SHOP_ITEMS, type ShopItemId } from '../state/progressEngine';
import type { UserState } from '../types/progress';

interface ShopViewProps {
  state: UserState;
  onBuyItem: (itemId: ShopItemId) => { ok: boolean; reason?: string };
}

export function ShopView({ state, onBuyItem }: ShopViewProps) {
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const totalXp = getTotalXp(state);
  const league = getUserLeague(totalXp);
  const leaderboard = buildWeeklyLeaderboard(totalXp);

  const handleBuy = (id: ShopItemId) => {
    const res = onBuyItem(id);
    setToast({
      text: res.ok ? 'Покупка активирована!' : res.reason ?? 'Не удалось купить',
      ok: res.ok,
    });
    window.setTimeout(() => setToast(null), 2200);
  };

  return (
    <div className="mx-auto max-w-md space-y-6 px-4 pb-28 pt-4">
      {/* Balance Banner */}
      <div className="flex items-center justify-between rounded-3xl border-b-4 border-sky-700 bg-gradient-to-br from-sky-500 to-blue-600 p-4 text-white shadow-md">
        <div>
          <div className="text-xs font-black uppercase tracking-wider opacity-85">Ваш баланс</div>
          <div className="mt-0.5 flex items-center gap-2 text-2xl font-black">
            <Gem className="h-6 w-6 fill-white" />
            <span>{state.gems} кристаллов</span>
          </div>
        </div>
        <div className="space-y-1 text-right text-xs font-extrabold">
          <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1">
            <Snowflake className="h-3.5 w-3.5" />
            Заморозки: {state.inventory.streakFreezes}
          </div>
          {state.inventory.doubleXpLessonsLeft > 0 && (
            <div className="block rounded-full bg-amber-400 px-2.5 py-0.5 text-amber-950">
              <Zap className="mr-1 inline h-3 w-3 fill-amber-950" />
              2× XP: {state.inventory.doubleXpLessonsLeft} ур.
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-center text-sm font-black animate-pop ${
            toast.ok
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Shop items */}
      <section>
        <h2 className="mb-3 text-base font-black text-slate-900 dark:text-white">Магазин усилений</h2>
        <div className="space-y-2.5">
          {SHOP_ITEMS.map((item) => {
            const affordable = state.gems >= item.cost;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl dark:bg-slate-800">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">{item.title}</div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.description}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleBuy(item.id)}
                  className={`flex shrink-0 items-center gap-1 rounded-2xl border-b-4 px-3.5 py-2 text-xs font-black transition active:translate-y-0.5 active:border-b-2 ${
                    affordable
                      ? 'border-sky-700 bg-sky-500 text-white'
                      : 'border-slate-300 bg-slate-200 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  <Gem className="h-3.5 w-3.5 fill-current" />
                  {item.cost}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly League Leaderboard */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {league.icon} {league.name}
              </h2>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Топ-3 недели переходят на уровень выше
              </p>
            </div>
          </div>
          <span className={`rounded-full bg-gradient-to-r px-2.5 py-1 text-[10px] font-black text-white ${league.colorClass}`}>
            {totalXp} XP
          </span>
        </div>

        <div className="mt-3 space-y-1.5">
          {leaderboard.map((player, idx) => (
            <div
              key={player.id}
              className={`flex items-center justify-between rounded-2xl px-3 py-2 text-sm ${
                player.isUser
                  ? 'bg-emerald-50 font-black text-emerald-900 ring-2 ring-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-200'
                  : 'bg-slate-50 font-bold text-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-5 text-center text-xs font-black text-slate-400">
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}
                </span>
                <span className="text-lg">{player.avatar}</span>
                <span>{player.name}</span>
              </div>
              <span className="text-xs font-black">{player.xp} XP</span>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Quests */}
      <section>
        <h2 className="mb-3 text-base font-black text-slate-900 dark:text-white">Задания дня</h2>
        <div className="space-y-2.5">
          {DAILY_QUESTS.map((quest) => {
            const current = Math.min(quest.target, quest.progress(state));
            const pct = Math.round((current / quest.target) * 100);
            const done = current >= quest.target;
            return (
              <div
                key={quest.id}
                className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="flex items-center justify-between text-sm font-black">
                  <span className="text-slate-800 dark:text-slate-100">{quest.title}</span>
                  <span className={done ? 'text-emerald-600 dark:text-emerald-400' : 'text-sky-600 dark:text-sky-400'}>
                    {done ? 'Выполнено ✓' : `+${quest.rewardGems} 💎`}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2.5">
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${done ? 'bg-emerald-500' : 'bg-amber-400'}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                    {current}/{quest.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievements */}
      <section>
        <div className="mb-3 flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Достижения ({state.unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = state.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border-2 p-3 transition ${
                  unlocked
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-700/70 dark:bg-amber-950/40'
                    : 'border-slate-200 bg-slate-50 opacity-70 dark:border-slate-800 dark:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{ach.icon}</span>
                  {unlocked && <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
                </div>
                <div className="mt-1.5 text-xs font-black text-slate-900 dark:text-white">{ach.title}</div>
                <div className="mt-0.5 text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-400">
                  {ach.description}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
