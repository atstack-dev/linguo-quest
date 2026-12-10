import type { UserState } from '../types/progress';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  rewardGems: number;
  check: (state: UserState) => boolean;
}

export interface DailyQuestDef {
  id: string;
  title: string;
  target: number;
  rewardGems: number;
  progress: (state: UserState) => number;
}

export function getTotalXp(state: UserState): number {
  return Object.values(state.courses).reduce((sum, c) => sum + c.xp, 0);
}

export function getTotalCompletedLessons(state: UserState): number {
  return Object.values(state.courses).reduce(
    (sum, c) => sum + Object.keys(c.completedLessons).length,
    0
  );
}

export function getTotalMasteredVocab(state: UserState): number {
  return Object.values(state.courses).reduce((sum, c) => sum + c.masteredVocabIds.length, 0);
}

export function getStartedCoursesCount(state: UserState): number {
  return Object.values(state.courses).filter((c) => Object.keys(c.completedLessons).length > 0).length;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-lesson',
    title: 'Первый шаг',
    description: 'Завершите первый урок на любом языке',
    icon: '🌱',
    rewardGems: 15,
    check: (s) => getTotalCompletedLessons(s) >= 1,
  },
  {
    id: 'perfectionist',
    title: 'Без единой ошибки',
    description: 'Пройдите урок со 100% точностью',
    icon: '🎯',
    rewardGems: 25,
    check: (s) => s.totalPerfectLessons >= 1,
  },
  {
    id: 'streak-3',
    title: 'Ударная серия',
    description: 'Поддерживайте серию занятий 3 дня подряд',
    icon: '🔥',
    rewardGems: 30,
    check: (s) => s.streak >= 3,
  },
  {
    id: 'scholar-100',
    title: 'Искатель знаний',
    description: 'Наберите 100 XP суммарно',
    icon: '⚡',
    rewardGems: 25,
    check: (s) => getTotalXp(s) >= 100,
  },
  {
    id: 'vocab-30',
    title: 'Коллекционер слов',
    description: 'Выучите 30 слов и выражений',
    icon: '📖',
    rewardGems: 35,
    check: (s) => getTotalMasteredVocab(s) >= 30,
  },
  {
    id: 'polyglot',
    title: 'Полиглот',
    description: 'Пройдите хотя бы по одному уроку в 2 разных языках',
    icon: '🌍',
    rewardGems: 40,
    check: (s) => getStartedCoursesCount(s) >= 2,
  },
  {
    id: 'storyteller',
    title: 'Слушатель историй',
    description: 'Завершите свою первую мини-историю',
    icon: '🎭',
    rewardGems: 25,
    check: (s) => s.completedStories.length >= 1,
  },
  {
    id: 'tri-lingual',
    title: 'Три языка',
    description: 'Начните изучение английского, испанского и немецкого',
    icon: '👑',
    rewardGems: 50,
    check: (s) => getStartedCoursesCount(s) >= 3,
  },
];

export const DAILY_QUESTS: DailyQuestDef[] = [
  {
    id: 'q-xp',
    title: 'Заработать XP за день',
    target: 30,
    rewardGems: 15,
    progress: (s) => s.todayXp,
  },
  {
    id: 'q-lessons',
    title: 'Пройти 2 урока сегодня',
    target: 2,
    rewardGems: 20,
    progress: (s) => s.todayLessons,
  },
  {
    id: 'q-perfect',
    title: 'Пройти 1 урок без ошибок',
    target: 1,
    rewardGems: 25,
    progress: (s) => s.todayPerfectLessons,
  },
];
