import { ACHIEVEMENTS } from '../data/achievements';
import { getCourse, getLessonById } from '../data/courses';
import type { LanguageCode } from '../types/course';
import type { MistakeEntry, UserSettings, UserState } from '../types/progress';
import { MAX_HEARTS, getLocalDateKey, refreshStateForNow } from '../utils/storage';

export interface LessonCompletionInput {
  courseId: LanguageCode;
  lessonId: string;
  mistakesCount: number;
  totalExercises: number;
  mode: 'lesson' | 'practice-hearts' | 'review-mistakes';
  resolvedMistakeKeys?: Array<{ courseId: LanguageCode; lessonId: string; exerciseId: string }>;
}

export interface LessonCompletionOutcome {
  nextState: UserState;
  xpEarned: number;
  gemsEarned: number;
  accuracy: number;
  isPerfect: boolean;
  newlyUnlockedAchievements: string[];
  streakIncremented: boolean;
  heartsRestored: number;
}

export function isLessonUnlocked(state: UserState, courseId: LanguageCode, lessonId: string): boolean {
  const course = getCourse(courseId);
  const idx = course.lessons.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return true;
  const completed = state.courses[courseId].completedLessons;
  if ((completed[lessonId] ?? 0) > 0) return true;
  const prevLesson = course.lessons[idx - 1];
  return (completed[prevLesson.id] ?? 0) > 0;
}

export function getNextUnlockedLessonId(state: UserState, courseId: LanguageCode): string {
  const course = getCourse(courseId);
  const completed = state.courses[courseId].completedLessons;
  for (const lesson of course.lessons) {
    if ((completed[lesson.id] ?? 0) === 0) {
      return lesson.id;
    }
  }
  return course.lessons[0]?.id ?? '';
}

export function applyHeartLoss(state: UserState, now = new Date()): UserState {
  if (state.settings.unlimitedHearts) return state;
  const fresh = refreshStateForNow(state, now);
  if (fresh.hearts <= 0) return fresh;
  const wasFull = fresh.hearts >= fresh.maxHearts;
  return {
    ...fresh,
    hearts: Math.max(0, fresh.hearts - 1),
    lastHeartUpdatedAt: wasFull ? now.getTime() : fresh.lastHeartUpdatedAt,
  };
}

export function addMistakeRecord(state: UserState, entry: Omit<MistakeEntry, 'addedAt'>, now = new Date()): UserState {
  const exists = state.mistakes.some(
    (m) =>
      m.courseId === entry.courseId &&
      m.lessonId === entry.lessonId &&
      m.exerciseId === entry.exerciseId
  );
  if (exists) return state;
  return {
    ...state,
    mistakes: [
      { ...entry, addedAt: now.toISOString() },
      ...state.mistakes,
    ].slice(0, 60),
  };
}

export function applyLessonCompletion(
  state: UserState,
  input: LessonCompletionInput,
  now = new Date()
): LessonCompletionOutcome {
  const fresh = refreshStateForNow(state, now);
  const today = getLocalDateKey(now);
  const course = getCourse(input.courseId);
  const lesson = getLessonById(course, input.lessonId);

  const total = Math.max(1, input.totalExercises);
  const accuracy = Math.max(0, Math.min(100, Math.round(((total - input.mistakesCount) / total) * 100)));
  const isPerfect = input.mistakesCount === 0;

  const baseXp =
    input.mode === 'lesson'
      ? (lesson?.xpReward ?? 20)
      : input.mode === 'review-mistakes'
      ? 20
      : 15;
  const perfectBonus = isPerfect ? 5 : 0;
  const multiplier = fresh.inventory.doubleXpLessonsLeft > 0 ? 2 : 1;
  const xpEarned = (baseXp + perfectBonus) * multiplier;

  const prevCourse = fresh.courses[input.courseId];
  const prevCompletions = prevCourse.completedLessons[input.lessonId] ?? 0;
  const isFirstTimeLesson = input.mode === 'lesson' && prevCompletions === 0;
  const gemsEarnedBase = (isFirstTimeLesson ? 10 : 4) + (isPerfect ? 5 : 0);

  // Merge newly learned vocab
  const vocabSet = new Set(prevCourse.masteredVocabIds);
  if (input.mode === 'lesson' && lesson) {
    for (const vid of lesson.vocabIds) {
      vocabSet.add(vid);
    }
  }

  // Update streak
  let streak = fresh.streak;
  let streakIncremented = false;
  if (fresh.lastActiveDate !== today) {
    streak = fresh.streak > 0 ? fresh.streak + 1 : 1;
    streakIncremented = true;
  }

  // Filter out resolved mistakes if in review mode
  let mistakes = fresh.mistakes;
  if (input.resolvedMistakeKeys && input.resolvedMistakeKeys.length > 0) {
    mistakes = mistakes.filter(
      (m) =>
        !input.resolvedMistakeKeys!.some(
          (k) =>
            k.courseId === m.courseId &&
            k.lessonId === m.lessonId &&
            k.exerciseId === m.exerciseId
        )
    );
  }

  // Hearts restoration in practice-hearts mode
  let hearts = fresh.hearts;
  let heartsRestored = 0;
  if (input.mode === 'practice-hearts' && hearts < fresh.maxHearts) {
    const newHearts = Math.min(fresh.maxHearts, hearts + 2);
    heartsRestored = newHearts - hearts;
    hearts = newHearts;
  }

  const nextCourse = {
    completedLessons:
      input.mode === 'lesson'
        ? {
            ...prevCourse.completedLessons,
            [input.lessonId]: prevCompletions + 1,
          }
        : prevCourse.completedLessons,
    bestAccuracy:
      input.mode === 'lesson'
        ? {
            ...prevCourse.bestAccuracy,
            [input.lessonId]: Math.max(prevCourse.bestAccuracy[input.lessonId] ?? 0, accuracy),
          }
        : prevCourse.bestAccuracy,
    xp: prevCourse.xp + xpEarned,
    masteredVocabIds: Array.from(vocabSet),
  };

  let nextState: UserState = {
    ...fresh,
    streak,
    lastActiveDate: today,
    todayXp: fresh.todayXp + xpEarned,
    todayLessons: fresh.todayLessons + 1,
    todayPerfectLessons: fresh.todayPerfectLessons + (isPerfect ? 1 : 0),
    totalPerfectLessons: fresh.totalPerfectLessons + (isPerfect ? 1 : 0),
    hearts,
    lastHeartUpdatedAt: hearts >= fresh.maxHearts ? now.getTime() : fresh.lastHeartUpdatedAt,
    gems: fresh.gems + gemsEarnedBase,
    courses: {
      ...fresh.courses,
      [input.courseId]: nextCourse,
    },
    mistakes,
    inventory: {
      ...fresh.inventory,
      doubleXpLessonsLeft: Math.max(0, fresh.inventory.doubleXpLessonsLeft - 1),
    },
  };

  // Unlock achievements and award bonus gems
  const newlyUnlockedAchievements: string[] = [];
  let achievementGems = 0;
  for (const ach of ACHIEVEMENTS) {
    if (!nextState.unlockedAchievements.includes(ach.id) && ach.check(nextState)) {
      newlyUnlockedAchievements.push(ach.id);
      achievementGems += ach.rewardGems;
    }
  }

  if (newlyUnlockedAchievements.length > 0) {
    nextState = {
      ...nextState,
      gems: nextState.gems + achievementGems,
      unlockedAchievements: [...nextState.unlockedAchievements, ...newlyUnlockedAchievements],
    };
  }

  return {
    nextState,
    xpEarned,
    gemsEarned: gemsEarnedBase + achievementGems,
    accuracy,
    isPerfect,
    newlyUnlockedAchievements,
    streakIncremented,
    heartsRestored,
  };
}

export type ShopItemId = 'refill-hearts' | 'streak-freeze' | 'double-xp';

export const SHOP_ITEMS: Array<{
  id: ShopItemId;
  title: string;
  description: string;
  cost: number;
  icon: string;
}> = [
  {
    id: 'refill-hearts',
    title: 'Восстановить все сердца',
    description: 'Мгновенно зарядите все 5 сердец до максимума',
    cost: 25,
    icon: '❤️',
  },
  {
    id: 'streak-freeze',
    title: 'Заморозка серии',
    description: 'Защитит вашу серию дней, если пропустите один день занятий',
    cost: 35,
    icon: '🧊',
  },
  {
    id: 'double-xp',
    title: 'Бустер 2× XP (2 урока)',
    description: 'Удваивает получаемый опыт за следующие 2 урока',
    cost: 40,
    icon: '⚡',
  },
];

export function purchaseShopItem(
  state: UserState,
  itemId: ShopItemId,
  now = new Date()
): { ok: boolean; reason?: string; nextState: UserState } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: 'Товар не найден', nextState: state };
  if (state.gems < item.cost) {
    return { ok: false, reason: 'Недостаточно кристаллов', nextState: state };
  }

  if (itemId === 'refill-hearts') {
    if (state.hearts >= MAX_HEARTS) {
      return { ok: false, reason: 'У вас уже полные сердца!', nextState: state };
    }
    return {
      ok: true,
      nextState: {
        ...state,
        gems: state.gems - item.cost,
        hearts: MAX_HEARTS,
        lastHeartUpdatedAt: now.getTime(),
      },
    };
  }

  if (itemId === 'streak-freeze') {
    if (state.inventory.streakFreezes >= 3) {
      return { ok: false, reason: 'Максимум 3 заморозки в запасе', nextState: state };
    }
    return {
      ok: true,
      nextState: {
        ...state,
        gems: state.gems - item.cost,
        inventory: {
          ...state.inventory,
          streakFreezes: state.inventory.streakFreezes + 1,
        },
      },
    };
  }

  return {
    ok: true,
    nextState: {
      ...state,
      gems: state.gems - item.cost,
      inventory: {
        ...state.inventory,
        doubleXpLessonsLeft: state.inventory.doubleXpLessonsLeft + 2,
      },
    },
  };
}

export function unlockLessonEarly(state: UserState, courseId: LanguageCode, lessonId: string): UserState {
  const course = getCourse(courseId);
  const idx = course.lessons.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return state;
  const completed = { ...state.courses[courseId].completedLessons };
  // Mark preceding lessons as skipped-unlocked if not completed, actually mark prev lesson with 1?
  // Better: only mark prior lessons with 1 if user explicitly chooses "Перейти сюда"
  for (let i = 0; i < idx; i++) {
    const id = course.lessons[i].id;
    if (!completed[id]) {
      completed[id] = 1;
    }
  }
  return {
    ...state,
    courses: {
      ...state.courses,
      [courseId]: {
        ...state.courses[courseId],
        completedLessons: completed,
      },
    },
  };
}

export function updateUserSettings(state: UserState, patch: Partial<UserSettings>): UserState {
  return {
    ...state,
    settings: {
      ...state.settings,
      ...patch,
    },
  };
}

export function claimDailyChest(
  state: UserState,
  now = new Date()
): { ok: boolean; gemsEarned: number; nextState: UserState } {
  const fresh = refreshStateForNow(state, now);
  const today = getLocalDateKey(now);
  if (fresh.claimedDailyChestDate === today) {
    return { ok: false, gemsEarned: 0, nextState: fresh };
  }
  const gemsEarned = 15;
  return {
    ok: true,
    gemsEarned,
    nextState: {
      ...fresh,
      gems: fresh.gems + gemsEarned,
      claimedDailyChestDate: today,
    },
  };
}

export function applyStoryCompletion(
  state: UserState,
  input: { courseId: LanguageCode; storyId: string; xpReward: number; gemsReward: number },
  now = new Date()
): { nextState: UserState; xpEarned: number; gemsEarned: number } {
  const fresh = refreshStateForNow(state, now);
  const today = getLocalDateKey(now);
  const firstTime = !fresh.completedStories.includes(input.storyId);
  const multiplier = fresh.inventory.doubleXpLessonsLeft > 0 ? 2 : 1;
  const xpEarned = (firstTime ? input.xpReward : Math.round(input.xpReward * 0.6)) * multiplier;
  const baseGems = firstTime ? input.gemsReward : 3;

  let streak = fresh.streak;
  if (fresh.lastActiveDate !== today) {
    streak = fresh.streak > 0 ? fresh.streak + 1 : 1;
  }

  const prevCourse = fresh.courses[input.courseId];
  let nextState: UserState = {
    ...fresh,
    streak,
    lastActiveDate: today,
    todayXp: fresh.todayXp + xpEarned,
    gems: fresh.gems + baseGems,
    completedStories: firstTime ? [...fresh.completedStories, input.storyId] : fresh.completedStories,
    courses: {
      ...fresh.courses,
      [input.courseId]: {
        ...prevCourse,
        xp: prevCourse.xp + xpEarned,
      },
    },
    inventory: {
      ...fresh.inventory,
      doubleXpLessonsLeft: Math.max(0, fresh.inventory.doubleXpLessonsLeft - 1),
    },
  };

  let achGems = 0;
  const newlyUnlocked: string[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (!nextState.unlockedAchievements.includes(ach.id) && ach.check(nextState)) {
      newlyUnlocked.push(ach.id);
      achGems += ach.rewardGems;
    }
  }
  if (newlyUnlocked.length > 0) {
    nextState = {
      ...nextState,
      gems: nextState.gems + achGems,
      unlockedAchievements: [...nextState.unlockedAchievements, ...newlyUnlocked],
    };
  }

  return { nextState, xpEarned, gemsEarned: baseGems + achGems };
}

export function applyPlacementUnlock(
  state: UserState,
  courseId: LanguageCode,
  correctCount: number
): UserState {
  const course = getCourse(courseId);
  const unlockTargetIdx =
    correctCount >= 4 ? 9 : correctCount === 3 ? 6 : correctCount === 2 ? 3 : 0;
  if (unlockTargetIdx <= 0 || unlockTargetIdx >= course.lessons.length) return state;
  const targetLesson = course.lessons[unlockTargetIdx];
  return unlockLessonEarly(state, courseId, targetLesson.id);
}
