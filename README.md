# Daily Planner

A minimal, fast daily planner built with React + Vite.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Then open http://localhost:5173 in your browser.

## Build for Production

```bash
npm run build
npm run preview
```

## Features

- **Instant task entry** — type and press Enter, no clicks needed
- **Quick syntax** — `!high` `!med` `!low` for priority, `#today` `#tomorrow` for due date
- **Smooth animations** — tasks slide in/out with 250ms transitions
- **Completed section** — auto-collapses, restore or delete tasks
- **Daily habits** — checkbox-style, resets at midnight, tracks streaks
- **Calendar** — monthly grid, click a date to add events inline
- **Dropdown time/date pickers** — clean AM/PM slots, natural date labels
- **Progress bar** — live percentage across tasks + habits
- **localStorage persistence** — data survives refresh
- **Mobile responsive** — sidebar on desktop, icon bar on mobile

## Project Structure

```
planner/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx      # React entry point
    └── App.jsx       # Entire application (single-file architecture)
```

## Tech Stack

- React 18
- Vite 5
- No external UI libraries — pure inline styles + CSS variables
- Google Fonts: Lora (headings) + DM Sans (body)
