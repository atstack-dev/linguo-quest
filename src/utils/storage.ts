import type { LanguageCode } from '../types/course';
import type { CourseProgress, UserState } from '../types/progress';

export const STORAGE_KEY = 'linguo-quest:state:v1';
export const SCHEMA_VERSION = 1;
export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 15 * 60 * 1000;

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateDiffDays(fromKey: string, toKey: string): number {
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 ?? 1) - 1, d1 ?? 1);
  const t2 = Date.UTC(y2, (m2 ?? 1) - 1, d2 ?? 1);
  return Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
}

function emptyCourseProgress(): CourseProgress {
  return {
    completedLessons: {},
    bestAccuracy: {},
    xp: 0,
    masteredVocabIds: [],
  };
}

export function createDefaultState(now = new Date()): UserState {
  const today = getLocalDateKey(now);
  return {
    schemaVersion: SCHEMA_VERSION,
    activeCourse: 'en',
    streak: 0,
    lastActiveDate: null,
    todayDate: today,
    todayXp: 0,
    todayLessons: 0,
    todayPerfectLessons: 0,
    hearts: MAX_HEARTS,
    maxHearts: MAX_HEARTS,
    lastHeartUpdatedAt: now.getTime(),
    gems: 50,
    totalPerfectLessons: 0,
    claimedDailyChestDate: null,
    completedStories: [],
    courses: {
      en: emptyCourseProgress(),
      es: emptyCourseProgress(),
      de: emptyCourseProgress(),
    },
    mistakes: [],
    inventory: {
      streakFreezes: 1,
      doubleXpLessonsLeft: 0,
    },
    unlockedAchievements: [],
    settings: {
      soundEnabled: true,
      ttsEnabled: true,
      autoSpeakFeedback: true,
      unlimitedHearts: false,
      dailyGoalXp: 30,
      hapticsEnabled: true,
      theme: 'system',
    },
  };
}

export function refreshStateForNow(state: UserState, now = new Date()): UserState {
  const today = getLocalDateKey(now);
  let next = state;

  if (next.todayDate !== today) {
    let streak = next.streak;
    let streakFreezes = next.inventory.streakFreezes;

    if (next.lastActiveDate) {
      const gap = dateDiffDays(next.lastActiveDate, today);
      if (gap === 2 && streak > 0 && streakFreezes > 0) {
        streakFreezes -= 1;
      } else if (gap > 1 && streak > 0) {
        streak = 0;
      }
    }

    next = {
      ...next,
      todayDate: today,
      todayXp: 0,
      todayLessons: 0,
      todayPerfectLessons: 0,
      streak,
      inventory: {
        ...next.inventory,
        streakFreezes,
      },
    };
  }

  if (next.hearts < next.maxHearts) {
    const elapsed = Math.max(0, now.getTime() - next.lastHeartUpdatedAt);
    const gained = Math.floor(elapsed / HEART_REGEN_MS);
    if (gained > 0) {
      const newHearts = Math.min(next.maxHearts, next.hearts + gained);
      const remainder =
        newHearts >= next.maxHearts ? now.getTime() : next.lastHeartUpdatedAt + gained * HEART_REGEN_MS;
      next = {
        ...next,
        hearts: newHearts,
        lastHeartUpdatedAt: remainder,
      };
    }
  }

  return next;
}

export function loadUserState(): UserState {
  const fallback = createDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_VERSION) {
      return fallback;
    }

    const merged: UserState = {
      ...fallback,
      ...parsed,
      courses: {
        en: { ...fallback.courses.en, ...(parsed.courses?.en ?? {}) },
        es: { ...fallback.courses.es, ...(parsed.courses?.es ?? {}) },
        de: { ...fallback.courses.de, ...(parsed.courses?.de ?? {}) },
      },
      inventory: {
        ...fallback.inventory,
        ...(parsed.inventory ?? {}),
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      completedStories: Array.isArray(parsed.completedStories) ? parsed.completedStories : [],
    };

    return refreshStateForNow(merged);
  } catch {
    return fallback;
  }
}

export function saveUserState(state: UserState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode
  }
}

export function isValidCourseCode(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'es' || value === 'de';
}

export function parseImportedState(jsonText: string): UserState | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<UserState>;
    if (!parsed || typeof parsed !== 'object' || !isValidCourseCode(parsed.activeCourse)) {
      return null;
    }
    const base = createDefaultState();
    return refreshStateForNow({
      ...base,
      ...parsed,
      schemaVersion: SCHEMA_VERSION,
      courses: {
        en: { ...base.courses.en, ...(parsed.courses?.en ?? {}) },
        es: { ...base.courses.es, ...(parsed.courses?.es ?? {}) },
        de: { ...base.courses.de, ...(parsed.courses?.de ?? {}) },
      },
      inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      completedStories: Array.isArray(parsed.completedStories) ? parsed.completedStories : [],
    });
  } catch {
    return null;
  }
}
