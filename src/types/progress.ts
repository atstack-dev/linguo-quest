import type { LanguageCode } from './course';

export interface MistakeEntry {
  courseId: LanguageCode;
  lessonId: string;
  exerciseId: string;
  addedAt: string;
}

export interface CourseProgress {
  completedLessons: Record<string, number>;
  bestAccuracy: Record<string, number>;
  xp: number;
  masteredVocabIds: string[];
}

export interface ShopInventory {
  streakFreezes: number;
  doubleXpLessonsLeft: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserSettings {
  soundEnabled: boolean;
  ttsEnabled: boolean;
  autoSpeakFeedback: boolean;
  unlimitedHearts: boolean;
  dailyGoalXp: 30 | 50 | 100;
  hapticsEnabled: boolean;
  theme: ThemeMode;
}

export interface UserState {
  schemaVersion: number;
  activeCourse: LanguageCode;
  streak: number;
  lastActiveDate: string | null;
  todayDate: string;
  todayXp: number;
  todayLessons: number;
  todayPerfectLessons: number;
  hearts: number;
  maxHearts: number;
  lastHeartUpdatedAt: number;
  gems: number;
  totalPerfectLessons: number;
  claimedDailyChestDate: string | null;
  completedStories: string[];
  courses: Record<LanguageCode, CourseProgress>;
  mistakes: MistakeEntry[];
  inventory: ShopInventory;
  unlockedAchievements: string[];
  settings: UserSettings;
}

export type AppTab = 'learn' | 'vocab' | 'review' | 'shop' | 'profile';
