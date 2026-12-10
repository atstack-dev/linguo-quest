import { useState } from 'react';
import { ChevronDown, Flame, Gem, Heart, Infinity as InfinityIcon, Smartphone } from 'lucide-react';
import { COURSES, getCourse } from '../data/courses';
import type { LanguageCode } from '../types/course';
import type { UserState } from '../types/progress';
import { getLocalDateKey } from '../utils/storage';

interface TopBarProps {
  state: UserState;
  onSelectCourse: (id: LanguageCode) => void;
  onOpenPhoneModal: () => void;
}

export function TopBar({ state, onSelectCourse, onOpenPhoneModal }: TopBarProps) {
  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const activeCourse = getCourse(state.activeCourse);
  const streakActiveToday = state.lastActiveDate === getLocalDateKey();
  const isNativeApp = typeof window !== 'undefined' && 'Capacitor' in window;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md safe-top">
      <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-3 pb-2.5 pt-1">
        {/* Course switcher button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setCourseMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm font-extrabold text-slate-800 transition hover:bg-slate-100 active:scale-95"
            aria-label="Выбрать курс"
          >
            <span className="text-lg leading-none">{activeCourse.flag}</span>
            <span className="hidden xs:inline sm:inline">{activeCourse.name}</span>
            <ChevronDown className="h-4 w-4 text-slate-500" />
          </button>

          {courseMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setCourseMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-xl animate-pop">
                <div className="px-2 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Курсы языков
                </div>
                <div className="mt-1 space-y-1">
                  {COURSES.map((course) => {
                    const isSelected = course.id === state.activeCourse;
                    const doneCount = Object.keys(state.courses[course.id].completedLessons).length;
                    return (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => {
                          onSelectCourse(course.id);
                          setCourseMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                          isSelected
                            ? 'bg-emerald-50 text-emerald-800 ring-2 ring-emerald-400'
                            : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{course.flag}</span>
                          <div>
                            <div className="text-sm font-extrabold">{course.name}</div>
                            <div className="text-xs font-semibold text-slate-500">
                              {doneCount} / {course.lessons.length} уроков · {state.courses[course.id].xp} XP
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white">
                            АКТИВЕН
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Gamification stats */}
        <div className="flex items-center gap-2.5">
          <div
            className={`flex items-center gap-1 rounded-xl px-2 py-1 text-sm font-black ${
              streakActiveToday
                ? 'bg-amber-50 text-amber-600'
                : 'bg-slate-50 text-slate-500'
            }`}
            title="Ударный режим (дней подряд)"
          >
            <Flame className={`h-4 w-4 ${streakActiveToday ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
            <span>{state.streak}</span>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl bg-sky-50 px-2 py-1 text-sm font-black text-sky-600"
            title="Кристаллы"
          >
            <Gem className="h-4 w-4 fill-sky-400 text-sky-500" />
            <span>{state.gems}</span>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl bg-rose-50 px-2 py-1 text-sm font-black text-rose-600"
            title="Сердца (жизни)"
          >
            <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
            {state.settings.unlimitedHearts ? (
              <InfinityIcon className="h-4 w-4" />
            ) : (
              <span>{state.hearts}</span>
            )}
          </div>

          {!isNativeApp && (
            <button
              type="button"
              onClick={onOpenPhoneModal}
              className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-600 transition hover:border-emerald-400 hover:text-emerald-600 active:scale-95"
              title="Открыть на телефоне"
              aria-label="Открыть на телефоне"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
