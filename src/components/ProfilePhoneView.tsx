import { useRef, useState } from 'react';
import {
  Download,
  Flame,
  Infinity as InfinityIcon,
  QrCode,
  RotateCcw,
  Smartphone,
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
import type { UserSettings, UserState } from '../types/progress';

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
      {/* Phone Launch Highlight Card (hidden inside native Android APK) */}
      {!isNativeApp && (
      <div className="rounded-3xl border-b-4 border-emerald-700 bg-gradient-to-br from-emerald-500 to-green-600 p-4 text-white shadow-sm">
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
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-amber-600">
            <Flame className="h-4 w-4 fill-amber-500" />
            Ударная серия
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900">{state.streak} дн.</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-black text-emerald-600">
            <Zap className="h-4 w-4 fill-emerald-500" />
            Всего опыта
          </div>
          <div className="mt-1 text-2xl font-black text-slate-900">{totalXp} XP</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5">
          <div className="text-xs font-black text-sky-600">Пройдено уроков</div>
          <div className="mt-1 text-2xl font-black text-slate-900">{totalLessons}</div>
        </div>
        <div className="rounded-2xl border-2 border-slate-200 bg-white p-3.5">
          <div className="text-xs font-black text-violet-600">Изучено слов</div>
          <div className="mt-1 text-2xl font-black text-slate-900">{totalVocab}</div>
        </div>
      </div>

      {/* Course Selector */}
      <section className="rounded-3xl border-2 border-slate-200 bg-white p-4">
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
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <span className="text-2xl">{c.flag}</span>
                <span className="mt-1 text-xs font-black">{c.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Settings */}
      <section className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white p-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
          Настройки обучения
        </h2>

        {/* Daily Goal */}
        <div>
          <div className="mb-1.5 text-xs font-extrabold text-slate-700">Ежедневная цель (XP)</div>
          <div className="grid grid-cols-3 gap-2">
            {([30, 50, 100] as const).map((goal) => (
              <button
                key={goal}
                type="button"
                onClick={() => onUpdateSettings({ dailyGoalXp: goal })}
                className={`rounded-xl border-2 py-2 text-xs font-black ${
                  state.settings.dailyGoalXp === goal
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {goal} XP
              </button>
            ))}
          </div>
        </div>

        {/* Toggle rows */}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-sky-600" />
            <span className="text-sm font-extrabold text-slate-800">Озвучка слов (TTS)</span>
          </div>
          <input
            type="checkbox"
            checked={state.settings.ttsEnabled}
            onChange={(e) => onUpdateSettings({ ttsEnabled: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-extrabold text-slate-800">Звуковые эффекты</span>
          </div>
          <input
            type="checkbox"
            checked={state.settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
            className="h-5 w-5 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <InfinityIcon className="h-4 w-4 text-rose-500" />
            <div>
              <div className="text-sm font-extrabold text-slate-800">Бесконечные сердца</div>
              <div className="text-[11px] font-semibold text-slate-500">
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
      <section className="space-y-2.5 rounded-3xl border-2 border-slate-200 bg-white p-4">
        <h2 className="text-sm font-black uppercase tracking-wider text-slate-400">
          Перенос прогресса
        </h2>
        {notice && (
          <div className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
            {notice}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            Скачать JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-slate-200 bg-slate-50 py-2.5 text-xs font-black text-slate-700 hover:bg-slate-100"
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
            className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold text-rose-500 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Сбросить весь прогресс
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-2">
            <span className="flex-1 text-xs font-bold text-rose-700">Точно сбросить?</span>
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
              className="rounded-lg bg-white px-3 py-1 text-xs font-black text-slate-600"
            >
              Нет
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
