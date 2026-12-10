import { describe, expect, it } from 'vitest';
import { COURSES } from '../data/courses';
import { buildWeeklyLeaderboard, getUserLeague } from '../data/league';
import { PLACEMENT_TESTS } from '../data/placement';
import { STORIES } from '../data/stories';
import {
  addMistakeRecord,
  applyHeartLoss,
  applyLessonCompletion,
  applyPlacementUnlock,
  applyStoryCompletion,
  claimDailyChest,
  isLessonUnlocked,
  purchaseShopItem,
  unlockLessonEarly,
} from '../state/progressEngine';
import { evaluateExerciseAnswer, normalizeText } from '../utils/answerEvaluator';
import {
  HEART_REGEN_MS,
  createDefaultState,
  parseImportedState,
  refreshStateForNow,
} from '../utils/storage';

describe('Curriculum integrity', () => {
  it('validates all courses, units, lessons, vocab, and exercise payloads', () => {
    expect(COURSES).toHaveLength(3);

    for (const course of COURSES) {
      expect(course.units.length).toBe(4);
      expect(course.lessons.length).toBe(12);
      expect(course.vocab.length).toBe(48);

      const unitIds = new Set(course.units.map((u) => u.id));
      const vocabIds = new Set(course.vocab.map((v) => v.id));

      for (const lesson of course.lessons) {
        expect(unitIds.has(lesson.unitId)).toBe(true);
        expect(lesson.exercises.length).toBeGreaterThanOrEqual(6);

        for (const vid of lesson.vocabIds) {
          expect(vocabIds.has(vid)).toBe(true);
        }

        for (const ex of lesson.exercises) {
          expect(ex.explanation.trim().length).toBeGreaterThan(0);

          if (ex.type === 'choice' || ex.type === 'dialogue') {
            expect(ex.options.length).toBeGreaterThanOrEqual(2);
            expect(ex.correctIndex).toBeGreaterThanOrEqual(0);
            expect(ex.correctIndex).toBeLessThan(ex.options.length);
          } else if (ex.type === 'build') {
            expect(ex.tiles.length).toBeGreaterThanOrEqual(3);
            expect(ex.acceptedAnswers.length).toBeGreaterThanOrEqual(1);
            // Primary accepted answer words must be constructible from tiles
            const primaryWords = normalizeText(ex.acceptedAnswers[0]).split(' ');
            const tileSet = new Set(ex.tiles.map((t) => normalizeText(t)));
            for (const w of primaryWords) {
              expect(tileSet.has(w)).toBe(true);
            }
          } else if (ex.type === 'listen') {
            if (ex.mode === 'choice') {
              expect(ex.options?.length).toBeGreaterThanOrEqual(2);
              expect(ex.correctIndex).toBeDefined();
            } else {
              expect(ex.tiles?.length).toBeGreaterThanOrEqual(3);
              expect(ex.acceptedAnswers?.length).toBeGreaterThanOrEqual(1);
              const primaryWords = normalizeText(ex.acceptedAnswers![0]).split(' ');
              const tileSet = new Set(ex.tiles!.map((t) => normalizeText(t)));
              for (const w of primaryWords) {
                expect(tileSet.has(w)).toBe(true);
              }
            }
          } else if (ex.type === 'match') {
            expect(ex.pairs.length).toBeGreaterThanOrEqual(3);
            const ids = new Set(ex.pairs.map((p) => p.id));
            expect(ids.size).toBe(ex.pairs.length);
          } else if (ex.type === 'type') {
            expect(ex.acceptedAnswers.length).toBeGreaterThanOrEqual(1);
          }
        }
      }
    }
  });
});

describe('Answer evaluator', () => {
  it('handles punctuation, case, and diacritic hints gracefully', () => {
    const typeEx = {
      id: 't1',
      type: 'type' as const,
      prompt: 'Кофе',
      acceptedAnswers: ['café'],
      explanation: 'test',
    };

    expect(evaluateExerciseAnswer(typeEx, { typedText: '  CAFÉ! ' }).isCorrect).toBe(true);
    const noAccent = evaluateExerciseAnswer(typeEx, { typedText: 'cafe' });
    expect(noAccent.isCorrect).toBe(true);
    expect(noAccent.hintNote).toContain('café');
    expect(evaluateExerciseAnswer(typeEx, { typedText: 'agua' }).isCorrect).toBe(false);
  });

  it('evaluates build and match exercises', () => {
    const buildEx = {
      id: 'b1',
      type: 'build' as const,
      direction: 'to-target' as const,
      prompt: 'test',
      tiles: ['Hello', 'world'],
      acceptedAnswers: ['Hello world'],
      explanation: 'test',
    };
    expect(evaluateExerciseAnswer(buildEx, { builtTokens: ['Hello', 'world'] }).isCorrect).toBe(true);
    expect(evaluateExerciseAnswer(buildEx, { builtTokens: ['world', 'Hello'] }).isCorrect).toBe(false);
  });
});

describe('Progress engine and persistence', () => {
  it('completes lessons, awards XP, unlocks next lesson, and triggers achievements', () => {
    const day1 = new Date(2026, 11, 10, 10, 0, 0);
    let state = createDefaultState(day1);

    expect(isLessonUnlocked(state, 'en', 'en-l1')).toBe(true);
    expect(isLessonUnlocked(state, 'en', 'en-l2')).toBe(false);

    const out = applyLessonCompletion(
      state,
      {
        courseId: 'en',
        lessonId: 'en-l1',
        mistakesCount: 0,
        totalExercises: 6,
        mode: 'lesson',
      },
      day1
    );
    state = out.nextState;

    expect(out.xpEarned).toBe(25); // 20 base + 5 perfect
    expect(out.isPerfect).toBe(true);
    expect(state.streak).toBe(1);
    expect(isLessonUnlocked(state, 'en', 'en-l2')).toBe(true);
    expect(state.unlockedAchievements).toContain('first-lesson');
    expect(state.unlockedAchievements).toContain('perfectionist');
  });

  it('uses streak freeze when 1 day is missed and resets when unprotected', () => {
    const day1 = new Date(2026, 11, 10, 12, 0, 0);
    let state = createDefaultState(day1);
    state = applyLessonCompletion(
      state,
      { courseId: 'en', lessonId: 'en-l1', mistakesCount: 1, totalExercises: 6, mode: 'lesson' },
      day1
    ).nextState;
    expect(state.streak).toBe(1);
    expect(state.inventory.streakFreezes).toBe(1);

    // Skip Dec 11, open on Dec 12 (gap = 2 days) -> freeze consumed, streak kept
    const day3 = new Date(2026, 11, 12, 9, 0, 0);
    state = refreshStateForNow(state, day3);
    expect(state.inventory.streakFreezes).toBe(0);
    expect(state.streak).toBe(1);

    // Complete lesson on Dec 12 -> streak becomes 2
    state = applyLessonCompletion(
      state,
      { courseId: 'en', lessonId: 'en-l2', mistakesCount: 0, totalExercises: 6, mode: 'lesson' },
      day3
    ).nextState;
    expect(state.streak).toBe(2);

    // Skip Dec 13 with 0 freezes, open Dec 14 -> streak resets to 0
    const day5 = new Date(2026, 11, 14, 9, 0, 0);
    state = refreshStateForNow(state, day5);
    expect(state.streak).toBe(0);
  });

  it('regenerates hearts over time and restores hearts in practice mode', () => {
    const t0 = new Date(2026, 11, 10, 12, 0, 0);
    let state = createDefaultState(t0);
    state = applyHeartLoss(state, t0);
    state = applyHeartLoss(state, new Date(t0.getTime() + 1000));
    expect(state.hearts).toBe(3);

    // After 15 minutes, +1 heart
    const t15 = new Date(t0.getTime() + HEART_REGEN_MS + 500);
    state = refreshStateForNow(state, t15);
    expect(state.hearts).toBe(4);

    // Practice restores remaining up to max
    const practiceOut = applyLessonCompletion(
      state,
      { courseId: 'en', lessonId: 'en-l1', mistakesCount: 0, totalExercises: 4, mode: 'practice-hearts' },
      t15
    );
    expect(practiceOut.heartsRestored).toBe(1);
    expect(practiceOut.nextState.hearts).toBe(5);
  });

  it('handles shop purchases, double XP, mistakes resolution, early unlock, and JSON backup', () => {
    const now = new Date(2026, 11, 10, 12, 0, 0);
    let state = createDefaultState(now);
    state = addMistakeRecord(state, { courseId: 'en', lessonId: 'en-l1', exerciseId: 'en-l1-e1' }, now);
    expect(state.mistakes).toHaveLength(1);

    const buyBoost = purchaseShopItem(state, 'double-xp', now);
    expect(buyBoost.ok).toBe(true);
    state = buyBoost.nextState;
    expect(state.gems).toBe(10); // 50 - 40
    expect(state.inventory.doubleXpLessonsLeft).toBe(2);

    const reviewOut = applyLessonCompletion(
      state,
      {
        courseId: 'en',
        lessonId: 'en-l1',
        mistakesCount: 0,
        totalExercises: 1,
        mode: 'review-mistakes',
        resolvedMistakeKeys: [{ courseId: 'en', lessonId: 'en-l1', exerciseId: 'en-l1-e1' }],
      },
      now
    );
    state = reviewOut.nextState;
    expect(reviewOut.xpEarned).toBe(50); // (20 + 5) * 2
    expect(state.mistakes).toHaveLength(0);

    state = unlockLessonEarly(state, 'es', 'es-l4');
    expect(isLessonUnlocked(state, 'es', 'es-l4')).toBe(true);

    const imported = parseImportedState(JSON.stringify(state));
    expect(imported?.courses.es.completedLessons['es-l1']).toBe(1);
  });

  it('validates stories, daily chest, placement unlock, and weekly league', () => {
    expect(STORIES.length).toBe(6);
    for (const st of STORIES) {
      expect(st.steps.length).toBeGreaterThanOrEqual(4);
      for (const step of st.steps) {
        if (step.question) {
          expect(step.question.correctIndex).toBeGreaterThanOrEqual(0);
          expect(step.question.correctIndex).toBeLessThan(step.question.options.length);
        }
      }
    }

    for (const course of COURSES) {
      expect(PLACEMENT_TESTS[course.id]).toHaveLength(4);
    }

    const now = new Date(2026, 11, 10, 18, 0, 0);
    let state = createDefaultState(now);
    const chest1 = claimDailyChest(state, now);
    expect(chest1.ok).toBe(true);
    expect(chest1.gemsEarned).toBe(15);
    state = chest1.nextState;
    expect(claimDailyChest(state, now).ok).toBe(false);

    const storyRes = applyStoryCompletion(
      state,
      { courseId: 'en', storyId: 'en-s1', xpReward: 25, gemsReward: 10 },
      now
    );
    state = storyRes.nextState;
    expect(state.completedStories).toContain('en-s1');
    expect(state.unlockedAchievements).toContain('storyteller');

    state = applyPlacementUnlock(state, 'de', 3);
    expect(isLessonUnlocked(state, 'de', 'de-l7')).toBe(true);

    expect(getUserLeague(250).name).toBe('Золотая лига');
    const board = buildWeeklyLeaderboard(250);
    expect(board[0].isUser).toBe(true);
  });
});
