import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { PLACEMENT_TESTS } from '../data/placement';
import type { Course } from '../types/course';
import { MascotOwl } from './MascotOwl';

interface PlacementQuizModalProps {
  course: Course;
  onFinish: (correctCount: number) => void;
  onClose: () => void;
}

export function PlacementQuizModal({ course, onFinish, onClose }: PlacementQuizModalProps) {
  const questions = PLACEMENT_TESTS[course.id];
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[index];

  const handleNext = () => {
    if (selected === null) return;
    const nextCorrect = correctCount + (selected === q.correctIndex ? 1 : 0);
    setCorrectCount(nextCorrect);

    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected(null);
    } else {
      setDone(true);
      onFinish(nextCorrect);
    }
  };

  const unlockedTitle =
    correctCount >= 4
      ? 'Раздел 4 открыт!'
      : correctCount === 3
      ? 'Раздел 3 открыт!'
      : correctCount === 2
      ? 'Раздел 2 открыт!'
      : 'Начинаем с Раздела 1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 animate-pop">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700 dark:bg-amber-950 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Экспресс-тест уровня ({course.name})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Закрыть тест"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {done ? (
          <div className="mt-4 text-center">
            <MascotOwl mood="cheer" size={88} className="mx-auto" />
            <h3 className="mt-3 text-xl font-black text-slate-900 dark:text-white">{unlockedTitle}</h3>
            <p className="mt-1 text-sm font-bold text-slate-500 dark:text-slate-400">
              Верных ответов: {correctCount} из {questions.length}. Карта курса обновлена под ваш уровень!
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 w-full rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-sm font-black text-white"
            >
              Перейти к урокам
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <div className="mb-3 text-xs font-black text-slate-400">
              Вопрос {index + 1} из {questions.length}
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">{q.prompt}</h3>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelected(idx)}
                  className={`w-full rounded-2xl border-2 border-b-4 px-3.5 py-3 text-left text-sm font-extrabold transition ${
                    selected === idx
                      ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={selected === null}
              onClick={handleNext}
              className={`mt-4 w-full rounded-2xl border-b-4 py-3 text-sm font-black uppercase ${
                selected !== null
                  ? 'border-emerald-700 bg-emerald-500 text-white'
                  : 'border-slate-300 bg-slate-200 text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
              }`}
            >
              {index + 1 < questions.length ? 'Следующий' : 'Узнать уровень'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
