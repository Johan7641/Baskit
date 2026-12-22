# Baskit

Minimalist weekly Indian meal prep, nutrition overview, and smart grocery price-comparison app — built for both **laptop/desktop web** and **Android (Google Play Store)**.

## Features
- **3-Tab Minimalist Architecture:** Home, Plan, and Groceries with a calm cool-blue `#2563EB` design system (`Plus Jakarta Sans`, tabular numbers, Light & Dark themes).
- **Desktop & Laptop Experience:** Expanded `max-w-7xl` layout with a 4-column Home summary strip and a sticky 2-column Grocery Order Summary & Store Split panel.
- **Mobile Phone Detection Prompt:** Phone visitors see a dismissible prompt to get the Baskit Android app on Google Play (never shown on desktop).
- **Accounts & Cloud Sync:** Top-right profile menu powered by Firebase Google Sign-In and Firestore per-user workspace sync, with seamless offline-first `localStorage` fallback for guests.
- **Android Project Scaffold:** Play Store–ready Kotlin/Gradle edge-to-edge wrapper in `/android/` (see [`android/PLAY_STORE_GUIDE.md`](android/PLAY_STORE_GUIDE.md)).

## Local Development
```bash
npm install
npm run dev
```

## Run Unit Tests
```bash
npx tsx --test src/domain/engine.test.ts
```

## GitHub Export Note
Large unused video captures (`public/assets/aistudio/*.mp4`), Playwright artifacts (`.playwright-cli/`), Android build outputs, and signing keystores are excluded in `.gitignore` so pushing or exporting to GitHub stays fast and clean while keeping the Baskit logo PNG intact.
