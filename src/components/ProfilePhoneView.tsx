import { useRef, useState } from 'react';
import {
  Download,
  Flame,
  Infinity as InfinityIcon,
  Monitor,
  Moon,
  QrCode,
  RotateCcw,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  getTotalCompletedLessons,
  getTotalMasteredVocab,
  getTotalXp,
} from '../data/achievements';
import { COURSES } from '../data/courses';
import type { LanguageCode } from '../types/course';
import type { ThemeMode, UserSettings, UserState } from '../types/progress';
import { FlagIcon } from './FlagIcon';

interface ProfilePhoneViewProps {
  state: UserState;
  onSelectCourse: (id: LanguageCode) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onOpenPhoneModal: () => void;
  onImportJson: (json: string) => boolean;
  onResetAll: () => void;
  canInstallPwa: boolean;
  onTriggerInstall: () => void;
}

const THEME_OPTIONS: Array<{ id: ThemeMode; label: string; icon: typeof Sun }> = [
  { id: 'light', label: 'Светлая', icon: Sun },
  { id: 'dark', label: 'Тёмная', icon: Moon },
  { id: 'system', label: 'Авто', icon: Monitor },
];

export function ProfilePhoneView({
  state,
  onSelectCourse,
  onUpdateSettings,
  onOpenPhoneModal,
  onImportJson,
  onResetAll,
  canInstallPwa,
  onTriggerInstall,
}: ProfilePhoneViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const isNativeApp = typeof window !== 'undefined' && 'Capacitor' in window;

  const totalXp = getTotalXp(state);
  const totalLessons = getTotalCompletedLessons(state);
  const totalVocab = getTotalMasteredVocab(state);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `linguo-quest-backup-${state.todayDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Резервная копия сохранена!');
    window.setTimeout(() => setNotice(null), 2200);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportJson(text);
    setNotice(ok ? 'Прогресс успешно загружен!' : 'Неверный формат файла.');
    window.setTimeout(() => setNotice(null), 2600);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-md space-y-5 px-4 pb-28 pt-4">
      {!isNativeApp && (
        <div className="rounded-3xl border-b-4 border-emerald-700 bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-black uppercase">
                <Smartphone className="h-3.5 w-3.5" />
                Мобильный режим (PWA и APK)
              </div>
              <h1 className="mt-1.5 text-lg font-black">Открыть на телефоне</h1>
              <p className="mt-0.5 text-xs font-semibold opacity-95">
                Покажем QR-код для быстрого запуска по Wi-Fi, установки на экран или скачивания Android APK.
              </p>
            </div>
            <QrCode className="h-10 w-10 shrink-0 opacity-90" />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenPhoneModal}
              className="flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-black text-emerald-700 shadow-sm active:scale-95"
            >
              <QrCode className="h-4 w-4" />
              QR-код и APK
            </button>
            {canInstallPwa && (
              <button
                type="button"
                onClick={onTriggerInstall}
                className="flex items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-2 text-xs font-black text-amber-950 shadow-sm active:scale-95"
              >
                <Download className="h-4 w-4" />
                Установить сейчас
              </button>
            )}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-1.5 text-xs font-black text-amber-600 dark:text-amber-400">
            <Flame className="h-4 w-4 fill-amber-500" />
            Ударная серия
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{state.streak} дн.</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-1.5 text-xs font-black text-emerald-600 dark:text-emerald-400">
            <Zap className="h-4 w-4 fill-emerald-500" />
            Всего опыта
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalXp} XP</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="text-xs font-black text-sky-600 dark:text-sky-400">Пройдено уроков</div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalLessons}</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white/95 p-3.5 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="text-xs font-black text-violet-600 dark:text-violet-400">Изучено слов</div>
          <div className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{totalVocab}</div>
        </div>
      </div>

      {/* Course Selector */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
          Выбор языка
        </h2>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {COURSES.map((c) => {
            const active = c.id === state.activeCourse;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCourse(c.id)}
                className={`flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200'
                }`}
              >
                <FlagIcon code={c.id} size={28} />
                <span className="mt-1.5 text-xs font-black">{c.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Settings */}
      <section className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
          Оформление и обучение
        </h2>

        {/* Theme Switcher */}
        <div>
          <div className="mb-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300">Тема оформления</div>
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = (state.settings.theme ?? 'system') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: opt.id })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border-2 py-2 text-xs font-black transition ${
                    selected
                      ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Goal */}
        <div>
          <div className="mb-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-300">Ежедневная цель (XP)</div>
          <div className="grid grid-cols-3 gap-2">
            {([30, 50, 100] as const).map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => onUpdateSettings({ dailyGoalXp: goal })}
                className={`rounded-xl border-2 py-2 text-xs font-black ${
                  state.settings.dailyGoalXp === goal
                    ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {goal} XP
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/70">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Озвучка слов (TTS)</span>
          </div>
          <input
            type="checkbox"
            checked={state.settings.ttsEnabled}
            onChange={(e) => onUpdateSettings({ ttsEnabled: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/70">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-violet-500" />
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Автоозвучка верного ответа</span>
          </div>
          <input
            type="checkbox"
            checked={state.settings.autoSpeakFeedback ?? true}
            onChange={(e) => onUpdateSettings({ autoSpeakFeedback: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/70">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Звуковые эффекты</span>
          </div>
          <input
            type="checkbox"
            checked={state.settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-slate-800/70">
          <div className="flex items-center gap-2.5">
            <InfinityIcon className="h-4 w-4 text-rose-500" />
            <div>
              <div className="text-sm font-extrabold text-slate-800 dark:text-slate-100">Бесконечные сердца</div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Спокойное обучение без потери жизней
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={state.settings.unlimitedHearts}
            onChange={(e) => onUpdateSettings({ unlimitedHearts: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>
      </section>

      {/* Backup & Reset */}
      <section className="space-y-2.5 rounded-3xl border-2 border-slate-200 bg-white/95 p-4 dark:border-slate-800 dark:bg-slate-900/90">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
          Перенос прогресса
        </h2>
        {notice && (
          <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {notice}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            Скачать JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-4 w-4" />
            Загрузить JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Сбросить весь прогресс
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-2 dark:bg-rose-950/60">
            <span className="flex-1 text-xs font-bold text-rose-700 dark:text-rose-300">Точно сбросить?</span>
            <button
              type="button"
              onClick={() => {
                onResetAll();
                setConfirmReset(false);
                setNotice('Прогресс сброшен.');
              }}
              className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-black text-white"
            >
              Да
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg bg-white px-3 py-1 text-xs font-black text-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              Нет
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
