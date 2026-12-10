import { useState } from 'react';
import {
  BookOpenCheck,
  BookText,
  Check,
  Gift,
  GraduationCap,
  Lock,
  Play,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { getCourse } from '../data/courses';
import { getStoriesForCourse } from '../data/stories';
import { getNextUnlockedLessonId, isLessonUnlocked } from '../state/progressEngine';
import type { Lesson, Story, Unit, UnitColor } from '../types/course';
import type { UserState } from '../types/progress';
import { speakText } from '../utils/audio';
import { getLocalDateKey } from '../utils/storage';
import { FlagIcon } from './FlagIcon';
import { MascotOwl } from './MascotOwl';

interface CoursePathViewProps {
  state: UserState;
  onStartLesson: (lessonId: string) => void;
  onJumpToLesson: (lessonId: string) => void;
  onClaimDailyChest: () => { ok: boolean; gemsEarned: number };
  onOpenStory: (story: Story) => void;
  onOpenPlacement: () => void;
}

const UNIT_THEMES: Record<
  UnitColor,
  {
    banner: string;
    bannerBorder: string;
    nodeBg: string;
    nodeBorder: string;
    ring: string;
    badge: string;
  }
> = {
  emerald: {
    banner: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white',
    bannerBorder: 'border-b-4 border-emerald-700',
    nodeBg: 'bg-emerald-500 text-white',
    nodeBorder: 'border-b-[6px] border-emerald-700',
    ring: 'ring-emerald-300 dark:ring-emerald-500/40',
    badge: 'bg-emerald-700/40 text-white',
  },
  sky: {
    banner: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
    bannerBorder: 'border-b-4 border-sky-700',
    nodeBg: 'bg-sky-500 text-white',
    nodeBorder: 'border-b-[6px] border-sky-700',
    ring: 'ring-sky-300 dark:ring-sky-500/40',
    badge: 'bg-sky-700/40 text-white',
  },
  violet: {
    banner: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white',
    bannerBorder: 'border-b-4 border-violet-700',
    nodeBg: 'bg-violet-500 text-white',
    nodeBorder: 'border-b-[6px] border-violet-700',
    ring: 'ring-violet-300 dark:ring-violet-500/40',
    badge: 'bg-violet-700/40 text-white',
  },
  amber: {
    banner: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white',
    bannerBorder: 'border-b-4 border-amber-700',
    nodeBg: 'bg-amber-500 text-white',
    nodeBorder: 'border-b-[6px] border-amber-700',
    ring: 'ring-amber-300 dark:ring-amber-500/40',
    badge: 'bg-amber-700/40 text-white',
  },
  rose: {
    banner: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white',
    bannerBorder: 'border-b-4 border-rose-700',
    nodeBg: 'bg-rose-500 text-white',
    nodeBorder: 'border-b-[6px] border-rose-700',
    ring: 'ring-rose-300 dark:ring-rose-500/40',
    badge: 'bg-rose-700/40 text-white',
  },
};

const NODE_OFFSETS = [0, -38, -56, -34, 0, 38, 56, 34];

export function CoursePathView({
  state,
  onStartLesson,
  onJumpToLesson,
  onClaimDailyChest,
  onOpenStory,
  onOpenPlacement,
}: CoursePathViewProps) {
  const course = getCourse(state.activeCourse);
  const stories = getStoriesForCourse(course.id);
  const courseProgress = state.courses[course.id];
  const nextLessonId = getNextUnlockedLessonId(state, course.id);
  const [guidebookUnit, setGuidebookUnit] = useState<Unit | null>(null);
  const [lockedLesson, setLockedLesson] = useState<Lesson | null>(null);
  const [chestToast, setChestToast] = useState<string | null>(null);

  const dailyPct = Math.min(100, Math.round((state.todayXp / state.settings.dailyGoalXp) * 100));
  const completedCount = Object.keys(courseProgress.completedLessons).length;
  const totalLessons = course.lessons.length;
  const chestAvailable = state.claimedDailyChestDate !== getLocalDateKey();

  const handleClaimChest = () => {
    const res = onClaimDailyChest();
    if (res.ok) {
      setChestToast(`Сундук открыт! +${res.gemsEarned} 💎`);
      window.setTimeout(() => setChestToast(null), 2600);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-28 pt-4">
      {/* Daily Goal + Quick Actions Hero */}
      <div className="mb-4 rounded-3xl border-2 border-slate-200/90 bg-white/90 p-4 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <MascotOwl mood={dailyPct >= 100 ? 'cheer' : 'happy'} size={62} className="shrink-0 animate-float" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <FlagIcon code={course.id} size={18} />
                {course.name} · {completedCount}/{totalLessons}
              </span>
              {state.inventory.doubleXpLessonsLeft > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Zap className="h-3 w-3 fill-amber-500" />
                  2× XP ({state.inventory.doubleXpLessonsLeft})
                </span>
              )}
            </div>
            <h1 className="mt-0.5 truncate text-base font-black text-slate-900 dark:text-white">
              {dailyPct >= 100 ? 'Дневная цель выполнена!' : 'Продолжайте движение'}
            </h1>
            <div className="mt-2">
              <div className="mb-1 flex justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>Цель дня</span>
                <span className="text-slate-800 dark:text-slate-200">
                  {state.todayXp} / {state.settings.dailyGoalXp} XP
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    dailyPct >= 100 ? 'bg-amber-400' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(6, dailyPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Daily Chest + Placement Test Quick Row */}
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={!chestAvailable}
            onClick={handleClaimChest}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-2xl border-b-4 px-3 py-2 text-xs font-black transition ${
              chestAvailable
                ? 'border-amber-600 bg-amber-400 text-amber-950 active:translate-y-0.5 active:border-b-2'
                : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-500'
            }`}
          >
            <Gift className="h-4 w-4" />
            {chestAvailable ? 'Сундук дня (+15 💎)' : 'Сундук открыт ✓'}
          </button>

          <button
            type="button"
            onClick={onOpenPlacement}
            className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <GraduationCap className="h-4 w-4 text-violet-500" />
            Тест уровня
          </button>
        </div>

        {chestToast && (
          <div className="mt-2.5 rounded-xl bg-amber-100 px-3 py-1.5 text-center text-xs font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pop">
            {chestToast}
          </div>
        )}
      </div>

      {/* Interactive Stories Strip */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <BookOpenCheck className="h-4 w-4" />
            Мини-истории с озвучкой
          </span>
          <span className="text-[11px] font-bold text-slate-400">
            {stories.filter((s) => state.completedStories.includes(s.id)).length}/{stories.length}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {stories.map((story) => {
            const done = state.completedStories.includes(story.id);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => onOpenStory(story)}
                className="flex flex-col justify-between rounded-2xl border-2 border-b-4 border-slate-200 bg-white/95 p-3 text-left transition hover:border-violet-300 active:translate-y-0.5 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-violet-700"
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{story.icon}</span>
                  {done ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      Пройдено
                    </span>
                  ) : (
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      +{story.xpReward} XP
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <div className="text-xs font-black leading-tight text-slate-900 dark:text-white">
                    {story.title}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {story.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Units & Winding S-Curve Nodes */}
      <div className="space-y-8">
        {course.units.map((unit) => {
          const theme = UNIT_THEMES[unit.color];
          const unitLessons = course.lessons.filter((l) => l.unitId === unit.id);
          const unitDone = unitLessons.filter((l) => (courseProgress.completedLessons[l.id] ?? 0) > 0).length;

          return (
            <section key={unit.id} className="space-y-6">
              {/* Unit Header Banner */}
              <div className={`rounded-3xl p-4 shadow-md ${theme.banner} ${theme.bannerBorder}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${theme.badge}`}>
                      Раздел {unit.number} · {unitDone}/{unitLessons.length}
                    </div>
                    <h2 className="mt-1.5 text-xl font-black leading-tight">{unit.title}</h2>
                    <p className="mt-0.5 text-sm font-semibold opacity-90">{unit.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGuidebookUnit(unit)}
                    className="flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-white/30 bg-white/15 px-3 py-2 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
                  >
                    <BookText className="h-4 w-4" />
                    <span>Памятка</span>
                  </button>
                </div>
              </div>

              {/* Winding Path Nodes */}
              <div className="relative flex flex-col items-center gap-6 py-2">
                {unitLessons.map((lesson, idx) => {
                  const unlocked = isLessonUnlocked(state, course.id, lesson.id);
                  const completions = courseProgress.completedLessons[lesson.id] ?? 0;
                  const bestAcc = courseProgress.bestAccuracy[lesson.id];
                  const isCurrent = lesson.id === nextLessonId;
                  const offsetX = NODE_OFFSETS[idx % NODE_OFFSETS.length];

                  return (
                    <div
                      key={lesson.id}
                      className="relative flex flex-col items-center"
                      style={{ transform: `translateX(${offsetX}px)` }}
                    >
                      {isCurrent && (
                        <div className="mb-2 animate-bounce rounded-xl border-2 border-emerald-400 bg-white px-3 py-1 text-xs font-black uppercase tracking-wide text-emerald-600 shadow-md dark:bg-slate-900 dark:text-emerald-400">
                          {completions > 0 ? 'Повторить' : 'Начать'}
                          <div className="mx-auto -mb-2.5 mt-0.5 h-2 w-2 rotate-45 border-b-2 border-r-2 border-emerald-400 bg-white dark:bg-slate-900" />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            onStartLesson(lesson.id);
                          } else {
                            setLockedLesson(lesson);
                          }
                        }}
                        aria-label={`${lesson.title}${unlocked ? '' : ' (заблокировано)'}`}
                        className={`group relative flex h-20 w-20 items-center justify-center rounded-full text-3xl shadow-md transition active:translate-y-1 ${
                          unlocked
                            ? completions > 0
                              ? `${theme.nodeBg} ${theme.nodeBorder} ring-4 ring-amber-300/80`
                              : `${theme.nodeBg} ${theme.nodeBorder} ${isCurrent ? `ring-8 ${theme.ring}` : ''}`
                            : 'border-b-[6px] border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-500'
                        }`}
                      >
                        {unlocked ? (
                          <span>{lesson.icon}</span>
                        ) : (
                          <Lock className="h-7 w-7 stroke-[2.5]" />
                        )}

                        {completions > 0 && (
                          <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-white shadow dark:border-slate-900">
                            {completions >= 2 ? (
                              <Star className="h-3.5 w-3.5 fill-white" />
                            ) : (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            )}
                          </span>
                        )}
                      </button>

                      <div className="mt-2 max-w-[165px] text-center">
                        <div
                          className={`text-sm font-black ${
                            unlocked
                              ? 'text-slate-800 dark:text-slate-100'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {lesson.title}
                        </div>
                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {completions > 0 && bestAcc !== undefined
                            ? `Лучшее: ${bestAcc}% · +${lesson.xpReward} XP`
                            : lesson.subtitle}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Guidebook Modal */}
      {guidebookUnit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/65 sm:items-center sm:p-4">
          <div className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 sm:rounded-3xl animate-pop">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Памятка · Раздел {guidebookUnit.number}
                </span>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{guidebookUnit.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setGuidebookUnit(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Закрыть памятку"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {guidebookUnit.guidebook.summary}
            </p>

            <div className="mt-4 space-y-2.5">
              {guidebookUnit.guidebook.points.map((pt, i) => (
                <div
                  key={i}
                  className="rounded-2xl border-2 border-slate-100 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-black text-slate-900 dark:text-white">{pt.target}</span>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(pt.target.replace(/\//g, ' '), course.speechLang, {
                          enabled: state.settings.ttsEnabled,
                        })
                      }
                      className="rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-600 hover:bg-sky-100 dark:bg-sky-950 dark:text-sky-300"
                    >
                      🔊 Озвучить
                    </button>
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">{pt.ru}</div>
                  {pt.note && <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{pt.note}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Locked Lesson Modal */}
      {lockedLesson && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/65 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 sm:rounded-3xl animate-pop">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl dark:bg-slate-800">
                {lockedLesson.icon}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-black text-slate-900 dark:text-white">{lockedLesson.title}</h3>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{lockedLesson.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setLockedLesson(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Закрыть"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
              Этот урок откроется после прохождения предыдущих шагов. Если вы уже знаете базовый материал, можно перейти сразу сюда или пройти экспресс-тест уровня.
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setLockedLesson(null);
                  onStartLesson(nextLessonId);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white active:translate-y-0.5 active:border-b-2"
              >
                <Play className="h-4 w-4 fill-white" />
                Открыть следующий доступный урок
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = lockedLesson.id;
                  onJumpToLesson(id);
                  setLockedLesson(null);
                  onStartLesson(id);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Sparkles className="h-4 w-4 text-amber-500" />
                Открыть досрочно и начать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
