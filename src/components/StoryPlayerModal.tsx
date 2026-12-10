import { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Sparkles, Volume2, X } from 'lucide-react';
import type { Story } from '../types/course';
import { playSound, speakText } from '../utils/audio';
import { MascotOwl } from './MascotOwl';

interface StoryPlayerModalProps {
  story: Story;
  speechLang: string;
  soundEnabled: boolean;
  ttsEnabled: boolean;
  onFinish: () => { xpEarned: number; gemsEarned: number };
  onClose: () => void;
}

export function StoryPlayerModal({
  story,
  speechLang,
  soundEnabled,
  ttsEnabled,
  onFinish,
  onClose,
}: StoryPlayerModalProps) {
  const [visibleCount, setVisibleCount] = useState(1);
  const [showTranslations, setShowTranslations] = useState(true);
  const [answeredSteps, setAnsweredSteps] = useState<Record<string, number>>({});
  const [reward, setReward] = useState<{ xpEarned: number; gemsEarned: number } | null>(null);

  const currentStep = story.steps[visibleCount - 1];
  const needsQuestionAnswer =
    Boolean(currentStep?.question) && answeredSteps[currentStep.id] === undefined;
  const isLastStep = visibleCount >= story.steps.length;

  useEffect(() => {
    if (!currentStep || !ttsEnabled) return;
    const t = window.setTimeout(() => {
      speakText(currentStep.text, speechLang, { enabled: ttsEnabled });
    }, 150);
    return () => window.clearTimeout(t);
  }, [currentStep?.id, speechLang, ttsEnabled]);

  const handleContinue = () => {
    if (needsQuestionAnswer) return;
    if (!isLastStep) {
      playSound('tap', soundEnabled);
      setVisibleCount((c) => c + 1);
    } else {
      const res = onFinish();
      playSound('complete', soundEnabled);
      setReward(res);
    }
  };

  if (reward) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col justify-between bg-white px-5 py-8 dark:bg-slate-950 safe-top safe-bottom">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center text-center animate-pop">
          <MascotOwl mood="cheer" size={120} className="animate-float" />
          <span className="mt-3 rounded-full bg-violet-100 px-3 py-1 text-xs font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            История пройдена
          </span>
          <h2 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{story.title}</h2>
          <div className="mt-5 grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 dark:border-amber-800/60 dark:bg-amber-950/40">
              <div className="text-xs font-black uppercase text-amber-600 dark:text-amber-400">Опыт</div>
              <div className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-300">+{reward.xpEarned}</div>
            </div>
            <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4 dark:border-sky-800/60 dark:bg-sky-950/40">
              <div className="text-xs font-black uppercase text-sky-600 dark:text-sky-400">Кристаллы</div>
              <div className="mt-1 text-2xl font-black text-sky-700 dark:text-sky-300">+{reward.gemsEarned}</div>
            </div>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3.5 text-sm font-black uppercase text-white active:translate-y-0.5 active:border-b-2"
          >
            Отлично
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-slate-950 safe-top safe-bottom">
      {/* Header */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Закрыть историю"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-black text-slate-900 dark:text-white">
            {story.icon} {story.title}
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-violet-500 transition-all duration-300"
              style={{ width: `${Math.round((visibleCount / story.steps.length) * 100)}%` }}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowTranslations((v) => !v)}
          className="flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-extrabold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          title="Переключить перевод"
        >
          {showTranslations ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Перевод</span>
        </button>
      </div>

      {/* Story Dialogue Stream */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {story.steps.slice(0, visibleCount).map((step) => {
          const picked = answeredSteps[step.id];
          return (
            <div key={step.id} className="space-y-2.5 animate-pop">
              <div className="flex items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-lg dark:bg-violet-950">
                  {step.avatar ?? '💬'}
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-none border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                      {step.speaker}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakText(step.text, speechLang, { enabled: true })}
                      className="rounded-lg bg-sky-50 p-1 text-sky-600 dark:bg-sky-950 dark:text-sky-400"
                      aria-label="Озвучить реплику"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1 text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-100">
                    {step.text}
                  </p>
                  {showTranslations && (
                    <p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {step.translation}
                    </p>
                  )}
                </div>
              </div>

              {step.question && (
                <div className="ml-11 rounded-2xl border-2 border-violet-200 bg-violet-50/80 p-3.5 dark:border-violet-800/60 dark:bg-violet-950/30">
                  <div className="flex items-center gap-1.5 text-xs font-black text-violet-700 dark:text-violet-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Проверка понимания
                  </div>
                  <p className="mt-1 text-sm font-black text-slate-900 dark:text-white">
                    {step.question.prompt}
                  </p>
                  <div className="mt-2.5 space-y-1.5">
                    {step.question.options.map((opt, idx) => {
                      const isPicked = picked === idx;
                      const isRight = picked !== undefined && idx === step.question!.correctIndex;
                      const isWrong =
                        picked !== undefined && isPicked && idx !== step.question!.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={picked !== undefined}
                          onClick={() => {
                            setAnsweredSteps((prev) => ({ ...prev, [step.id]: idx }));
                            playSound(
                              idx === step.question!.correctIndex ? 'correct' : 'wrong',
                              soundEnabled
                            );
                          }}
                          className={`flex w-full items-center justify-between rounded-xl border-2 px-3 py-2 text-left text-xs font-extrabold transition ${
                            isRight
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : isWrong
                              ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                          }`}
                        >
                          <span>{opt}</span>
                          {isRight && <Check className="h-4 w-4 text-emerald-500" />}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <p className="mt-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                      {step.question.explanation}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer CTA */}
      <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            disabled={needsQuestionAnswer}
            onClick={handleContinue}
            className={`w-full rounded-2xl border-b-4 py-3.5 text-sm font-black uppercase tracking-wide transition ${
              needsQuestionAnswer
                ? 'border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
                : 'border-violet-700 bg-violet-500 text-white active:translate-y-0.5 active:border-b-2'
            }`}
          >
            {needsQuestionAnswer
              ? 'Ответьте на вопрос выше'
              : isLastStep
              ? `Завершить историю (+${story.xpReward} XP)`
              : 'Продолжить'}
          </button>
        </div>
      </div>
    </div>
  );
}
