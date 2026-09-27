# Rerun (Next.js app)

TV diary app: log episodes, rate shows, follow friends, and discover what to watch next.

This directory is the Vercel / Next.js project root and the Capacitor project for the APK. For repo layout, environment variables, deployment and Android release notes, see the [root README](../README.md).

## Getting started

```bash
cp .env.example .env.local   # fill in TMDB + Supabase keys
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **Supabase**: auth, Postgres, Storage (avatars), Vault (push secrets)
- **TMDB**: show metadata, posters and discover
- **Capacitor**: Android app, push notifications through Firebase Cloud Messaging

## App structure

| Area | Path |
|------|------|
| Screens | `components/screens/` |
| Auth / onboarding | `components/onboarding/`, `lib/auth.ts` |
| Library & watching | `lib/user-library.ts`, `lib/user-stats.ts` |
| Reviews | `lib/user-reviews.ts` |
| Discover rails (next watch, top rated) | `lib/community.ts` |
| Social, friends watching | `lib/social.ts` |
| Notifications (inbox) | `lib/notifications.ts`, `lib/notification-text.ts` |
| Phone alerts | `lib/push.ts` (app), `lib/server/fcm.ts` (server) |
| Offline cache and queued changes | `lib/offline/` |
| API routes | `app/api/tmdb/`, `app/api/notifications/` |
| Theme / palettes | `lib/theme.ts`, `lib/palette.ts` |
| URL routing | `lib/app-route.ts` |
| Migrations | `supabase/migrations/` |
| Android project | `android/`, `capacitor.config.ts` |

## Scripts

```bash
npm run dev            # local development
npm run build          # production build
npm run lint           # ESLint
npm run build:native   # export screens for the bundled APK build
```

## Deploy

In Vercel, set **Root Directory** to `rerun` and **Framework Preset** to **Next.js**. See the [root README](../README.md#deploy-on-vercel) for env vars and CLI commands.
