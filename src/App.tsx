import { useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { CoursePathView } from './components/CoursePathView';
import { LessonPlayer } from './components/LessonPlayer';
import { MascotOwl } from './components/MascotOwl';
import { PhoneConnectModal } from './components/PhoneConnectModal';
import { ProfilePhoneView } from './components/ProfilePhoneView';
import { ReviewView } from './components/ReviewView';
import { ShopView } from './components/ShopView';
import { TopBar } from './components/TopBar';
import { VocabView } from './components/VocabView';
import { getCourse, getExerciseById, getLessonById } from './data/courses';
import { isLessonUnlocked } from './state/progressEngine';
import { useUserProgress } from './state/useUserProgress';
import type { Exercise, LanguageCode } from './types/course';
import type { AppTab } from './types/progress';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ActiveSession {
  key: string;
  courseId: LanguageCode;
  lessonId: string;
  title: string;
  exercises: Exercise[];
  mode: 'lesson' | 'practice-hearts' | 'review-mistakes';
  mistakeSourceMap?: Record<string, { courseId: LanguageCode; lessonId: string; exerciseId: string }>;
}

function sampleExercises(pool: Exercise[], count: number): Exercise[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function App() {
  const {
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
  } = useUserProgress();

  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [noHeartsPromptLessonId, setNoHeartsPromptLessonId] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleTriggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const activeCourse = getCourse(state.activeCourse);
  const courseMistakes = state.mistakes.filter((m) => m.courseId === activeCourse.id);

  const launchLesson = (lessonId: string) => {
    const lesson = getLessonById(activeCourse, lessonId);
    if (!lesson) return;
    if (!state.settings.unlimitedHearts && state.hearts <= 0) {
      setNoHeartsPromptLessonId(lessonId);
      return;
    }
    setActiveSession({
      key: `${lesson.id}-${Date.now()}`,
      courseId: activeCourse.id,
      lessonId: lesson.id,
      title: lesson.title,
      exercises: lesson.exercises,
      mode: 'lesson',
    });
  };

  const launchHeartPractice = () => {
    const unlockedExercises = activeCourse.lessons
      .filter((l) => isLessonUnlocked(state, activeCourse.id, l.id))
      .flatMap((l) => l.exercises);
    const pool = unlockedExercises.length >= 4 ? unlockedExercises : activeCourse.lessons[0].exercises;
    setActiveSession({
      key: `practice-${Date.now()}`,
      courseId: activeCourse.id,
      lessonId: activeCourse.lessons[0].id,
      title: 'Восстановление сердец',
      exercises: sampleExercises(pool, 4),
      mode: 'practice-hearts',
    });
  };

  const launchBlitzPractice = () => {
    const unlockedExercises = activeCourse.lessons
      .filter((l) => isLessonUnlocked(state, activeCourse.id, l.id))
      .flatMap((l) => l.exercises);
    const pool = unlockedExercises.length >= 5 ? unlockedExercises : activeCourse.lessons.slice(0, 2).flatMap((l) => l.exercises);
    setActiveSession({
      key: `blitz-${Date.now()}`,
      courseId: activeCourse.id,
      lessonId: activeCourse.lessons[0].id,
      title: 'Блиц-микс',
      exercises: sampleExercises(pool, 5),
      mode: 'practice-hearts',
    });
  };

  const launchMistakesReview = () => {
    const resolvedExercises: Exercise[] = [];
    const mistakeSourceMap: Record<
      string,
      { courseId: LanguageCode; lessonId: string; exerciseId: string }
    > = {};

    for (const m of courseMistakes.slice(0, 8)) {
      const found = getExerciseById(activeCourse, m.lessonId, m.exerciseId);
      if (found) {
        resolvedExercises.push(found.exercise);
        mistakeSourceMap[found.exercise.id] = {
          courseId: m.courseId,
          lessonId: m.lessonId,
          exerciseId: m.exerciseId,
        };
      }
    }

    if (resolvedExercises.length === 0) return;

    setActiveSession({
      key: `mistakes-${Date.now()}`,
      courseId: activeCourse.id,
      lessonId: activeCourse.lessons[0].id,
      title: 'Работа над ошибками',
      exercises: resolvedExercises,
      mode: 'review-mistakes',
      mistakeSourceMap,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-slate-100 text-slate-900">
      <div className="mx-auto min-h-[100dvh] max-w-md bg-slate-50 shadow-xl ring-1 ring-slate-200/80">
        <TopBar
          state={state}
          onSelectCourse={switchCourse}
          onOpenPhoneModal={() => setPhoneModalOpen(true)}
        />

        <main>
          {activeTab === 'learn' && (
            <CoursePathView
              state={state}
              onStartLesson={launchLesson}
              onJumpToLesson={(lessonId) => jumpToLesson(activeCourse.id, lessonId)}
            />
          )}

          {activeTab === 'vocab' && <VocabView state={state} />}

          {activeTab === 'review' && (
            <ReviewView
              state={state}
              onStartMistakesReview={launchMistakesReview}
              onStartHeartPractice={launchHeartPractice}
              onStartBlitzPractice={launchBlitzPractice}
            />
          )}

          {activeTab === 'shop' && <ShopView state={state} onBuyItem={buyItem} />}

          {activeTab === 'profile' && (
            <ProfilePhoneView
              state={state}
              onSelectCourse={switchCourse}
              onUpdateSettings={updateSettings}
              onOpenPhoneModal={() => setPhoneModalOpen(true)}
              onImportJson={importJson}
              onResetAll={resetAll}
              canInstallPwa={Boolean(installPrompt)}
              onTriggerInstall={handleTriggerInstall}
            />
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          mistakesCount={courseMistakes.length}
          onChangeTab={setActiveTab}
        />
      </div>

      {/* Active Lesson Fullscreen Player */}
      {activeSession && (
        <LessonPlayer
          key={activeSession.key}
          course={getCourse(activeSession.courseId)}
          title={activeSession.title}
          lessonId={activeSession.lessonId}
          exercises={activeSession.exercises}
          mode={activeSession.mode}
          mistakeSourceMap={activeSession.mistakeSourceMap}
          hearts={state.hearts}
          maxHearts={state.maxHearts}
          unlimitedHearts={state.settings.unlimitedHearts}
          gems={state.gems}
          settings={state.settings}
          onLoseHeart={() => {
            const next = loseHeart();
            return next.hearts;
          }}
          onRecordMistake={(lessonId, exerciseId) =>
            recordMistake({ courseId: activeSession.courseId, lessonId, exerciseId })
          }
          onRefillHeartsWithGems={() => buyItem('refill-hearts').ok}
          onEnableUnlimitedHearts={() => updateSettings({ unlimitedHearts: true })}
          onStartHeartPractice={() => {
            setActiveSession(null);
            launchHeartPractice();
          }}
          onComplete={({ mistakesCount, totalExercises, resolvedMistakeKeys }) =>
            completeSession({
              courseId: activeSession.courseId,
              lessonId: activeSession.lessonId,
              mistakesCount,
              totalExercises,
              mode: activeSession.mode,
              resolvedMistakeKeys,
            })
          }
          onExit={() => setActiveSession(null)}
        />
      )}

      {/* Pre-lesson Out of Hearts Modal */}
      {noHeartsPromptLessonId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-2xl animate-pop">
            <MascotOwl mood="oops" size={74} className="mx-auto" />
            <h3 className="mt-2 text-xl font-black text-slate-900">Нужны сердца!</h3>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Сейчас у вас 0 ❤️. Пройдите быструю тренировку или восстановите сердца, чтобы начать новый урок.
            </p>
            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setNoHeartsPromptLessonId(null);
                  launchHeartPractice();
                }}
                className="w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white"
              >
                ❤️ Тренировка (+2 сердца бесплатно)
              </button>
              {state.gems >= 25 && (
                <button
                  type="button"
                  onClick={() => {
                    const id = noHeartsPromptLessonId;
                    if (buyItem('refill-hearts').ok) {
                      setNoHeartsPromptLessonId(null);
                      const lesson = getLessonById(activeCourse, id);
                      if (lesson) {
                        setActiveSession({
                          key: `${lesson.id}-${Date.now()}`,
                          courseId: activeCourse.id,
                          lessonId: lesson.id,
                          title: lesson.title,
                          exercises: lesson.exercises,
                          mode: 'lesson',
                        });
                      }
                    }
                  }}
                  className="w-full rounded-2xl border-b-4 border-sky-700 bg-sky-500 py-3 text-sm font-black text-white"
                >
                  💎 Полные сердца за 25 кристаллов
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const id = noHeartsPromptLessonId;
                  updateSettings({ unlimitedHearts: true });
                  setNoHeartsPromptLessonId(null);
                  const lesson = getLessonById(activeCourse, id);
                  if (lesson) {
                    setActiveSession({
                      key: `${lesson.id}-${Date.now()}`,
                      courseId: activeCourse.id,
                      lessonId: lesson.id,
                      title: lesson.title,
                      exercises: lesson.exercises,
                      mode: 'lesson',
                    });
                  }
                }}
                className="w-full rounded-2xl border-2 border-slate-200 bg-white py-2.5 text-sm font-extrabold text-slate-700"
              >
                ∞ Включить бесконечные сердца
              </button>
              <button
                type="button"
                onClick={() => setNoHeartsPromptLessonId(null)}
                className="w-full py-1.5 text-xs font-extrabold text-slate-400"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Phone Launch & QR Modal */}
      <PhoneConnectModal
        open={phoneModalOpen}
        onClose={() => setPhoneModalOpen(false)}
        canInstallPwa={Boolean(installPrompt)}
        onTriggerInstall={handleTriggerInstall}
      />
    </div>
  );
}
export default App;
