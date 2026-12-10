import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Smartphone, Wifi, X } from 'lucide-react';

interface LanEndpoint {
  label: string;
  url: string;
  recommended: boolean;
}

interface PhoneConnectModalProps {
  open: boolean;
  onClose: () => void;
  canInstallPwa: boolean;
  onTriggerInstall: () => void;
}

export function PhoneConnectModal({
  open,
  onClose,
  canInstallPwa,
  onTriggerInstall,
}: PhoneConnectModalProps) {
  const [endpoints, setEndpoints] = useState<LanEndpoint[]>([]);
  const [selectedUrl, setSelectedUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : ''
  );
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function loadLan() {
      try {
        const res = await fetch('/api/lan-info');
        if (!res.ok) throw new Error('No lan-info');
        const data = (await res.json()) as { endpoints?: LanEndpoint[] };
        if (!cancelled && Array.isArray(data.endpoints) && data.endpoints.length > 0) {
          setEndpoints(data.endpoints);
          const rec = data.endpoints.find((e) => e.recommended) ?? data.endpoints[0];
          setSelectedUrl(rec.url);
          return;
        }
      } catch {
        // Fallback under Vite dev or hosted origin
      }
      if (!cancelled) {
        const origin = window.location.origin;
        setEndpoints([{ label: 'Текущий адрес', url: origin, recommended: true }]);
        setSelectedUrl(origin);
      }
    }

    loadLan();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !selectedUrl) return;
    let cancelled = false;
    QRCode.toString(selectedUrl, {
      type: 'svg',
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((svg) => {
        if (!cancelled) setQrSvg(svg);
      })
      .catch(() => {
        if (!cancelled) setQrSvg('');
      });
    return () => {
      cancelled = true;
    };
  }, [open, selectedUrl]);

  if (!open) return null;

  const isLocalhostOnly =
    selectedUrl.includes('localhost') || selectedUrl.includes('127.0.0.1');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/65 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Запуск на телефоне"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 sm:rounded-3xl animate-pop"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Запуск на телефоне</h2>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">QR-код, PWA и готовый Android APK</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {canInstallPwa && (
          <button
            type="button"
            onClick={onTriggerInstall}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-700 bg-emerald-500 px-4 py-3 text-sm font-black text-white transition active:translate-y-0.5 active:border-b-2"
          >
            <Download className="h-5 w-5" />
            Установить приложение на устройство
          </button>
        )}

        {/* QR Code */}
        <div className="mt-4 flex flex-col items-center rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
          {qrSvg ? (
            <div
              className="h-44 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-sm [&>svg]:h-full [&>svg]:w-full"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center rounded-xl bg-white text-xs text-slate-400">
              Генерация QR...
            </div>
          )}

          {endpoints.length > 1 && (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {endpoints.map((ep) => (
                <button
                  key={ep.url}
                  type="button"
                  onClick={() => setSelectedUrl(ep.url)}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold transition ${
                    selectedUrl === ep.url
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                  }`}
                >
                  {ep.label}
                </button>
              ))}
            </div>
          )}

          <div className="mt-3 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
            <Wifi className="h-4 w-4 shrink-0 text-emerald-500" />
            <code className="flex-1 truncate text-xs font-bold text-slate-800 dark:text-slate-200">{selectedUrl}</code>
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Скопировано' : 'Копия'}
            </button>
          </div>

          {isLocalhostOnly && (
            <p className="mt-2.5 rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
              Вы открыли адрес <b>localhost</b>. Чтобы открыть на телефоне по Wi-Fi, запустите{' '}
              <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">start-phone.bat</code> в папке проекта.
            </p>
          )}
        </div>

        <div className="mt-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
          <a
            href="https://github.com/atstack-dev/linguo-quest/releases/latest/download/LinguoQuest.apk"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-sky-700 bg-sky-500 px-4 py-3 text-sm font-black text-white transition hover:bg-sky-600 active:translate-y-0.5 active:border-b-2"
          >
            <Download className="h-4 w-4" />
            Скачать готовый Android APK
          </a>
          <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="font-black text-slate-900 dark:text-white">🤖 Android (Chrome PWA)</div>
            <p className="mt-1 font-medium text-slate-600 dark:text-slate-400">
              Откройте ссылку по Wi-Fi в Chrome → меню <b>⋮</b> →{' '}
              <b>«Добавить на главный экран»</b> или <b>«Установить приложение»</b>.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-3 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="font-black text-slate-900 dark:text-white">🍎 iPhone (Safari)</div>
            <p className="mt-1 font-medium text-slate-600 dark:text-slate-400">
              Откройте ссылку в <b>Safari</b> → <b>«Поделиться»</b> →{' '}
              <b>«На экран „Домой“»</b> → «Добавить».
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
