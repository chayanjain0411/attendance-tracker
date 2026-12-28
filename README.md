# Attendance Tracker

A mobile-first attendance and timetable tracker. It works offline and has no backend: all data stays in the
browser's LocalStorage, with JSON backup in Settings.

```bash
npm install
npm run dev      # run locally
npm run build    # type-check and build to dist/
npx tsx scripts/check-attendance.ts   # check the attendance math
```

Built with React, Vite, TypeScript and Tailwind CSS. Vercel detects the settings by itself.
