# Rerun

Track TV like Letterboxd — log, rate, and discover shows.

## Repository layout

```
rerun/              Next.js app (source code, package.json, env files)
design-reference/   Static HTML mockups
```

The app lives in `rerun/`, not at the repository root.

## Features

- **Discover & library** — Browse TMDB shows, filter by genre or year, track watchlist/liked/completed
- **Episode logging** — Log progress per season/episode; Currently Watching only includes shows with logged progress
- **Reviews & ratings** — Rate shows and write episode or show reviews
- **Activity feed** — Your logs, likes, watchlist adds, and reviews, plus people you follow
- **Social** — Find people, follow/unfollow, public profiles, follower/following lists
- **Privacy** — Optional private profiles and private follow lists
- **Auth** — Username + password signup/login, optional Google OAuth
- **Settings** — Change username, privacy toggles, color palette
- **Theming** — Light/dark mode and rose / ink / moss / ember palettes

## Local development

```bash
cd rerun
cp .env.example .env.local   # then fill in TMDB + Supabase keys
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Copy from `rerun/.env.example`:

| Variable | Required | Purpose |
|----------|----------|---------|
| `TMDB_API_KEY` | Yes | TMDB API access for discover/search/details |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase anon/publishable key |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | No | Google OAuth for local `supabase start` |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | No | Google OAuth secret for local Supabase |

Apply Supabase migrations under `rerun/supabase/migrations/` (CLI or Dashboard SQL) before using auth, social, or privacy features.

## Deploy on Vercel

Production: [rerun-mobile.vercel.app](https://rerun-mobile.vercel.app)

Because the Next.js app is in a subdirectory, the Vercel project must use:

| Setting | Value |
|---------|-------|
| **Root Directory** | `rerun` |
| **Framework Preset** | Next.js |

Without this, Vercel builds the repo root (which has no `package.json`) and the deployment returns `404 NOT_FOUND`.

Set the required environment variables in the Vercel dashboard (see table above). Configure Google OAuth redirect URLs in the Supabase and Google Cloud consoles if you enable social login.

To update project settings via CLI:

```bash
vercel project update rerun --root-directory rerun --framework nextjs
```
