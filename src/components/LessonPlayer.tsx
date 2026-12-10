import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  RotateCcw,
  Sparkles,
  Turtle,
  Volume2,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { LessonCompletionOutcome } from '../state/progressEngine';
import type { Course, Exercise, LanguageCode, MatchPair } from '../types/course';
import type { UserSettings } from '../types/progress';
import { evaluateExerciseAnswer, type EvaluationResult } from '../utils/answerEvaluator';
import { isSpeechSupported, playSound, speakText, triggerHaptic } from '../utils/audio';
import { FlagIcon } from './FlagIcon';
import { MascotOwl, type OwlMood } from './MascotOwl';

interface LessonPlayerProps {
  course: Course;
  title: string;
  lessonId: string;
  exercises: Exercise[];
  mode: 'lesson' | 'practice-hearts' | 'review-mistakes';
  mistakeSourceMap?: Record<string, { courseId: LanguageCode; lessonId: string; exerciseId: string }>;
  hearts: number;
  maxHearts: number;
  unlimitedHearts: boolean;
  gems: number;
  settings: UserSettings;
  onLoseHeart: () => number;
  onRecordMistake: (lessonId: string, exerciseId: string) => void;
  onRefillHeartsWithGems: () => boolean;
  onEnableUnlimitedHearts: () => void;
  onStartHeartPractice: () => void;
  onComplete: (result: {
    mistakesCount: number;
    totalExercises: number;
    resolvedMistakeKeys: Array<{ courseId: LanguageCode; lessonId: string; exerciseId: string }>;
  }) => LessonCompletionOutcome;
  onExit: () => void;
}

interface QueueItem {
  instanceKey: string;
  exercise: Exercise;
  isRetry?: boolean;
}

interface PoolTile {
  uid: string;
  text: string;
}

const CONFETTI_PIECES = [
  { left: '8%', color: 'bg-emerald-400', delay: '0s' },
  { left: '18%', color: 'bg-amber-400', delay: '0.12s' },
  { left: '28%', color: 'bg-sky-400', delay: '0.05s' },
  { left: '40%', color: 'bg-rose-400', delay: '0.18s' },
  { left: '52%', color: 'bg-violet-400', delay: '0.08s' },
  { left: '64%', color: 'bg-emerald-400', delay: '0.22s' },
  { left: '75%', color: 'bg-amber-400', delay: '0.03s' },
  { left: '86%', color: 'bg-sky-400', delay: '0.15s' },
  { left: '92%', color: 'bg-rose-400', delay: '0.1s' },
];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function LessonPlayer({
  course,
  title,
  lessonId,
  exercises,
  mode,
  mistakeSourceMap,
  hearts,
  unlimitedHearts,
  gems,
  settings,
  onLoseHeart,
  onRecordMistake,
  onRefillHeartsWithGems,
  onEnableUnlimitedHearts,
  onStartHeartPractice,
  onComplete,
  onExit,
}: LessonPlayerProps) {
  const [queue, setQueue] = useState<QueueItem[]>(() =>
    exercises.map((ex, idx) => ({ instanceKey: `${ex.id}-${idx}`, exercise: ex }))
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [solvedExerciseIds, setSolvedExerciseIds] = useState<string[]>([]);
  const [resolvedMistakeIds, setResolvedMistakeIds] = useState<string[]>([]);
  const [mistakesCount, setMistakesCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [completionOutcome, setCompletionOutcome] = useState<LessonCompletionOutcome | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedTileUids, setSelectedTileUids] = useState<string[]>([]);
  const [typedText, setTypedText] = useState('');
  const [showPhonetic, setShowPhonetic] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [mismatchPair, setMismatchPair] = useState<{ left: string; right: string } | null>(null);
  const [hadMatchError, setHadMatchError] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentItem = queue[currentIndex];
  const exercise = currentItem?.exercise;

  const tilePool: PoolTile[] = useMemo(() => {
    if (!exercise) return [];
    const rawTiles =
      exercise.type === 'build'
        ? exercise.tiles
        : exercise.type === 'listen' && exercise.mode === 'build'
        ? exercise.tiles ?? []
        : [];
    return shuffleArray(rawTiles.map((text, idx) => ({ uid: `${currentItem.instanceKey}-t${idx}`, text })));
  }, [currentItem?.instanceKey, exercise]);

  const shuffledRightPairs: MatchPair[] = useMemo(() => {
    if (!exercise || exercise.type !== 'match') return [];
    return shuffleArray(exercise.pairs);
  }, [currentItem?.instanceKey, exercise]);

  useEffect(() => {
    setSelectedIndex(null);
    setSelectedTileUids([]);
    setTypedText('');
    setShowPhonetic(false);
    setEvaluation(null);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMismatchPair(null);
    setHadMatchError(false);

    if (exercise?.type === 'listen' && settings.ttsEnabled) {
      const t = window.setTimeout(() => {
        speakText(exercise.speechText, course.speechLang, { enabled: settings.ttsEnabled });
      }, 220);
      return () => window.clearTimeout(t);
    }
    if (exercise?.type === 'type') {
      const t = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [currentIndex, currentItem?.instanceKey]);

  const canCheck = useMemo(() => {
    if (!exercise || evaluation) return false;
    switch (exercise.type) {
      case 'choice':
      case 'dialogue':
        return selectedIndex !== null;
      case 'build':
        return selectedTileUids.length > 0;
      case 'listen':
        return exercise.mode === 'choice' ? selectedIndex !== null : selectedTileUids.length > 0;
      case 'type':
        return typedText.trim().length > 0;
      case 'match':
        return matchedIds.length === exercise.pairs.length;
    }
  }, [exercise, evaluation, selectedIndex, selectedTileUids, typedText, matchedIds]);

  const builtWords = useMemo(() => {
    const byUid = new Map(tilePool.map((t) => [t.uid, t.text]));
    return selectedTileUids.map((uid) => byUid.get(uid) ?? '').filter(Boolean);
  }, [tilePool, selectedTileUids]);

  const handleToggleTile = (uid: string) => {
    if (evaluation) return;
    playSound('tap', settings.soundEnabled);
    setSelectedTileUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleMatchTap = (side: 'left' | 'right', pairId: string) => {
    if (!exercise || exercise.type !== 'match' || evaluation || matchedIds.includes(pairId)) return;
    playSound('tap', settings.soundEnabled);

    if (side === 'left') {
      setSelectedLeftId((prev) => (prev === pairId ? null : pairId));
      return;
    }

    if (!selectedLeftId) return;
    if (selectedLeftId === pairId) {
      const nextMatched = [...matchedIds, pairId];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);
      const matchedWord = exercise.pairs.find((p) => p.id === pairId)?.target;
      if (matchedWord && settings.ttsEnabled) {
        speakText(matchedWord, course.speechLang, { enabled: settings.ttsEnabled });
      }
      if (nextMatched.length === exercise.pairs.length) {
        playSound('correct', settings.soundEnabled);
        triggerHaptic(20, settings.hapticsEnabled);
        setEvaluation({
          isCorrect: true,
          expectedDisplay: '',
        });
        setCombo((c) => c + 1);
        setSolvedExerciseIds((prev) =>
          prev.includes(exercise.id) ? prev : [...prev, exercise.id]
        );
        if (mode === 'review-mistakes' && !hadMatchError) {
          setResolvedMistakeIds((prev) =>
            prev.includes(exercise.id) ? prev : [...prev, exercise.id]
          );
        }
      }
    } else {
      const left = selectedLeftId;
      setMismatchPair({ left, right: pairId });
      setSelectedLeftId(null);
      playSound('wrong', settings.soundEnabled);
      triggerHaptic([35, 45, 35], settings.hapticsEnabled);
      if (!hadMatchError) {
        setHadMatchError(true);
        setMistakesCount((m) => m + 1);
        setCombo(0);
        if (mode === 'lesson') {
          onRecordMistake(lessonId, exercise.id);
          const rem = onLoseHeart();
          if (!unlimitedHearts && rem <= 0) {
            setOutOfHearts(true);
          }
        }
      }
      window.setTimeout(() => setMismatchPair(null), 450);
    }
  };

  const handleCheck = () => {
    if (!exercise || !canCheck) return;
    const res = evaluateExerciseAnswer(exercise, {
      selectedIndex,
      builtTokens: builtWords,
      typedText,
      matchedAll: exercise.type === 'match' && matchedIds.length === exercise.pairs.length,
    });
    setEvaluation(res);

    if (res.isCorrect) {
      playSound('correct', settings.soundEnabled);
      triggerHaptic(20, settings.hapticsEnabled);
      setCombo((c) => c + 1);
      setSolvedExerciseIds((prev) =>
        prev.includes(exercise.id) ? prev : [...prev, exercise.id]
      );
      if (mode === 'review-mistakes' && !currentItem.isRetry) {
        setResolvedMistakeIds((prev) =>
          prev.includes(exercise.id) ? prev : [...prev, exercise.id]
        );
      }
      if (settings.ttsEnabled && settings.autoSpeakFeedback) {
        if (exercise.type === 'dialogue') {
          speakText(exercise.fullLineBSpeech, course.speechLang, { enabled: true });
        } else if (exercise.type === 'build' && exercise.direction === 'to-target') {
          speakText(builtWords.join(' '), course.speechLang, { enabled: true });
        } else if (exercise.type === 'type' && exercise.speechText) {
          speakText(exercise.speechText, course.speechLang, { enabled: true });
        }
      }
    } else {
      playSound('wrong', settings.soundEnabled);
      triggerHaptic([40, 40, 40], settings.hapticsEnabled);
      setCombo(0);
      setMistakesCount((m) => m + 1);
      if (mode === 'lesson') {
        onRecordMistake(lessonId, exercise.id);
        const remaining = onLoseHeart();
        if (!unlimitedHearts && remaining <= 0) {
          setOutOfHearts(true);
        }
      }
      setQueue((prev) => [
        ...prev,
        {
          instanceKey: `${exercise.id}-retry-${prev.length}`,
          exercise,
          isRetry: true,
        },
      ]);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < queue.length) {
      setCurrentIndex((i) => i + 1);
      return;
    }

    const resolvedMistakeKeys =
      mode === 'review-mistakes' && mistakeSourceMap
        ? resolvedMistakeIds
            .map((id) => mistakeSourceMap[id])
            .filter((k): k is { courseId: LanguageCode; lessonId: string; exerciseId: string } => Boolean(k))
        : [];

    const outcome = onComplete({
      mistakesCount,
      totalExercises: exercises.length,
      resolvedMistakeKeys,
    });
    playSound('complete', settings.soundEnabled);
    triggerHaptic([25, 40, 25], settings.hapticsEnabled);
    setCompletionOutcome(outcome);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (completionOutcome || outOfHearts || showExitConfirm || !exercise) return;
      if (e.key === 'Enter') {
        if (evaluation) {
          e.preventDefault();
          handleNext();
        } else if (canCheck) {
          e.preventDefault();
          handleCheck();
        }
        return;
      }
      if (
        !evaluation &&
        (exercise.type === 'choice' ||
          exercise.type === 'dialogue' ||
          (exercise.type === 'listen' && exercise.mode === 'choice'))
      ) {
        const num = Number(e.key);
        const len =
          exercise.type === 'listen'
            ? exercise.options?.length ?? 0
            : exercise.options.length;
        if (num >= 1 && num <= len) {
          setSelectedIndex(num - 1);
          playSound('tap', settings.soundEnabled);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (completionOutcome) {
    const unlockedMeta = completionOutcome.newlyUnlockedAchievements
      .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
      .filter(Boolean);

    return (
      <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-white px-5 py-8 dark:bg-slate-950 safe-top safe-bottom">
        {/* Confetti Burst */}
        <div className="pointer-events-none absolute inset-x-0 top-10 flex justify-center">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className={`absolute h-3 w-2 rounded-sm ${c.color} animate-confetti`}
              style={{ left: c.left, animationDelay: c.delay }}
            />
          ))}
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center text-center animate-pop">
          <MascotOwl mood="cheer" size={128} className="animate-float" />
          <h1 className="mt-4 text-3xl font-black text-slate-900 dark:text-white">
            {mode === 'practice-hearts'
              ? 'Тренировка пройдена!'
              : mode === 'review-mistakes'
              ? 'Ошибки отработаны!'
              : 'Урок завершён!'}
          </h1>
          <p className="mt-1 text-sm font-bold text-slate-500 dark:text-slate-400">{title}</p>

          <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-3 dark:border-amber-800/70 dark:bg-amber-950/40">
              <div className="text-[11px] font-black uppercase text-amber-600 dark:text-amber-400">Опыт</div>
              <div className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">+{completionOutcome.xpEarned}</div>
            </div>
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-800/70 dark:bg-emerald-950/40">
              <div className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400">Точность</div>
              <div className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-300">{completionOutcome.accuracy}%</div>
            </div>
            <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-3 dark:border-sky-800/70 dark:bg-sky-950/40">
              <div className="text-[11px] font-black uppercase text-sky-600 dark:text-sky-400">Кристаллы</div>
              <div className="mt-1 text-2xl font-black text-sky-700 dark:text-sky-300">+{completionOutcome.gemsEarned}</div>
            </div>
          </div>

          {completionOutcome.streakIncremented && (
            <div className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-black text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              <Flame className="h-5 w-5 fill-amber-500 text-amber-600" />
              Ударный режим продлён! Серия: {completionOutcome.nextState.streak} дн.
            </div>
          )}

          {completionOutcome.heartsRestored > 0 && (
            <div className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-100 px-4 py-3 text-sm font-black text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
              <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
              Восстановлено сердец: +{completionOutcome.heartsRestored}
            </div>
          )}

          {unlockedMeta.length > 0 && (
            <div className="mt-4 w-full space-y-2">
              {unlockedMeta.map(
                (ach) =>
                  ach && (
                    <div
                      key={ach.id}
                      className="flex items-center gap-3 rounded-2xl border-2 border-violet-200 bg-violet-50 p-3 text-left dark:border-violet-800 dark:bg-violet-950/40"
                    >
                      <span className="text-2xl">{ach.icon}</span>
                      <div>
                        <div className="text-xs font-black uppercase text-violet-600 dark:text-violet-400">
                          Новое достижение!
                        </div>
                        <div className="text-sm font-black text-slate-900 dark:text-white">{ach.title}</div>
                      </div>
                    </div>
                  )
              )}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-md">
          <button
            type="button"
            onClick={onExit}
            className="w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3.5 text-base font-black uppercase tracking-wide text-white transition active:translate-y-0.5 active:border-b-2"
          >
            Продолжить
          </button>
        </div>
      </div>
    );
  }

  if (!exercise) return null;

  const progressPct = Math.min(100, Math.round((solvedExerciseIds.length / Math.max(1, exercises.length)) * 100));
  const owlMood: OwlMood = evaluation
    ? evaluation.isCorrect
      ? 'happy'
      : 'oops'
    : 'thinking';

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-white dark:bg-slate-950 safe-top safe-bottom">
      {/* Lesson Top Bar */}
      <div className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pb-2 pt-3">
        <button
          type="button"
          onClick={() => setShowExitConfirm(true)}
          className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Выйти из урока"
        >
          <X className="h-6 w-6 stroke-[2.5]" />
        </button>

        <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${Math.max(5, progressPct)}%` }}
          />
          <div className="absolute left-2 right-2 top-1 h-1 rounded-full bg-white/30" />
        </div>

        {combo >= 2 && (
          <div className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-700 dark:bg-amber-950 dark:text-amber-300 animate-pop">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {combo}×
          </div>
        )}

        <div className="flex items-center gap-1 text-sm font-black text-rose-500">
          <Heart className="h-5 w-5 fill-rose-500" />
          {unlimitedHearts || mode !== 'lesson' ? (
            <InfinityIcon className="h-4 w-4" />
          ) : (
            <span>{hearts}</span>
          )}
        </div>
      </div>

      {/* Main Exercise Area */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto px-4 pb-6 pt-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            {currentItem.isRetry ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Повтор ошибки
              </>
            ) : (
              exercise.badge ??
              (exercise.type === 'choice'
                ? 'Выбор перевода'
                : exercise.type === 'build'
                ? 'Соберите фразу'
                : exercise.type === 'match'
                ? 'Найдите пары'
                : exercise.type === 'listen'
                ? 'Аудирование'
                : exercise.type === 'type'
                ? 'Письмо'
                : 'Мини-диалог')
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
            <FlagIcon code={course.id} size={16} />
            {title}
          </span>
        </div>

        {/* Mascot + Prompt */}
        <div className="mb-4 flex items-center gap-3">
          <MascotOwl mood={owlMood} size={58} className="shrink-0" />
          <div className="relative flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-black leading-snug text-slate-900 dark:text-white">
              {exercise.type === 'dialogue' ? exercise.contextTitle : exercise.prompt}
            </h2>
            {'speechText' in exercise && exercise.speechText && exercise.type !== 'listen' && (
              <button
                type="button"
                onClick={() => speakText(exercise.speechText!, course.speechLang, { enabled: true })}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-sky-100 px-3 py-1.5 text-xs font-black text-sky-700 transition hover:bg-sky-200 active:scale-95 dark:bg-sky-950 dark:text-sky-300"
              >
                <Volume2 className="h-4 w-4" />
                Прослушать
              </button>
            )}
          </div>
        </div>

        {/* CHOICE EXERCISE */}
        {exercise.type === 'choice' && (
          <div className="space-y-2.5">
            {exercise.options.map((opt, idx) => {
              const isSelected = selectedIndex === idx;
              const isRight = evaluation && idx === exercise.correctIndex;
              const isWrong = evaluation && isSelected && idx !== exercise.correctIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(evaluation)}
                  onClick={() => {
                    setSelectedIndex(idx);
                    playSound('tap', settings.soundEnabled);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left text-base font-extrabold transition ${
                    isRight
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : isWrong
                      ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 animate-shake'
                      : isSelected
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-black ${
                      isSelected
                        ? 'border-sky-400 bg-sky-500 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* BUILD EXERCISE */}
        {exercise.type === 'build' && (
          <div className="flex flex-1 flex-col justify-between gap-5">
            <div className="min-h-[84px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/70">
              {builtWords.length === 0 ? (
                <div className="flex h-12 items-center justify-center text-sm font-bold text-slate-400">
                  Нажимайте на слова ниже, чтобы собрать фразу
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedTileUids.map((uid) => {
                    const tile = tilePool.find((t) => t.uid === uid);
                    if (!tile) return null;
                    return (
                      <button
                        key={uid}
                        type="button"
                        disabled={Boolean(evaluation)}
                        onClick={() => handleToggleTile(uid)}
                        className="rounded-xl border-2 border-b-4 border-slate-300 bg-white px-3.5 py-2 text-sm font-extrabold text-slate-800 transition hover:bg-slate-50 active:translate-y-0.5 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                      >
                        {tile.text}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              {tilePool.map((tile) => {
                const used = selectedTileUids.includes(tile.uid);
                return (
                  <button
                    key={tile.uid}
                    type="button"
                    disabled={used || Boolean(evaluation)}
                    onClick={() => handleToggleTile(tile.uid)}
                    className={`rounded-xl border-2 border-b-4 px-3.5 py-2 text-sm font-extrabold transition ${
                      used
                        ? 'border-slate-200 bg-slate-200 text-transparent shadow-none dark:border-slate-800 dark:bg-slate-800'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {tile.text}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* MATCH EXERCISE */}
        {exercise.type === 'match' && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2.5">
              {exercise.pairs.map((pair) => {
                const matched = matchedIds.includes(pair.id);
                const selected = selectedLeftId === pair.id;
                const mismatched = mismatchPair?.left === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={matched}
                    onClick={() => handleMatchTap('left', pair.id)}
                    className={`w-full rounded-2xl border-2 border-b-4 px-3 py-3.5 text-center text-sm font-black transition ${
                      matched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-500 opacity-55 dark:border-emerald-900 dark:bg-emerald-950/40'
                        : mismatched
                        ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-200 animate-shake'
                        : selected
                        ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-800 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {pair.target}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              {shuffledRightPairs.map((pair) => {
                const matched = matchedIds.includes(pair.id);
                const mismatched = mismatchPair?.right === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    disabled={matched}
                    onClick={() => handleMatchTap('right', pair.id)}
                    className={`w-full rounded-2xl border-2 border-b-4 px-3 py-3.5 text-center text-sm font-black transition ${
                      matched
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-500 opacity-55 dark:border-emerald-900 dark:bg-emerald-950/40'
                        : mismatched
                        ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-200 animate-shake'
                        : 'border-slate-200 bg-white text-slate-800 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {pair.ru}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LISTEN EXERCISE */}
        {exercise.type === 'listen' && (
          <div className="space-y-4">
            <div className="flex flex-col items-center rounded-3xl border-2 border-sky-100 bg-sky-50/70 p-4 dark:border-sky-900/60 dark:bg-sky-950/30">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => speakText(exercise.speechText, course.speechLang, { enabled: true })}
                  className="flex h-16 w-16 items-center justify-center rounded-2xl border-b-4 border-sky-700 bg-sky-500 text-white transition active:translate-y-0.5 active:border-b-2"
                  aria-label="Воспроизвести фразу"
                >
                  <Volume2 className="h-8 w-8" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    speakText(exercise.speechText, course.speechLang, { slow: true, enabled: true })
                  }
                  className="flex h-12 items-center gap-1.5 rounded-2xl border-2 border-b-4 border-sky-300 bg-white px-3.5 text-xs font-black text-sky-700 transition active:translate-y-0.5 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-300"
                  aria-label="Воспроизвести медленно"
                >
                  <Turtle className="h-5 w-5" />
                  Медленно
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPhonetic((v) => !v)}
                className="mt-3 text-xs font-extrabold text-sky-700 underline decoration-dotted underline-offset-4 dark:text-sky-300"
              >
                {showPhonetic
                  ? `Звучит примерно как: «${exercise.phoneticHint}»`
                  : isSpeechSupported()
                  ? 'Не слышно звук? Показать подсказку'
                  : `Звук недоступен на устройстве · «${exercise.phoneticHint}»`}
              </button>
            </div>

            {exercise.mode === 'choice' && exercise.options ? (
              <div className="space-y-2.5">
                {exercise.options.map((opt, idx) => {
                  const isSelected = selectedIndex === idx;
                  const isRight = evaluation && idx === (exercise.correctIndex ?? 0);
                  const isWrong = evaluation && isSelected && idx !== (exercise.correctIndex ?? 0);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(evaluation)}
                      onClick={() => {
                        setSelectedIndex(idx);
                        playSound('tap', settings.soundEnabled);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3.5 text-left text-base font-extrabold transition ${
                        isRight
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : isWrong
                          ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 animate-shake'
                          : isSelected
                          ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-black text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="min-h-[74px] rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/70">
                  {builtWords.length === 0 ? (
                    <div className="flex h-10 items-center justify-center text-sm font-bold text-slate-400">
                      Соберите услышанную фразу
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selectedTileUids.map((uid) => {
                        const tile = tilePool.find((t) => t.uid === uid);
                        if (!tile) return null;
                        return (
                          <button
                            key={uid}
                            type="button"
                            disabled={Boolean(evaluation)}
                            onClick={() => handleToggleTile(uid)}
                            className="rounded-xl border-2 border-b-4 border-slate-300 bg-white px-3.5 py-2 text-sm font-extrabold text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                          >
                            {tile.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {tilePool.map((tile) => {
                    const used = selectedTileUids.includes(tile.uid);
                    return (
                      <button
                        key={tile.uid}
                        type="button"
                        disabled={used || Boolean(evaluation)}
                        onClick={() => handleToggleTile(tile.uid)}
                        className={`rounded-xl border-2 border-b-4 px-3.5 py-2 text-sm font-extrabold transition ${
                          used
                            ? 'border-slate-200 bg-slate-200 text-transparent dark:border-slate-800 dark:bg-slate-800'
                            : 'border-slate-200 bg-white text-slate-800 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {tile.text}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TYPE EXERCISE */}
        {exercise.type === 'type' && (
          <div className="space-y-3">
            {(exercise.sentenceBefore || exercise.sentenceAfter) && (
              <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 text-base font-extrabold text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                {exercise.sentenceBefore}
                <span className="mx-1 inline-block min-w-[76px] border-b-2 border-sky-500 text-center text-sky-600 dark:text-sky-400">
                  {typedText.trim() || '____'}
                </span>
                {exercise.sentenceAfter}
              </div>
            )}

            <input
              ref={inputRef}
              type="text"
              value={typedText}
              disabled={Boolean(evaluation)}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={exercise.placeholder ?? 'Введите ответ...'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-3.5 text-base font-bold text-slate-900 outline-none transition focus:border-sky-500 disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:disabled:bg-slate-800"
            />

            {exercise.quickChars && exercise.quickChars.length > 0 && !evaluation && (
              <div className="flex flex-wrap gap-1.5">
                {exercise.quickChars.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setTypedText((prev) => prev + ch);
                      inputRef.current?.focus();
                    }}
                    className="rounded-xl border-2 border-b-4 border-slate-200 bg-white px-3 py-1.5 text-sm font-black text-slate-700 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DIALOGUE EXERCISE */}
        {exercise.type === 'dialogue' && (
          <div className="space-y-4">
            <div className="space-y-2.5 rounded-3xl border-2 border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500 text-xs font-black text-white">
                  {exercise.speakerA.slice(0, 1)}
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-none border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-sky-600 dark:text-sky-400">{exercise.speakerA}</span>
                    <button
                      type="button"
                      onClick={() => speakText(exercise.lineA, course.speechLang, { enabled: true })}
                      className="text-sky-600 dark:text-sky-400"
                      aria-label="Озвучить реплику"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-0.5 text-sm font-black text-slate-900 dark:text-white">{exercise.lineA}</div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{exercise.lineATranslation}</div>
                </div>
              </div>

              <div className="flex items-start justify-end gap-2.5">
                <div className="max-w-[85%] rounded-2xl rounded-tr-none border border-emerald-200 bg-emerald-50 p-3 text-right dark:border-emerald-800 dark:bg-emerald-950/60">
                  <div className="text-xs font-black text-emerald-700 dark:text-emerald-400">{exercise.speakerB}</div>
                  <div className="mt-0.5 text-sm font-black text-slate-900 dark:text-white">
                    {exercise.lineBBefore}
                    <span className="mx-1 inline-block rounded-lg bg-white px-2 py-0.5 text-sky-600 ring-1 ring-sky-300 dark:bg-slate-900 dark:text-sky-300 dark:ring-sky-700">
                      {selectedIndex !== null ? exercise.options[selectedIndex] : '____'}
                    </span>
                    {exercise.lineBAfter}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {exercise.options.map((opt, idx) => {
                const isSelected = selectedIndex === idx;
                const isRight = evaluation && idx === exercise.correctIndex;
                const isWrong = evaluation && isSelected && idx !== exercise.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={Boolean(evaluation)}
                    onClick={() => {
                      setSelectedIndex(idx);
                      playSound('tap', settings.soundEnabled);
                    }}
                    className={`rounded-2xl border-2 border-b-4 px-3 py-3 text-center text-sm font-black transition ${
                      isRight
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                        : isWrong
                        ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 animate-shake'
                        : isSelected
                        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                        : 'border-slate-200 bg-white text-slate-800 active:translate-y-0.5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Action / Feedback Banner */}
      <div
        className={`border-t-2 px-4 py-4 transition-colors ${
          evaluation
            ? evaluation.isCorrect
              ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/80'
              : 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/80'
            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
        }`}
      >
        <div className="mx-auto max-w-md">
          {evaluation ? (
            <div className="space-y-3 animate-pop">
              <div className="flex items-start gap-2.5">
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${
                    evaluation.isCorrect ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                >
                  {evaluation.isCorrect ? <Check className="h-4 w-4 stroke-[3]" /> : <X className="h-4 w-4 stroke-[3]" />}
                </div>
                <div className="flex-1 text-sm">
                  <div
                    className={`font-black ${
                      evaluation.isCorrect
                        ? 'text-emerald-800 dark:text-emerald-200'
                        : 'text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    {evaluation.isCorrect ? 'Отлично!' : `Правильный ответ: ${evaluation.expectedDisplay}`}
                  </div>
                  {evaluation.hintNote && (
                    <div className="mt-0.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                      {evaluation.hintNote}
                    </div>
                  )}
                  <div
                    className={`mt-0.5 text-xs font-semibold ${
                      evaluation.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {exercise.explanation}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={`w-full rounded-2xl border-b-4 py-3.5 text-sm font-black uppercase tracking-wide text-white transition active:translate-y-0.5 active:border-b-2 ${
                  evaluation.isCorrect
                    ? 'border-emerald-700 bg-emerald-500'
                    : 'border-rose-700 bg-rose-500'
                }`}
              >
                {currentIndex + 1 < queue.length ? 'Далее' : 'Завершить'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheck}
              className={`w-full rounded-2xl border-b-4 py-3.5 text-sm font-black uppercase tracking-wide transition ${
                canCheck
                  ? 'border-emerald-700 bg-emerald-500 text-white active:translate-y-0.5 active:border-b-2'
                  : 'border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
              }`}
            >
              Проверить
            </button>
          )}
        </div>
      </div>

      {/* Exit Confirmation */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 animate-pop">
            <MascotOwl mood="oops" size={72} className="mx-auto" />
            <h3 className="mt-2 text-lg font-black text-slate-900 dark:text-white">Прервать урок?</h3>
            <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
              Прогресс текущего урока не сохранится.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="w-full rounded-2xl border-b-4 border-sky-700 bg-sky-500 py-3 text-sm font-black text-white"
              >
                Остаться и продолжить
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full rounded-2xl py-2.5 text-sm font-extrabold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                Выйти
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Out of Hearts Modal */}
      {outOfHearts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 animate-pop">
            <MascotOwl mood="oops" size={78} className="mx-auto" />
            <h3 className="mt-2 text-xl font-black text-slate-900 dark:text-white">Сердца закончились!</h3>
            <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">
              Восстановите сердца бесплатной тренировкой, кристаллами или включите режим без ограничений.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setOutOfHearts(false);
                  onStartHeartPractice();
                }}
                className="w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white"
              >
                ❤️ Тренировка (+2 сердца бесплатно)
              </button>
              {gems >= 25 && (
                <button
                  type="button"
                  onClick={() => {
                    if (onRefillHeartsWithGems()) {
                      setOutOfHearts(false);
                    }
                  }}
                  className="w-full rounded-2xl border-b-4 border-sky-700 bg-sky-500 py-3 text-sm font-black text-white"
                >
                  💎 Полные сердца (25 кристаллов)
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onEnableUnlimitedHearts();
                  setOutOfHearts(false);
                }}
                className="w-full rounded-2xl border-2 border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                ∞ Включить бесконечные сердца
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full py-2 text-xs font-extrabold text-slate-400 hover:text-slate-600"
              >
                Выйти на карту
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
