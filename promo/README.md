# Rerun promo video

A 60-second vertical (1080×1920, 30 fps) promo for Rerun: the real app, signed in to a real account, being used on a phone. The finished video is `out/rerun-promo-60s.mp4`.

It's told as a TV season. Each feature is an "episode" (S1E01 Pilot → S1E11 Yours), tracked by a row of tiles taken from the app icon, and it opens and closes on that tile grid.

| Episode | What happens on the phone |
|---------|---------------------------|
| Intro | App-icon tiles pop in, RERUN types itself out, tile wipe |
| S1E01 Pilot | Welcome screen entrance; tap Get started |
| S1E02 Discover | Swipe "For your next watch", add a show, fling down to friends and top rated |
| S1E03 Search | Type "severance", open it |
| S1E04 Rate | Camera pushes in: 5 stars, Like |
| S1E05 Log | Scroll to episodes, log S1E1–E3 |
| S1E06 Review | Review S1E3: 5 stars, type a review, post |
| S1E07 Quick log | The Log button's sheet logs the next episode in one tap |
| S1E08 Friends | Activity, Following feed, Notifications |
| S1E09 Library | My Shows stats and filters |
| S1E10 Profile | Profile, pick a Top 4 |
| S1E11 Yours | Ink / Moss / Ember / Rose palettes, then dark mode |
| End card | Logo, "Free on Android & web", rerun-diary.vercel.app |

## How it's made

1. **Capture** (`capture/`). `record.mjs` opens the live app at phone size in headless Chromium, signs in, and drives it with touch gestures (taps, drags with momentum, typing), while Chrome's screencast saves a frame whenever the screen changes. Every touch and keystroke is logged on the same clock in `build/capture/<clip>/events.json`.
   - Library, rating, review and Top 4 changes really happen on the account. `backup.mjs` saves the account's library, reviews and Top 4 first, and `restore.mjs` puts them back afterwards.
   - Catalog (TMDB) responses are cached in the browser after their first load, so re-fetches don't flash skeletons on camera. The app's service worker is blocked so that caching can see requests.
   - Search results come back with an episode count of 0, which makes the app mark a show Completed on its first logged episode. That's a bug in the app, tracked separately. The recording fills in Severance's real counts so logging shows the intended behaviour.
   - Loading time is marked and cut in the edit.
2. **Edit** (`index.html`, `src/timeline.js`). `seek(t)` sets the whole frame for any time `t`: which recorded frame is on the phone, the finger and tap ripples (from the touch log), the on-screen keyboard, camera push-ins, captions, tile wipes and the end card. Chapters start on the beat. Nothing animates by itself, so every render is identical.
3. **Render** (`scripts/render.mjs`). Steps through the frames and pipes them into ffmpeg. `scripts/soundtrack.py` synthesizes the music (120 BPM) and UI sounds from cues the timeline exports.

## Rebuild

Needs Node 22, ffmpeg, Python 3 with numpy, and network access to `rerun-diary.vercel.app`, `*.supabase.co` and `image.tmdb.org`. Sign-in comes from the `RERUN_LOGIN` and `RERUN_PASSWORD` environment variables; never put them in a file.

```bash
cd promo
npm install
npm run css
node capture/backup.mjs           # once, before the first take
node capture/record.mjs           # records build/capture/{welcome,main}
node capture/restore.mjs          # always run after a take
node capture/signout.mjs          # when done: ends the capture browser's session
node scripts/render.mjs --sfx     # sound cues → build/sfx.json
python3 scripts/soundtrack.py     # build/soundtrack.wav
node scripts/render.mjs --mute --out build/video60.mp4
ffmpeg -i build/video60.mp4 -i build/soundtrack.wav -c:v copy -c:a aac -b:a 192k \
  -af loudnorm=I=-14:TP=-1.5 -shortest -movflags +faststart out/rerun-promo-60s.mp4
```

The recorded frames live in `build/` (git-ignored) because they show account data. `python3 capture/review.py main sheet.png marks` makes a contact sheet of a take at each chapter. Check a moment of the edit without rendering everything: `node scripts/render.mjs --stills 17,26.5` writes PNGs to `out/stills/`. A full render takes about 30 minutes.

The live app allows 120 API calls a minute per IP, so `record.mjs` waits a minute after its warm-up pass before recording.

`out/rerun-promo-30s.mp4` is the first cut, made from a hand-built copy of the app with made-up shows (see the git history of this folder).
