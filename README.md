# Attendance & Timetable Tracker (PWA)

An offline-first Progressive Web App (Android & iOS) built to solve a real campus pain point: tracking the 75% attendance rule across a 39-class semester without reliable hostel Wi-Fi—and getting native calendar alarms so you don't miss morning classes or risk a Z grade.

**Live App:** [attendance-tracker-kohl-chi.vercel.app](https://attendance-tracker-kohl-chi.vercel.app)

## Why I Built This
Existing attendance apps either had clunky UI/UX or unreliable reminders. I wanted something fast, zero-bloat, and offline-first that opens instantly from my home screen with no login required.

## Features
- **5 Single-Tap Class States:** `Present`, `Absent`, `Prof Absent`, `Cancelled`, and `Holiday` — cancelled classes dynamically shrink the effective semester total.
- **CSV Timetable Import:** Upload your entire weekly timetable in one go via CSV (with built-in template export).
- **Native Calendar Alarms (`.ics`):** Export class reminders directly to Google Calendar or Apple Calendar.
- **Offline-First & Private:** Zero backend and zero cloud auth. All data stays locally in the browser's `LocalStorage` with JSON backup/restore in Settings[cite: 17].
- **Installable PWA:** Works standalone on Android (Chrome → *Install app*) and iOS (Safari → *Add to Home Screen*).

## Tech Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS[cite: 17]
- **Offline / PWA:** `vite-plugin-pwa` (Service Worker caching)
- **Deployment:** Vercel

## Run Locally
```bash
npm install
npm run dev                        # run locally
npm run build                      # type-check and build to dist/
npx tsx scripts/check-attendance.ts # check the attendance math[cite: 17]
