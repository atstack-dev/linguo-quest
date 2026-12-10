import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types/course';
import type { MistakeEntry, UserSettings, UserState } from '../types/progress';
import {
  addMistakeRecord,
  applyHeartLoss,
  applyLessonCompletion,
  applyPlacementUnlock,
  applyStoryCompletion,
  claimDailyChest,
  purchaseShopItem,
  unlockLessonEarly,
  updateUserSettings,
  type LessonCompletionInput,
  type LessonCompletionOutcome,
  type ShopItemId,
} from './progressEngine';
import {
  createDefaultState,
  loadUserState,
  parseImportedState,
  refreshStateForNow,
  saveUserState,
} from '../utils/storage';

export function useUserProgress() {
  const [state, setState] = useState<UserState>(() => loadUserState());
  const stateRef = useRef<UserState>(state);
  stateRef.current = state;

  useEffect(() => {
    saveUserState(state);
  }, [state]);

  // Periodically refresh heart regeneration & daily rollover while open
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => refreshStateForNow(prev));
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const switchCourse = useCallback((courseId: LanguageCode) => {
    setState((prev) => ({ ...prev, activeCourse: courseId }));
  }, []);

  const loseHeart = useCallback(() => {
    const next = applyHeartLoss(stateRef.current);
    stateRef.current = next;
    setState(next);
    return next;
  }, []);

  const recordMistake = useCallback((entry: Omit<MistakeEntry, 'addedAt'>) => {
    setState((prev) => addMistakeRecord(prev, entry));
  }, []);

  const completeSession = useCallback((input: LessonCompletionInput): LessonCompletionOutcome => {
    const outcome = applyLessonCompletion(stateRef.current, input);
    stateRef.current = outcome.nextState;
    setState(outcome.nextState);
    return outcome;
  }, []);

  const buyItem = useCallback((itemId: ShopItemId): { ok: boolean; reason?: string } => {
    const res = purchaseShopItem(stateRef.current, itemId);
    if (res.ok) {
      stateRef.current = res.nextState;
      setState(res.nextState);
    }
    return { ok: res.ok, reason: res.reason };
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => updateUserSettings(prev, patch));
  }, []);

  const jumpToLesson = useCallback((courseId: LanguageCode, lessonId: string) => {
    setState((prev) => unlockLessonEarly(prev, courseId, lessonId));
  }, []);

  const importJson = useCallback((jsonText: string): boolean => {
    const parsed = parseImportedState(jsonText);
    if (!parsed) return false;
    stateRef.current = parsed;
    setState(parsed);
    return true;
  }, []);

  const resetAll = useCallback(() => {
    const fresh = createDefaultState();
    stateRef.current = fresh;
    setState(fresh);
  }, []);

  const claimChest = useCallback(() => {
    const res = claimDailyChest(stateRef.current);
    if (res.ok) {
      stateRef.current = res.nextState;
      setState(res.nextState);
    }
    return { ok: res.ok, gemsEarned: res.gemsEarned };
  }, []);

  const completeStory = useCallback(
    (input: { courseId: LanguageCode; storyId: string; xpReward: number; gemsReward: number }) => {
      const res = applyStoryCompletion(stateRef.current, input);
      stateRef.current = res.nextState;
      setState(res.nextState);
      return { xpEarned: res.xpEarned, gemsEarned: res.gemsEarned };
    },
    []
  );

  const applyPlacement = useCallback((courseId: LanguageCode, correctCount: number) => {
    const next = applyPlacementUnlock(stateRef.current, courseId, correctCount);
    stateRef.current = next;
    setState(next);
  }, []);

  return {
    state,
    switchCourse,
    loseHeart,
    recordMistake,
    completeSession,
    buyItem,
    updateSettings,
    jumpToLesson,
    importJson,
    resetAll,
    claimChest,
    completeStory,
    applyPlacement,
  };
}
