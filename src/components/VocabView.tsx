import { useMemo, useState } from 'react';
import { Check, CheckCircle2, Layers, RotateCcw, Search, Volume2, X } from 'lucide-react';
import { getCourse } from '../data/courses';
import type { VocabItem } from '../types/course';
import type { UserState } from '../types/progress';
import { speakText } from '../utils/audio';
import { FlagIcon } from './FlagIcon';

interface VocabViewProps {
  state: UserState;
}

export function VocabView({ state }: VocabViewProps) {
  const course = getCourse(state.activeCourse);
  const masteredSet = useMemo(
    () => new Set(state.courses[course.id].masteredVocabIds),
    [state.courses, course.id]
  );

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'mastered'>('all');
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [knownInDeck, setKnownInDeck] = useState<string[]>([]);

  const filteredVocab = useMemo(() => {
    const q = query.trim().toLowerCase();
    return course.vocab.filter((item) => {
      if (filterMode === 'mastered' && !masteredSet.has(item.id)) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        (item.transcription?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [course.vocab, filterMode, masteredSet, query]);

  const deck: VocabItem[] = useMemo(() => {
    const base = filteredVocab.length > 0 ? filteredVocab : course.vocab;
    return base.slice(0, 14);
  }, [filteredVocab, course.vocab]);

  const currentCard = deck[cardIndex % Math.max(1, deck.length)];

  return (
    <div className="mx-auto max-w-md px-4 pb-28 pt-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white">
            <FlagIcon code={course.id} size={24} />
            Словарь · {course.name}
          </h1>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            Изучено слов: {masteredSet.size} из {course.vocab.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCardIndex(0);
            setCardFlipped(false);
            setKnownInDeck([]);
            setFlashcardsOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-3.5 py-2 text-xs font-black text-white transition active:translate-y-0.5 active:border-b-2"
        >
          <Layers className="h-4 w-4" />
          Карточки
        </button>
      </div>

      {/* Search & Filters */}
      <div className="mb-4 space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск слова или перевода..."
            className="w-full rounded-2xl border-2 border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm font-bold text-slate-900 outline-none focus:border-sky-400 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
              filterMode === 'all'
                ? 'bg-emerald-500 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Все слова ({course.vocab.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('mastered')}
            className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
              filterMode === 'mastered'
                ? 'bg-emerald-500 text-white'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Изученные ({masteredSet.size})
          </button>
        </div>
      </div>

      {/* Word List */}
      {filteredVocab.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
            {filterMode === 'mastered' && masteredSet.size === 0
              ? 'Пройдите первый урок, чтобы открывать слова в личный словарь!'
              : 'По вашему запросу слова не найдены.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredVocab.map((item) => {
            const mastered = masteredSet.has(item.id);
            return (
              <div
                key={item.id}
                className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-slate-900 dark:text-white">{item.term}</span>
                      {mastered && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-label="Изучено" />
                      )}
                    </div>
                    <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{item.translation}</div>
                    {item.transcription && (
                      <div className="mt-0.5 text-xs font-semibold text-slate-400">
                        [{item.transcription}]
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => speakText(item.term, course.speechLang, { enabled: true })}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 transition hover:bg-sky-100 active:scale-95 dark:bg-sky-950 dark:text-sky-400"
                    aria-label={`Произнести ${item.term}`}
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>

                {item.example && (
                  <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
                    <div className="font-extrabold text-slate-700 dark:text-slate-200">{item.example}</div>
                    {item.exampleRu && (
                      <div className="font-semibold text-slate-500 dark:text-slate-400">{item.exampleRu}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3D Interactive Flashcards Modal */}
      {flashcardsOpen && currentCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 animate-pop">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                Карточка {(cardIndex % deck.length) + 1} / {deck.length} · Знаю: {knownInDeck.length}
              </span>
              <button
                type="button"
                onClick={() => setFlashcardsOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Закрыть карточки"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="perspective-1000 mt-4">
              <button
                type="button"
                onClick={() => setCardFlipped((v) => !v)}
                className={`preserve-3d relative flex min-h-[210px] w-full items-center justify-center transition-transform duration-500 ${
                  cardFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front */}
                <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-2 border-b-4 border-sky-200 bg-sky-50/80 p-6 text-center dark:border-sky-800 dark:bg-sky-950/50">
                  <span className="text-2xl font-black text-slate-900 dark:text-white">{currentCard.term}</span>
                  {currentCard.transcription && (
                    <span className="mt-1 text-sm font-bold text-slate-400">
                      [{currentCard.transcription}]
                    </span>
                  )}
                  <span className="mt-5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
                    Нажмите, чтобы перевернуть
                  </span>
                </div>

                {/* Back */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-3xl border-2 border-b-4 border-emerald-200 bg-emerald-50/80 p-6 text-center dark:border-emerald-800 dark:bg-emerald-950/50">
                  <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                    {currentCard.translation}
                  </span>
                  {currentCard.example && (
                    <span className="mt-3 text-xs font-bold text-slate-700 dark:text-slate-200">
                      {currentCard.example}
                    </span>
                  )}
                  {currentCard.exampleRu && (
                    <span className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {currentCard.exampleRu}
                    </span>
                  )}
                </div>
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => speakText(currentCard.term, course.speechLang, { enabled: true })}
                className="flex items-center justify-center rounded-2xl border-2 border-slate-200 bg-white px-3.5 py-3 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-400"
                aria-label="Произнести"
              >
                <Volume2 className="h-5 w-5 text-sky-500" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((i) => (i + 1) % deck.length);
                }}
                className="flex flex-1 items-center justify-center gap-1 rounded-2xl border-2 border-amber-300 bg-amber-50 py-3 text-xs font-black text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
                Повторить
              </button>
              <button
                type="button"
                onClick={() => {
                  setKnownInDeck((prev) =>
                    prev.includes(currentCard.id) ? prev : [...prev, currentCard.id]
                  );
                  setCardFlipped(false);
                  setCardIndex((i) => (i + 1) % deck.length);
                }}
                className="flex flex-1 items-center justify-center gap-1 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 py-3 text-xs font-black text-white active:translate-y-0.5 active:border-b-2"
              >
                <Check className="h-4 w-4" />
                Знаю
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
