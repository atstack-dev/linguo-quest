export interface LeaguePlayer {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  isUser?: boolean;
}

export interface LeagueTier {
  name: string;
  icon: string;
  minTotalXp: number;
  colorClass: string;
}

const LEAGUE_TIERS: LeagueTier[] = [
  { name: 'Бронзовая лига', icon: '🥉', minTotalXp: 0, colorClass: 'from-amber-600 to-orange-700' },
  { name: 'Серебряная лига', icon: '🥈', minTotalXp: 80, colorClass: 'from-slate-400 to-slate-600' },
  { name: 'Золотая лига', icon: '🥇', minTotalXp: 200, colorClass: 'from-yellow-400 to-amber-500' },
  { name: 'Алмазная лига', icon: '💎', minTotalXp: 400, colorClass: 'from-sky-400 to-indigo-600' },
];

export function getUserLeague(totalXp: number): LeagueTier {
  let current = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (totalXp >= tier.minTotalXp) current = tier;
  }
  return current;
}

export function buildWeeklyLeaderboard(userTodayAndTotalXp: number): LeaguePlayer[] {
  const rivals: LeaguePlayer[] = [
    { id: 'r1', name: 'Соня', avatar: '🦊', xp: 240 },
    { id: 'r2', name: 'Артём', avatar: '🦁', xp: 165 },
    { id: 'r3', name: 'Милана', avatar: '🐼', xp: 110 },
    { id: 'r4', name: 'Денис', avatar: '🐸', xp: 60 },
    { id: 'r5', name: 'Катя', avatar: '🐰', xp: 25 },
    { id: 'you', name: 'Вы', avatar: '🦉', xp: userTodayAndTotalXp, isUser: true },
  ];

  return rivals.sort((a, b) => b.xp - a.xp || (a.isUser ? -1 : 1));
}
