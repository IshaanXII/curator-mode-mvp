# Curator Mode — MVP

**Let your people add. Keep the vibe.**

Curator Mode is a concept feature for Spotify collaborative playlists: an optional, per-playlist approval queue. Friends still suggest songs, but nothing joins the playlist or plays until the owner approves it. Built as the working MVP for the E630 Product Management group project by **Team Banerjee** (Abhijit Banerjee) at FORE School of Management.

> **Academic concept prototype.** Not affiliated with, endorsed by, or connected to Spotify. Track titles are used for demo realism only. Every audio preview is an original synthesized loop created for this project — no commercial recordings are included.

**Live MVP:** [https://curator-mode.onrender.com](https://curator-mode.onrender.com) · **Latest-build mirror:** [https://ishaanxii.github.io/curator-mode-mvp/](https://ishaanxii.github.io/curator-mode-mvp/) · **Repo:** [IshaanXII/curator-mode-mvp](https://github.com/IshaanXII/curator-mode-mvp)

![Curator Mode home screen](docs/screenshots/home.jpg)

## What works in this prototype

- **Owner view** (Aisha): home digest, playlist library, per-playlist **Review additions** toggle with explainer and turn-off flow (Add all / Discard all / Keep on).
- **Review queue**: pending suggestions with album art, suggester, time, preview, explicit + long-track flags, one-tap **Approve / Decline**, bulk select, approve all, sorting, and **5-second Undo** on every decision.
- **Contributor view** (Mohit): suggests songs through a searchable, genre-filtered catalog; sees **Sent → In review → Added / Not added / Withdrawn** statuses; can withdraw a pending suggestion.
- **Server-style business rules**: duplicates and already-pending songs are blocked; 100 pending per playlist; 20 suggestions per user per day; owner-only decisions; pending songs never enter playlists or playback; turning review off never strands the queue.
- **Notifications**: in-app decision updates for contributors, one quiet daily digest per playlist for owners, unread badges, mark-all-read.
- **Audio player**: plays approved playlist tracks and 20-second original previews of pending suggestions, with seek, next/previous, and a clear “not added” preview label.
- **Pilot toolkit**: built-in 2-minute feedback form (role, ease, intent, “curating vs permission” scale, open comment), local pilot dashboard, and CSV export for collecting real responses on a shared device.
- **Demo guide + six switchable profiles** to test both sides without logging in. Everything persists in `localStorage`; reset from the profile menu.
- **Responsive + accessible**: desktop, tablet and mobile layouts; keyboard-operable dialogs; semantic buttons/tabs/switches; visible focus states; `prefers-reduced-motion` support.

## Try the 2-minute demo

1. You start as **Aisha (owner)**. Click **Review suggestions** on the home digest to open Flat 4’s queue.
2. Press **Preview** on a suggestion, then **Approve** or **Decline** one. Hit **Undo** in the toast within 5 seconds.
3. Switch profile (top right) to **Mohit (contributor)**. On Flat 4, open **Your suggestions** → **Suggest a song**. Search for “Tum Hi Ho” and send it.
4. Withdraw a pending suggestion to see the no-blame status.
5. Switch back to **Aisha**, open **Review queue**, and approve Mohit’s **Dreams**. Switch to **Mohit** and open the bell to see the decision notification.
6. Open **Pilot feedback** (sidebar or profile menu), submit a response, then view **Responses on this device** and export the CSV.

## Tech stack

- React 18 + Vite 5
- React Router 6 (hash routing, static-host friendly)
- Lucide icons, Plus Jakarta Sans (bundled via Fontsource)
- No backend required for the MVP: state is managed in a reducer and persisted to `localStorage`
- Python scripts in `scripts/` synthesize the original audio loops; QA scripts use Playwright

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # preview the production build on :4173
```

## Deploy to Render (free static site)

This repository includes [`render.yaml`](render.yaml) as a Render Blueprint.

**Option A — one-click Blueprint**
1. Push this folder to a public GitHub repository (done for `IshaanXII/curator-mode-mvp`).
2. Open `https://render.com/deploy?repo=https://github.com/IshaanXII/curator-mode-mvp`.
3. Sign in to Render and click **Apply** / **Deploy**. The static site builds with `npm install && npm run build` and publishes `./dist`.

**Option B — manual static site**
1. Render dashboard → **New +** → **Static Site**.
2. Connect the GitHub repo.
3. Build command: `npm install && npm run build`; Publish directory: `dist`.
4. Add the site; no environment variables are needed.

The app uses `HashRouter`, so every deep link (for example `/#/playlist/flat-4?tab=queue`) works on a static host without rewrite rules.

**Note on Render Blueprint sync:** If new commits do not appear automatically on the Render URL, open the Blueprint in Render → **Syncs** → **Manual sync** (or trigger a deploy on the `curator-mode` static site). The GitHub Pages mirror above is updated on every push to `main` via `npx gh-pages -d dist`.

## Project structure

```
src/
  App.jsx                 shell, routes, mobile nav, modal orchestration
  store.jsx               reducer, business rules, persistence, audio player
  data/seed.js            personas, playlists, catalog, seeded suggestions/notifications
  pages/Home.jsx          owner digest, contributor status, playlist library
  pages/Playlist.jsx      header, review toggle, tracks, review queue, contributor suggestions
  components/ui.jsx       Avatar, CoverArt, SongArt, Toggle, Modal, EmptyState…
  components/Modals.jsx   review on/off, song search, demo guide, pilot feedback + CSV
  components/TopBar.jsx   notifications + profile switcher
  components/Sidebar.jsx  library navigation
  components/PlayerBar.jsx, Toasts.jsx
  styles.css              complete responsive design system
public/audio/             original synthesized MP3 previews
public/favicon.svg
scripts/generate_audio.py audio generator (numpy + ffmpeg)
scripts/qa_smoke.py       Playwright smoke test
scripts/qa_full.py        end-to-end flow + screenshot QA
render.yaml               Render Blueprint
```

## What is intentionally not in this MVP

Real Spotify OAuth/API integration, a production backend, push notifications, moderation at creator scale, trusted-collaborator lists, comments/voting, and AI auto-approval. The prototype simulates account switching and server rules in the browser so the full loop can be tested without a login. See the project report and pitch deck for the technical feasibility and release plan.

## Validation data

The `Pilot feedback` flow stores responses in the tester’s browser. On a shared demo laptop, responses collect on one device and can be exported as CSV from the feedback dashboard. For remote testing, testers can download or copy their own response and send it back. This keeps the MVP static-host friendly while still producing real usability evidence.

## Team

**Team Banerjee** — named after Nobel laureate Abhijit Banerjee  
Ishaan Tyagi · Arshika Vishwakarma · Chirag Garg · Aman Verma · Aman Nagar  
E630 Product Management · FORE School of Management · December 2026
