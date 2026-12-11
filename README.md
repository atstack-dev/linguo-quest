<div align="center">

<img src="https://raw.githubusercontent.com/atstack-dev/linguo-quest/main/assets/banner-en.svg" alt="LinguoQuest banner" width="100%" />

<br/><br/>

<a href="https://github.com/atstack-dev/linguo-quest">
  <img src="https://raw.githubusercontent.com/atstack-dev/atstack-dev/main/assets/lang-en-active.svg" alt="English active" height="38" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/atstack-dev/linguo-quest/blob/main/README.ru.md">
  <img src="https://raw.githubusercontent.com/atstack-dev/atstack-dev/main/assets/lang-ru-idle.svg" alt="Switch to Russian" height="38" />
</a>

<br/><br/>

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-OPEN_IN_BROWSER-10B981?style=for-the-badge&labelColor=0F172A)](https://atstack-dev.github.io/linguo-quest/)
&nbsp;
[![Android APK](https://img.shields.io/badge/ANDROID_APK-DOWNLOAD_LATEST-38BDF8?style=for-the-badge&labelColor=0F172A&logo=android&logoColor=38BDF8)](https://github.com/atstack-dev/linguo-quest/releases/latest/download/LinguoQuest.apk)
&nbsp;
![Stack](https://img.shields.io/badge/REACT_19_%2B_CAPACITOR-TYPESCRIPT-A78BFA?style=for-the-badge&labelColor=0F172A)

</div>

---

## Overview

**LinguoQuest** is a Duolingo-inspired gamified language learning application built with **React 19, TypeScript, Tailwind CSS v4, and Capacitor Android**. Designed for Russian-speaking learners studying **English**, **Spanish**, and **German**, it runs both as an installable offline **Android APK** and as a mobile-first **PWA** with full light and dark themes.

---

## Key Features

| Module | Capabilities |
| :--- | :--- |
| **3 Full Language Courses** | **English**, **Español**, and **Deutsch** — 4 units and 12 lessons per course (`36` lessons, `216` exercises, `144` vocabulary items with pronunciation hints and example sentences) plus unit guidebooks. |
| **6 Interactive Exercise Types** | Multiple choice, word-bank sentence construction, matching pairs, listening comprehension (normal & `0.65x` slow speed via Web Speech API + phonetic fallback), typing with quick diacritic buttons (`ä ö ü ß á ñ`), and contextual dialogues. |
| **Voiced Mini-Stories** | 6 interactive character dialogues (`2` per language) with audio playback, toggleable translations, and mid-story comprehension checks. |
| **Gamification & Leagues** | Daily XP goals (`30/50/100`), streaks with Streak Freeze protection, heart regeneration & practice recovery, Unlimited Hearts toggle, daily gem chest (`+15`), power-up shop, weekly Bronze-to-Diamond league, and unlockable achievements. |
| **Smart Review & 3D Flashcards** | Automatic mistake queue for targeted review, blitz mix warm-ups, searchable dictionary, 3D flip flashcards, and a 4-question Express Placement Quiz to unlock advanced units early. |
| **Themes & Mobile Launch** | Light, Dark, and System themes with layered atmospheric backgrounds, custom SVG country flags, offline Service Worker caching, and an integrated Wi-Fi QR launcher. |

---

## Install on a Phone

### Option 1 — Native Android APK (Fully Offline)
1. Download **[LinguoQuest.apk](https://github.com/atstack-dev/linguo-quest/releases/latest/download/LinguoQuest.apk)** directly on your Android device (or use `release/LinguoQuest.apk` locally).
2. Open the downloaded file and allow installation from your browser or file manager.
3. Launch **LinguoQuest** from your home screen — all lessons, audio synthesis, and local progress storage work offline.

### Option 2 — Web / PWA (Android & iPhone)
- **Hosted HTTPS PWA**: Open **[atstack-dev.github.io/linguo-quest](https://atstack-dev.github.io/linguo-quest/)** on your phone and tap **Add to Home Screen** (Android Chrome `⋮ → Install app`, iPhone Safari `Share → Add to Home Screen`).
- **Local Wi-Fi Server + QR Code**: Run `start-phone.bat` (or `npm run build && npm run serve`) on Windows while your phone is on the same Wi-Fi network, then scan the terminal QR code.

If Windows Firewall blocks port `4173` on local Wi-Fi:
```powershell
New-NetFirewallRule -DisplayName "LinguoQuest 4173" -Direction Inbound -Protocol TCP -LocalPort 4173 -Action Allow
```

---

## Architecture

```text
linguo-quest/
├── src/
│   ├── data/
│   │   ├── courses/            # English, Spanish & German units, lessons, and vocabulary
│   │   ├── stories.ts          # Interactive voiced mini-stories
│   │   ├── placement.ts        # Express placement quiz questions
│   │   ├── league.ts           # Weekly league tiers and leaderboard generator
│   │   └── achievements.ts     # Achievements and daily quests definitions
│   ├── state/                  # Pure progression engine and React persistence hook
│   ├── utils/                  # Answer normalization, Web Audio / TTS, localStorage & JSON backup
│   ├── components/             # Path map, lesson player, story modal, 3D flashcards, shop, QR modal
│   └── tests/appLogic.test.ts  # Curriculum integrity and progression engine Vitest suite
├── android/                    # Capacitor Android native Gradle project (dev.atstack.linguoquest)
├── public/                     # PWA manifest, Service Worker, and adaptive app icons
├── server.mjs                  # Zero-dependency LAN HTTP server with Wi-Fi detection and terminal QR
└── .github/workflows/          # Automated Android APK release and GitHub Pages workflows
```

---

## Run & Test Locally

```bash
npm install
npm test
npm run build
npm run serve
```

To sync web assets into the Capacitor Android project after building:
```bash
npm run cap:sync
```
