# Rerun promo video

A 30-second vertical (1080×1920, 30 fps) promo for Rerun, made to look like someone using the app on their phone. The finished video is `out/rerun-promo.mp4`.

The video is told as a TV season: each feature is an "episode" (S1E01 Pilot → S1E08 Yours), tracked by a row of tiles taken from the app icon. It opens and closes on that tile grid.

| Time | Episode | What happens on the phone |
|------|---------|---------------------------|
| 0–3.5s | Intro | App-icon tiles pop in, RERUN types itself out, tile wipe |
| 3.5s | S1E01 Pilot | Welcome screen plays its entrance; tap Get started |
| 5.5s | S1E02 Discover | Swipe the "For your next watch" rail, add a show to the watchlist, scroll to "What your friends are watching", open Low Tide |
| 9s | S1E03 Rate | Camera pushes in; 5-star rating, Like |
| 11.5s | S1E04 Log | Scroll to episodes, log S1E4–E6 |
| 15s | S1E05 Review | Review sheet, 5 stars, type "That ending. I need a minute.", post |
| 18.75s | S1E06 Friends | Back, Activity tab, Following feed, a "Maya liked your review" phone alert |
| 22.5s | S1E07 Library | My Shows stats count up, scroll, open the account menu |
| 24.75s | S1E08 Yours | Profile, dark mode, then the Ink / Moss / Ember palettes |
| 27.5–30s | End card | Tile wipe, logo, "Free on Android & web", rerun-diary.vercel.app |

## How it's made

- `index.html` + `src/` rebuild each screen with the same Tailwind classes as `rerun/components`. The CSS is compiled from the app's own `rerun/app/globals.css`, so colours, palettes and poster themes match the app.
- The shows, people and posters are made up (`src/data.js`). Posters are the app's `.poster-t*` placeholder gradients with a drawn motif, so no TMDB artwork is used.
- `src/timeline.js` defines `seek(t)`, which sets the whole frame for any time `t`: screens, scrolling, finger, taps, camera moves and captions. Nothing animates by itself, so every render comes out the same.
- `scripts/render.mjs` steps through the frames in headless Chromium (Playwright) and pipes them into ffmpeg.
- `scripts/soundtrack.py` synthesizes the music (120 BPM, D major) and the UI sounds with numpy. The sound cues are exported from the timeline, so taps, swipes and keystrokes line up with the picture.

## Rebuild

Needs Node 22, ffmpeg, Python 3 with numpy, and a Chromium for Playwright.

```bash
cd promo
npm install
npm run css                                      # compile build/app.css
node scripts/render.mjs --sfx                    # export sound cues to build/sfx.json
python3 scripts/soundtrack.py                    # build/soundtrack.wav
node scripts/render.mjs --mute --out build/video.mp4
ffmpeg -i build/video.mp4 -i build/soundtrack.wav -c:v copy -c:a aac -b:a 192k \
  -af loudnorm=I=-14:TP=-1.5 -shortest -movflags +faststart out/rerun-promo.mp4
```

To check a moment without rendering everything, save stills: `node scripts/render.mjs --stills 9.5,21.7` writes PNGs to `out/stills/`.

A full render takes about 12 minutes.
