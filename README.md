# CHIKU — Interactive Portfolio

**Abhishek Dubey's portfolio with CHIKU, an AI sidekick robot that
introduces projects, plays music and books meetings.**

🌐 **Live demo:** https://chiku-portfolio-silk.vercel.app/

## 📸 Screenshots

| Entrance | Home |
|---|---|
| ![CHIKU entrance](public/projects/chiku/entrance.webp) | ![CHIKU home](public/projects/chiku/home.webp) |

## ✨ Features

- 🤖 **CHIKU companion** — Three.js robot with intro wave, speech
  bubbles, pointing at the selected project and spoken project lines
- 🪐 **Orbital Project Vault** — 13 projects in an orbiting showcase;
  front/side cards play real preview videos from the first frame,
  detail panel with live + GitHub links
- 📅 **Meeting booking** — real availability from Google Calendar
  (Mon–Fri, 10:00–18:00 IST, 30-minute slots), bookings create a
  calendar event and log to Google Sheets
- 🎵 **Music player** — starts on first interaction (no audio bytes on
  page load), compressed tracks, continue/stop prompt
- ⚡ **Performance** — robot/music/videos deferred off first paint,
  lazy sections, ~115KB gzip initial JS/CSS

## 🏗️ Architecture

```mermaid
flowchart LR
    Visitor --> Vercel[Vercel static hosting<br/>React + Vite build]
    Vercel --> SPA[React SPA<br/>Three.js CHIKU · Orbital Vault]
    SPA -->|/api/booking| Fn[Vercel serverless function<br/>api/booking.js]
    Fn --> GCal[Google Calendar API<br/>availability + events]
    Fn --> GSheets[Google Sheets API<br/>booking log]
    Fn --> Gmail[Gmail API<br/>confirmation mail]
```

- Frontend: React 18 + Vite + Tailwind CSS + Framer Motion + Three.js
- Booking backend: Express app mounted as a Vercel serverless function
  (`api/booking.js`, logic in `server/booking/`)
- Project data is centralised in `src/data/projects.js`

## 🚀 Installation

Prerequisites: Node.js 18+ and npm.

```bash
git clone https://github.com/Abhishek102501/CHIKU-Portfolio.git
cd CHIKU-Portfolio
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm test           # booking unit tests
```

Meeting booking additionally needs Google credentials in `.env`
(never commit them): `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GOOGLE_REFRESH_TOKEN`, `BOOKING_SECRET`, and optionally
`GOOGLE_SHEET_ID` / `GOOGLE_CALENDAR_ID`. Without them the site runs
normally and only the booking flow is unavailable. See
`server/booking/` for the setup script (`npm run booking:setup`).

## ⚠️ Honest limitations

- The intro (with CHIKU's wave) plays once per browser session —
  refreshes in the same session skip it by design.
- Booking depends on the owner's Google account quota/consent state;
  it is a personal portfolio deployment, not a multi-tenant product.
- Some project cards link to free-tier demos that cold-start
  (~30–60s) after inactivity.

## 👤 Author

**Abhishek Dubey** — MCA '27, KIET Ghaziabad ·
[GitHub](https://github.com/Abhishek102501) ·
[LinkedIn](https://www.linkedin.com/in/abhishek-dubey-jd/)
