# Rerun

A TV diary: log episodes, rate and review shows, follow friends, and find what to watch next.

- Web app: [rerun-diary.vercel.app](https://rerun-diary.vercel.app)
- Download page and changelog: [rerun-site.vercel.app](https://rerun-site.vercel.app) (APKs are published as [releases on gaylemonique/rerun-site](https://github.com/gaylemonique/rerun-site/releases))

## Repository layout

```
rerun/              Next.js app (source code, package.json, env files)
rerun/android/      Capacitor Android project for the APK
rerun/supabase/     Database migrations
design-reference/   Static HTML mockups
DESIGN.md           Visual design notes
PRODUCT.md          Product notes and principles
```

The app lives in `rerun/`, not at the repository root.

## Features

- **Discover**: browse TMDB shows by genre or year, plus "For your next watch", "What your friends are watching" and "Top rated on Rerun"
- **Library**: watchlist, liked, currently watching and completed
- **Episode logging**: log progress per season and episode
- **Reviews and ratings**: rate shows, write show or episode reviews, like other people's reviews
- **Activity feed**: your own logs, likes, watchlist adds and reviews, plus the people you follow
- **Social**: search people by username, follow and unfollow, public profiles, follower and following lists
- **Notifications**: new episodes, new followers, likes on your reviews and app update notes, shown in the app and as phone alerts; each kind can be turned off in Settings
- **Offline**: cached data and an offline page; changes made offline are queued and sent when the connection returns
- **Privacy**: optional private profiles and private follow lists
- **Auth**: username and password, optional Google sign-in
- **Theming**: light and dark mode, rose / ink / moss / ember palettes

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
| `TMDB_API_KEY` | Yes | TMDB API access for discover, search and show details |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Notifications | Server-side access for the notification routes |
| `CRON_SECRET` | Notifications | Shared secret for `/api/notifications/new-episodes` (Vercel Cron) and `/api/notifications/push` (called by the database) |
| `FIREBASE_SERVICE_ACCOUNT` | Phone alerts | Firebase service account JSON, pasted as one value |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` | No | Google OAuth for local `supabase start` |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` | No | Google OAuth secret for local Supabase |

The notification variables are only needed on Vercel. Without them the in-app screens still work, but new-episode checks and phone alerts don't run.

### Database

Apply the migrations in `rerun/supabase/migrations/` (Supabase CLI or the Dashboard SQL editor) before using auth, social, privacy or notification features.

For phone alerts, the database calls the push route itself, so it also needs two Supabase Vault secrets:

| Vault secret | Value |
|--------------|-------|
| `rerun_push_url` | `https://rerun-diary.vercel.app/api/notifications/push` |
| `rerun_push_secret` | Same value as `CRON_SECRET` |

App update notes are sent by hand with `public.rerun_send_app_update(title, message, link, key)`; the key stops the same note from going out twice.

## Deploy on Vercel

Production: [rerun-diary.vercel.app](https://rerun-diary.vercel.app)

Because the Next.js app is in a subdirectory, the Vercel project must use:

| Setting | Value |
|---------|-------|
| **Root Directory** | `rerun` |
| **Framework Preset** | Next.js |

Without this, Vercel builds the repo root (which has no `package.json`) and the deployment returns `404 NOT_FOUND`.

Set the environment variables in the Vercel dashboard (see the table above). `rerun/vercel.json` runs the new-episode check once a day at 10:00 UTC.

### Supabase Auth URLs

Google sign-in needs these settings on the live Supabase project (Dashboard > Auth > URL Configuration):

| Setting | Value |
|---------|-------|
| **Site URL** | `https://rerun-diary.vercel.app` |
| **Redirect URLs** | `https://rerun-diary.vercel.app/**` and `com.gaylemonique.rerun://auth/callback` (Android app) |

If a redirect address is missing from the list, Supabase sends people to the Site URL instead. Don't run `supabase config push` against the live project: `rerun/supabase/config.toml` is for local development and would set the Site URL to `http://localhost:3000`. Google Cloud only needs the Supabase callback, `https://tiqtsvijliszphhkmhhj.supabase.co/auth/v1/callback`, as an authorized redirect URI.

To update project settings via CLI:

```bash
vercel project update rerun --root-directory rerun --framework nextjs
```

## Android app (APK)

The APK is a Capacitor shell. By default it opens the live site, so screen and feature changes reach users through Vercel without a new download. A new APK is only needed when something in `rerun/android/` or `rerun/capacitor.config.ts` changes.

```bash
cd rerun
npx cap sync android
cd android
./gradlew assembleRelease
```

- Signing reads `android/keystore.properties` and the keystore it points to. Neither is committed.
- Phone alerts need Firebase's `android/app/google-services.json` (app id `com.gaylemonique.rerun`).
- Bump `versionCode` in `android/app/build.gradle` for each release, then publish the APK as `Rerun.apk` in a new release on [gaylemonique/rerun-site](https://github.com/gaylemonique/rerun-site/releases) and add a changelog entry there.

There is also an optional bundled build that carries its own screens and opens with no connection, at the cost of needing a new APK for every screen change:

```bash
npm run build:native
CAPACITOR_BUNDLED=1 npx cap sync android
```
