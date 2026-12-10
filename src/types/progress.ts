import type { LanguageCode } from './course';

export interface MistakeEntry {
  courseId: LanguageCode;
  lessonId: string;
  exerciseId: string;
  addedAt: string;
}

export interface CourseProgress {
  completedLessons: Record<string, number>; // lessonId -> completion count (1..3+ mastery crowns)
  bestAccuracy: Record<string, number>; // lessonId -> 0..100
  xp: number;
  masteredVocabIds: string[];
}

export interface ShopInventory {
  streakFreezes: number;
  doubleXpLessonsLeft: number;
}

export interface UserSettings {
  soundEnabled: boolean;
  ttsEnabled: boolean;
  unlimitedHearts: boolean;
  dailyGoalXp: 30 | 50 | 100;
  hapticsEnabled: boolean;
}

export interface UserState {
  schemaVersion: number;
  activeCourse: LanguageCode;
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD local date
  todayDate: string;
  todayXp: number;
  todayLessons: number;
  todayPerfectLessons: number;
  hearts: number;
  maxHearts: number;
  lastHeartUpdatedAt: number; // epoch ms
  gems: number;
  totalPerfectLessons: number;
  courses: Record<LanguageCode, CourseProgress>;
  mistakes: MistakeEntry[];
  inventory: ShopInventory;
  unlockedAchievements: string[];
  settings: UserSettings;
}

export type AppTab = 'learn' | 'vocab' | 'review' | 'shop' | 'profile';
