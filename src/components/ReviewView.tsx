import { Flame, Heart, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { getCourse } from '../data/courses';
import type { UserState } from '../types/progress';
import { MascotOwl } from './MascotOwl';

interface ReviewViewProps {
  state: UserState;
  onStartMistakesReview: () => void;
  onStartHeartPractice: () => void;
  onStartBlitzPractice: () => void;
}

export function ReviewView({
  state,
  onStartMistakesReview,
  onStartHeartPractice,
  onStartBlitzPractice,
}: ReviewViewProps) {
  const course = getCourse(state.activeCourse);
  const courseMistakes = state.mistakes.filter((m) => m.courseId === course.id);
  const completedCount = Object.keys(state.courses[course.id].completedLessons).length;

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 pb-28 pt-4">
      <div className="flex items-center gap-3 rounded-3xl border-2 border-slate-200 bg-white p-4">
        <MascotOwl mood="idle" size={64} className="shrink-0" />
        <div>
          <h1 className="text-lg font-black text-slate-900">Центр повторения</h1>
          <p className="text-xs font-bold text-slate-500">
            Закрепляйте слова, исправляйте ошибки и восстанавливайте сердца.
          </p>
        </div>
      </div>

      {/* Mistakes Review */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <RotateCcw className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900">Работа над ошибками</h2>
              <p className="text-xs font-bold text-slate-500">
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
              : 'border-slate-200 bg-slate-100 text-slate-400'
          }`}
        >
          {courseMistakes.length > 0 ? 'Разобрать ошибки (+20 XP)' : 'Ошибок нет'}
        </button>
      </div>

      {/* Recover Hearts Practice */}
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Heart className="h-6 w-6 fill-emerald-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">Тренировка за сердца</h2>
            <p className="text-xs font-bold text-slate-500">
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
      <div className="rounded-3xl border-2 border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Zap className="h-6 w-6 fill-amber-500" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900">Блиц-микс ({course.name})</h2>
            <p className="text-xs font-bold text-slate-500">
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

      {/* Tip card */}
      <div className="flex items-center gap-3 rounded-2xl bg-sky-50 p-3.5 text-xs font-bold text-sky-800">
        <Flame className="h-5 w-5 shrink-0 fill-amber-500 text-amber-500" />
        <span>
          Совет: даже одна быстрая тренировка в день продлевает вашу ударную серию!
        </span>
      </div>
    </div>
  );
}
