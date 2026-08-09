# Rerun (Next.js app)

TV diary app — log episodes, rate shows, follow friends, and discover what to watch next.

This directory is the Vercel / Next.js project root. For repo layout and deployment notes, see the [root README](../README.md).

## Getting started

```bash
cp .env.example .env.local   # fill in TMDB + Supabase keys
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **Supabase** — Auth, Postgres, Storage (avatars)
- **TMDB** — Show metadata, posters, and discover

## App structure

| Area | Path |
|------|------|
| Screens | `components/screens/` |
| Auth / onboarding | `components/onboarding/`, `lib/auth.ts` |
| Library & watching | `lib/user-library.ts`, `lib/user-stats.ts` |
| Reviews | `lib/user-reviews.ts` |
| Social | `lib/social.ts` |
| Theme / palettes | `lib/theme.ts`, `lib/palette.ts` |
| URL routing | `lib/app-route.ts` |
| Migrations | `supabase/migrations/` |

## Scripts

```bash
npm run dev       # local development
npm run build     # production build
npm run lint      # ESLint
```

## Deploy

In Vercel, set **Root Directory** to `rerun` and **Framework Preset** to **Next.js**. See the [root README](../README.md#deploy-on-vercel) for env vars and CLI commands.
