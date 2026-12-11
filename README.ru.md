<div align="center">

<img src="https://raw.githubusercontent.com/atstack-dev/linguo-quest/main/assets/banner-ru.svg" alt="Баннер LinguoQuest" width="100%" />

<br/><br/>

<a href="https://github.com/atstack-dev/linguo-quest">
  <img src="https://raw.githubusercontent.com/atstack-dev/atstack-dev/main/assets/lang-en-idle.svg" alt="Switch to English" height="38" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/atstack-dev/linguo-quest/blob/main/README.ru.md">
  <img src="https://raw.githubusercontent.com/atstack-dev/atstack-dev/main/assets/lang-ru-active.svg" alt="Русский активен" height="38" />
</a>

<br/><br/>

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-ОТКРЫТЬ_САЙТ-10B981?style=for-the-badge&labelColor=0F172A)](https://atstack-dev.github.io/linguo-quest/)
&nbsp;
[![Android APK](https://img.shields.io/badge/ANDROID_APK-СКАЧАТЬ_РЕЛИЗ-38BDF8?style=for-the-badge&labelColor=0F172A&logo=android&logoColor=38BDF8)](https://github.com/atstack-dev/linguo-quest/releases/latest/download/LinguoQuest.apk)
&nbsp;
![Stack](https://img.shields.io/badge/REACT_19_%2B_CAPACITOR-TYPESCRIPT-A78BFA?style=for-the-badge&labelColor=0F172A)

</div>

---

## О проекте

**LinguoQuest** — это геймифицированное приложение для изучения языков в стиле Duolingo, созданное на **React 19, TypeScript, Tailwind CSS v4 и Capacitor Android**. Приложение разработано для русскоязычных пользователей, изучающих **английский**, **испанский** и **немецкий** языки, и работает как нативный офлайн **Android APK**, а также как **PWA** со светлой и тёмной темами.

---

## Основные возможности

| Раздел | Функции |
| :--- | :--- |
| **3 языковых курса** | **Английский**, **Испанский** и **Немецкий** — по 4 раздела и 12 уроков (`36` уроков, `216` упражнений, `144` слова с русской транскрипцией и примерами) + памятки к каждому разделу. |
| **6 типов заданий** | Выбор перевода, сборка предложения из карточек, поиск пар, аудирование (обычная и медленная скорость `0.65x` через Web Speech API + фонетическая подсказка), письменный ввод с кнопками диакритики (`ä ö ü ß á ñ`) и мини-диалоги. |
| **Озвученные мини-истории** | 6 интерактивных диалогов (`по 2` на каждый язык) с пошаговой озвучкой реплик, переключателем перевода и проверкой понимания. |
| **Геймификация и лиги** | Дневная цель XP (`30/50/100`), ударная серия с заморозкой, регенерация и тренировка сердец, режим бесконечных сердец, сундук дня (`+15 💎`), магазин бустеров, еженедельная лига (от Бронзовой до Алмазной) и достижения. |
| **Повторение и 3D-карточки** | Автоматический тренажёр ошибок, блиц-микс, словарь с поиском и 3D-флэш-карточками, а также экспресс-тест уровня для досрочного открытия разделов. |
| **Темы и мобильный запуск** | Светлая, тёмная и системная темы с многослойными фонами, векторные флаги стран, офлайн-кэширование Service Worker и встроенный QR-лаунчер для Wi-Fi. |

---

## Установка на телефон

### Способ 1 — Готовый Android APK (работает офлайн)
1. Скачайте **[LinguoQuest.apk](https://github.com/atstack-dev/linguo-quest/releases/latest/download/LinguoQuest.apk)** сразу на телефон Android (или скопируйте локальный `release/LinguoQuest.apk`).
2. Откройте скачанный файл и разрешите установку из браузера или проводника.
3. Запускайте **LinguoQuest** с рабочего стола телефона — вся база уроков, озвучка и сохранение прогресса работают без интернета.

### Способ 2 — Веб-версия / PWA (Android и iPhone)
- **Онлайн (GitHub Pages)**: откройте **[atstack-dev.github.io/linguo-quest](https://atstack-dev.github.io/linguo-quest/)** на телефоне и добавьте на главный экран (Android Chrome: `⋮ → Установить приложение`, iPhone Safari: `Поделиться → На экран «Домой»`).
- **По локальному Wi-Fi с ПК**: запустите `start-phone.bat` (или `npm run build && npm run serve`) в одной Wi-Fi сети с телефоном и отсканируйте QR-код в терминале.

Если Брандмауэр Windows блокирует порт `4173` в локальной сети:
```powershell
New-NetFirewallRule -DisplayName "LinguoQuest 4173" -Direction Inbound -Protocol TCP -LocalPort 4173 -Action Allow
```

---

## Архитектура

```text
linguo-quest/
├── src/
│   ├── data/
│   │   ├── courses/            # Курсы английского, испанского и немецкого (разделы, уроки, словарь)
│   │   ├── stories.ts          # Интерактивные мини-истории с озвучкой
│   │   ├── placement.ts        # Вопросы экспресс-теста уровня
│   │   ├── league.ts           # Еженедельные лиги и таблица рейтинга
│   │   └── achievements.ts     # Достижения и задания дня
│   ├── state/                  # Движок прогресса и React-хук сохранения
│   ├── utils/                  # Проверка ответов, Web Audio / TTS, localStorage и JSON-бэкап
│   ├── components/             # Карта уроков, плеер, истории, 3D-карточки, магазин, QR-окно
│   └── tests/appLogic.test.ts  # Автотесты целостности курсов и логики прогресса (Vitest)
├── android/                    # Нативный Gradle-проект Capacitor Android (dev.atstack.linguoquest)
├── public/                     # PWA-манифест, Service Worker и адаптивные иконки
├── server.mjs                  # HTTP-сервер для раздачи по Wi-Fi с автоопределением IP и QR-кодом
└── .github/workflows/          # Автосборка Android APK в Releases и деплой PWA на GitHub Pages
```

---

## Локальный запуск и тесты

```bash
npm install
npm test
npm run build
npm run serve
```

Синхронизация веб-сборки с Android-проектом Capacitor:
```bash
npm run cap:sync
```
