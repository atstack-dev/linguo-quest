import { BookOpenCheck, Flame, Heart, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { getCourse } from '../data/courses';
import { getStoriesForCourse } from '../data/stories';
import type { Story } from '../types/course';
import type { UserState } from '../types/progress';
import { MascotOwl } from './MascotOwl';

interface ReviewViewProps {
  state: UserState;
  onStartMistakesReview: () => void;
  onStartHeartPractice: () => void;
  onStartBlitzPractice: () => void;
  onOpenStory: (story: Story) => void;
}

export function ReviewView({
  state,
  onStartMistakesReview,
  onStartHeartPractice,
  onStartBlitzPractice,
  onOpenStory,
}: ReviewViewProps) {
  const course = getCourse(state.activeCourse);
  const stories = getStoriesForCourse(course.id);
  const courseMistakes = state.mistakes.filter((m) => m.courseId === course.id);
  const completedCount = Object.keys(state.courses[course.id].completedLessons).length;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pb-28 pt-4">
      <div className="flex items-center gap-3 rounded-3xl border-2 border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <MascotOwl mood="idle" size={64} className="shrink-0" />
        <div>
          <h1 className="text-lg font-black text-slate-900 dark:text-white">Центр повторения</h1>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Закрепляйте слова, исправляйте ошибки, читайте мини-истории и восстанавливайте сердца.
          </p>
        </div>
      </div>

      {/* Mistakes Review */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">Работа над ошибками</h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {courseMistakes.length > 0
                  ? `Накоплено заданий для разбора: ${courseMistakes.length}`
                  : 'Отлично! Неразобранных ошибок по этому курсу нет'}
              </p>
            </div>
          </div>
          {courseMistakes.length > 0 && (
            <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-xs font-black text-white">
              {courseMistakes.length}
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={courseMistakes.length === 0}
          onClick={onStartMistakesReview}
          className={`mt-4 w-full rounded-2xl border-b-4 py-3 text-sm font-black transition ${
            courseMistakes.length > 0
              ? 'border-rose-700 bg-rose-500 text-white active:translate-y-0.5 active:border-b-2'
              : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-500'
          }`}
        >
          {courseMistakes.length > 0 ? 'Разобрать ошибки (+20 XP)' : 'Ошибок нет'}
        </button>
      </div>

      {/* Recover Hearts Practice */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <Heart className="h-6 w-6 fill-emerald-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Тренировка за сердца</h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Короткая разминка без риска потерять жизни: даёт +2 ❤️ и +15 XP
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartHeartPractice}
          className="mt-4 w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white transition active:translate-y-0.5 active:border-b-2"
        >
          {state.hearts < state.maxHearts
            ? `Восстановить сердца (${state.hearts}/${state.maxHearts})`
            : 'Пройти разминку (+15 XP)'}
        </button>
      </div>

      {/* Blitz Mix */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <Zap className="h-6 w-6 fill-amber-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Блиц-микс ({course.name})</h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {completedCount > 0
                ? '5 случайных упражнений из пройденных и текущих тем'
                : '5 стартовых упражнений для быстрого разогрева'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartBlitzPractice}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-600 bg-amber-400 py-3 text-sm font-black text-amber-950 transition active:translate-y-0.5 active:border-b-2"
        >
          <Sparkles className="h-4 w-4" />
          Запустить блиц-тренировку
        </button>
      </div>

      {/* Stories Quick Launch */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
          <BookOpenCheck className="h-5 w-5 text-violet-500" />
          Мини-истории ({course.name})
        </div>
        <div className="mt-3 space-y-2">
          {stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => onOpenStory(story)}
              className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-violet-400 dark:border-slate-700 dark:bg-slate-800/70"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{story.icon}</span>
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">{story.title}</div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    +{story.xpReward} XP · +{story.gemsReward} 💎
                  </div>
                </div>
              </div>
              <span className="text-xs font-black text-violet-600 dark:text-violet-400">Читать →</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tip */}
      <div className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3.5 text-xs font-bold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
        <Flame className="h-5 w-5 shrink-0 fill-amber-500 text-amber-500" />
        <span>
          Совет: даже одна быстрая тренировка или мини-история в день продлевает вашу ударную серию!
        </span>
      </div>
    </div>
  );
}
