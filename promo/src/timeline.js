// The whole video is seek(t): every frame is a pure function of time, so the renderer can
// step through it frame by frame and get the same result every run.
//
// The phone screen shows frames recorded from the live app (capture/record.mjs). The finger,
// keyboard, captions, camera moves and sound cues are all placed from that recording's
// event log, so they line up with what the app actually did.

const DURATION = 60
const INTRO_END = 3.5 // the first chapter starts here, under the tile wipe
const BEAT = 0.5 // 120 BPM; chapters start on the beat
const SCREEN_TOP = 34 // the app sits below the status bar
const KEYBOARD_H = 262

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

/* ── Easing and time helpers ── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, p) => a + (b - a) * p
const ease = {
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  back: (x) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2) },
}
const prog = (t, a, b, e = ease.out) => e(clamp((t - a) / (b - a)))
const pop = (t, t0, dur = 0.42) => (t < t0 ? 0 : ease.back(clamp((t - t0) / dur)))
const css = (el, styles) => { for (const k in styles) el.style[k] = styles[k] }

/* ── Seeded noise for film grain ── */
const makeGrain = () => {
  let s = 1234567
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  const img = g.createImageData(256, 256)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + rnd() * 120
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  document.documentElement.style.setProperty("--grain", `url(${c.toDataURL()})`)
}

/* ── Story: one chapter per recorded mark ── */
// zoom: push the camera in on a run of the chapter's taps (matched by label) or its typing.
// speed: play a slow stretch of the recording a little faster.
const CHAPTERS = [
  { id: "pilot", clip: "welcome", name: "Pilot", word: "PILOT", lines: ["A diary for", "everything you watch."] },
  { id: "discover", clip: "main", name: "Discover", word: "DISCOVER", lines: ["Find your", "next obsession."] },
  { id: "search", clip: "main", name: "Search", word: "SEARCH", lines: ["Every show.", "Every season."] },
  { id: "rate", clip: "main", name: "Rate", word: "RATE IT", lines: ["Rate it.", "Love it."], zoom: { match: /stars|Like show/, z: 1.3, at: [0.42, 0.42] } },
  { id: "log", clip: "main", name: "Log", word: "LOG", lines: ["Log every", "episode."], zoom: { match: /^log episode/, z: 1.22, at: [0.5, 0.5] } },
  { id: "review", clip: "main", name: "Review", word: "REVIEW", lines: ["Say how", "it hit."], zoom: { keys: true, z: 1.24, at: [0.5, 0.36] } },
  { id: "quicklog", clip: "main", name: "Quick log", word: "ONE TAP", lines: ["One tap.", "Next episode."], zoom: { match: /quick log/, z: 1.2, at: [0.5, 0.6] } },
  { id: "friends", clip: "main", name: "Friends", word: "FRIENDS", lines: ["See what friends", "are watching."] },
  { id: "library", clip: "main", name: "Library", word: "LIBRARY", lines: ["Your shows,", "all in one place."] },
  { id: "profile", clip: "main", name: "Profile", word: "PROFILE", lines: ["Your taste,", "on display."], speed: 1.15, zoom: { match: /^top 4/, z: 1.18, at: [0.5, 0.55] } },
  { id: "yours", clip: "main", name: "Yours", word: "YOURS", lines: ["Make it", "yours."], speed: 1.3 },
]
const epLabel = (i) => `S1E${String(i + 1).padStart(2, "0")}`

const PALETTES = [
  { key: "Rose", accent: "#d4a0ac", dark: false },
  { key: "Ink", accent: "#8eaccc" },
  { key: "Moss", accent: "#8aab8d" },
  { key: "Ember", accent: "#d48972" },
]

/* ── Recorded clips and the edit ── */
const CLIPS = {}
const E = { chapters: [], segments: [], taps: [], drags: [], keys: [], kb: [], appEnd: 0 }

const loadClips = async () => {
  for (const name of ["welcome", "main"]) {
    const data = await (await fetch(`build/capture/${name}/events.json`)).json()
    data.frames.sort((a, b) => a.t - b.t)
    CLIPS[name] = data
  }
}

// Lay the chapters end to end: each plays its stretch of the recording at real speed, then
// holds its last frame until the next beat so every chapter (and caption) lands on the music.
const buildEdit = () => {
  const marks = {}
  for (const [name, clip] of Object.entries(CLIPS)) {
    marks[name] = clip.events.filter((e) => e.type === "mark")
  }
  let out = INTRO_END
  CHAPTERS.forEach((ch) => {
    const clip = CLIPS[ch.clip]
    const ms = marks[ch.clip]
    const k = ms.findIndex((m) => m.chapter === ch.id)
    const c0 = ms[k].t
    const c1 = k + 1 < ms.length ? ms[k + 1].t : clip.frames.at(-1).t
    // Loading stretches the recorder marked are cut; the rest plays at real speed.
    const cuts = clip.events.filter((e) => e.type === "cut" && e.t1 > c0 && e.t0 < c1).sort((a, b) => a.t0 - b.t0)
    const pieces = []
    let from = c0
    for (const cut of cuts) {
      if (cut.t0 > from) pieces.push([from, cut.t0])
      from = Math.max(from, cut.t1)
    }
    if (c1 > from) pieces.push([from, c1])
    const o0 = out
    const speed = ch.speed ?? 1
    const placed = []
    let o = o0
    for (const [p0, p1] of pieces) {
      placed.push({ ch, clip: ch.clip, c0: p0, c1: p1, o0: o, speed, end: o + (p1 - p0) / speed })
      o += (p1 - p0) / speed
    }
    const next = Math.ceil((o + 0.12) / BEAT) * BEAT
    placed.at(-1).end = next
    E.segments.push(...placed)
    E.chapters.push({ ...ch, t: o0, end: next })
    // Events inside this stretch, moved onto the output clock (events in cut stretches are dropped)
    const map = (t) => {
      const seg = placed.find((s) => t >= s.c0 - 1e-6 && t <= s.c1 + 1e-6)
      return seg ? seg.o0 + (t - seg.c0) / speed : null
    }
    for (const e of clip.events) {
      const t = e.t ?? e.t0
      if (t < c0 - 0.001 || t >= c1) continue
      if (e.type === "tap" && map(e.t) != null) E.taps.push({ ...e, t: map(e.t), ch: ch.id, x: e.x, y: e.y + SCREEN_TOP })
      if (e.type === "drag" && map(e.t0) != null) E.drags.push({ ...e, t0: map(e.t0), t1: map(e.t0) + (e.t1 - e.t0) / speed, ch: ch.id, from: [e.from[0], e.from[1] + SCREEN_TOP], to: [e.to[0], e.to[1] + SCREEN_TOP] })
      if (e.type === "key" && map(e.t) != null) E.keys.push({ t: map(e.t), ch: e.ch })
      if (e.type === "kb" && map(e.t) != null) E.kb.push({ t: map(e.t), up: e.up })
    }
    out = next
  })
  E.appEnd = out
}

const segmentAt = (t) => E.segments.find((s) => t < s.end) ?? E.segments.at(-1)

const frameAt = (clipName, ct) => {
  const fr = CLIPS[clipName].frames
  let lo = 0, hi = fr.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (fr[mid].t <= ct) lo = mid
    else hi = mid - 1
  }
  return fr[lo]
}
const framePath = (clipName, f) => `build/capture/${clipName}/f${String(f.i).padStart(5, "0")}.jpg`

const setShot = async (img, src) => {
  if (img.dataset.src === src) return
  img.dataset.src = src
  img.src = src
  await img.decode().catch(() => {})
}

/* ── Status bar and keyboard (drawn over the recording) ── */
const statusBar = () => `
  <div id="statusbar" class="absolute left-0 right-0 top-0 z-[60] flex h-[34px] items-center justify-between px-7 pt-1 text-[13px] font-semibold">
    <span>21:04</span>
    <div class="flex items-center gap-1.5">
      <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 0.6 4.2a10.5 10.5 0 0 1 14.8 0Z" fill="currentColor"/></svg>
      <svg width="15" height="12" viewBox="0 0 15 12"><path d="M1 11h2V8H1zM5 11h2V6H5zM9 11h2V3.5H9zM13 11h2V1h-2z" fill="currentColor"/></svg>
      <svg width="24" height="12" viewBox="0 0 24 12"><rect x=".5" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="14" height="8" rx="1.6" fill="currentColor"/><rect x="21.5" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5"/></svg>
    </div>
  </div>
  <div class="absolute left-1/2 top-[11px] z-[61] h-[13px] w-[13px] -translate-x-1/2 rounded-full bg-[#0b0809] shadow-[inset_0_0_0_2px_#1d1719]"></div>`

const KB_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"]
const keyboard = () => `
  <div id="kb" class="absolute bottom-0 left-0 right-0 z-40 bg-[#efe5e7] px-1 pb-7 pt-2" style="height:${KEYBOARD_H}px">
    <div class="mb-2 flex items-center justify-around px-6 font-[family-name:var(--font-space-mono)] text-[11px] uppercase tracking-wider text-[#8f7680]"><span>the</span><span class="text-[#3b2c30]">I'm</span><span>this</span></div>
    ${KB_ROWS.map((row, r) => `<div class="mb-2 flex gap-[5px] ${r === 1 ? "px-[18px]" : ""}">
      ${r === 2 ? `<div class="kb-key mod" style="flex:1.5">⇧</div>` : ""}
      ${row.split("").map((k) => `<div data-key="${k}" class="kb-key" style="flex:1">${k}</div>`).join("")}
      ${r === 2 ? `<div class="kb-key mod" style="flex:1.5">⌫</div>` : ""}
    </div>`).join("")}
    <div class="flex gap-[5px]">
      <div class="kb-key mod" style="flex:1.5">?123</div>
      <div data-key="," class="kb-key mod" style="flex:1">,</div>
      <div data-key=" " class="kb-key" style="flex:5"></div>
      <div data-key="." class="kb-key mod" style="flex:1">.</div>
      <div class="kb-key mod !bg-[#818455] !text-[#f9f6f4]" style="flex:1.5">⏎</div>
    </div>
  </div>`

const kbUp = (t) => {
  let up = 0
  for (const e of E.kb) {
    if (t < e.t) break
    up = e.up ? prog(t, e.t, e.t + 0.25, ease.expo) : 1 - prog(t, e.t, e.t + 0.2, ease.inOut)
  }
  return up
}

// Colour of the app's top edge, so the status bar blends into whatever screen is showing.
const sampler = document.createElement("canvas")
sampler.width = sampler.height = 1
const sampleTop = (img) => {
  try {
    const g = sampler.getContext("2d", { willReadFrequently: true })
    g.drawImage(img, 20, 4, 4, 4, 0, 0, 1, 1)
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data
    return { rgb: `rgb(${r},${gr},${b})`, light: 0.299 * r + 0.587 * gr + 0.114 * b > 140 }
  } catch {
    return { rgb: "#f9f6f4", light: true }
  }
}

const applyPhone = async (t) => {
  const seg = segmentAt(t)
  const ct = seg.c0 + clamp((t - seg.o0) * seg.speed, 0, seg.c1 - seg.c0)
  const a = $("#shot-a"), b = $("#shot-b")
  await setShot(a, framePath(seg.clip, frameAt(seg.clip, ct)))

  // Welcome → app: the signed-in app slides in over the welcome screen.
  const k = E.segments.indexOf(seg)
  const prev = E.segments[k - 1]
  const push = prev && prev.clip !== seg.clip ? prog(t, seg.o0, seg.o0 + 0.42, ease.expo) : 1
  if (push < 1) {
    await setShot(b, framePath(prev.clip, frameAt(prev.clip, prev.c1)))
    css(b, { display: "", transform: `translateX(${-30 * push}%)` })
    a.style.transform = `translateX(${100 * (1 - push)}%)`
  } else {
    b.style.display = "none"
    a.style.transform = ""
  }

  const top = sampleTop(a)
  $("#screen").style.background = top.rgb
  $("#statusbar").style.color = top.light ? "#3b2c30" : "#f2e8ea"
  $("#homebar").style.background = top.light ? "rgba(59,44,48,.35)" : "rgba(242,232,234,.45)"

  const up = kbUp(t)
  css($("#kb"), { display: up > 0 ? "" : "none", transform: `translateY(${100 * (1 - up)}%)` })
  const hit = E.keys.find((e) => t >= e.t && t < e.t + 0.07)
  $$("#kb .kb-key").forEach((el) => el.classList.toggle("hit", Boolean(hit) && el.dataset.key === hit.ch.toLowerCase()))
}

/* ── Finger ── */
// Taps and drags in order, each with where the finger must be and when.
let fingerPath = []
const buildFingerPath = () => {
  const acts = [
    ...E.taps.map((a) => ({ a, start: a.t - 0.1, end: a.t + 0.2, from: [a.x, a.y], to: [a.x, a.y] })),
    ...E.drags.map((a) => ({ a, start: a.t0 - 0.06, end: a.t1 + 0.08, from: a.from, to: a.to, drag: true })),
  ].sort((p, q) => p.start - q.start)
  // The finger lifts away while the keyboard types, and after the last tap.
  acts.forEach((p, i) => {
    const next = acts[i + 1]
    p.liftAfter = !next || E.keys.some((k) => k.t > p.end && k.t < next.start)
  })
  fingerPath = acts
}

const pressDepth = (t, at) => {
  if (t < at - 0.07 || t > at + 0.2) return 0
  if (t < at) return prog(t, at - 0.07, at, ease.out)
  return 1 - prog(t, at + 0.06, at + 0.2, ease.inOut)
}

const fingerState = (t) => {
  const P = fingerPath
  for (let i = 0; i < P.length; i++) {
    const cur = P[i]
    if (t >= cur.start && t <= cur.end) {
      if (!cur.drag) return { x: cur.from[0], y: cur.from[1], vis: 1, down: pressDepth(t, cur.a.t) }
      const p = prog(t, cur.a.t0, cur.a.t1, ease.inOut)
      return { x: lerp(cur.from[0], cur.to[0], p), y: lerp(cur.from[1], cur.to[1], p), vis: 1, down: 1 - prog(t, cur.a.t1, cur.end) }
    }
    if (t < cur.start) {
      const prev = P[i - 1]
      const approachDown = cur.drag ? prog(t, cur.start - 0.04, cur.start) : 0
      const enters = !prev || prev.liftAfter || cur.start - prev.end > 1.4
      if (!enters) {
        const mp = prog(t, Math.max(prev.end, cur.start - 0.45), cur.start, ease.inOut)
        return { x: lerp(prev.to[0], cur.from[0], mp), y: lerp(prev.to[1], cur.from[1], mp), vis: 1, down: approachDown }
      }
      const moveStart = cur.start - 0.5
      if (prev && t < moveStart) {
        const out = prog(t, prev.end + (prev.liftAfter ? 0 : 0.3), prev.end + (prev.liftAfter ? 0.25 : 0.55))
        return { x: prev.to[0] + 30 * out, y: prev.to[1] + 60 * out, vis: 1 - out, down: 0 }
      }
      const mp = prog(t, moveStart, cur.start, ease.out)
      return { x: cur.from[0] + 70 * (1 - mp), y: cur.from[1] + 150 * (1 - mp), vis: prog(t, moveStart, moveStart + 0.25), down: approachDown }
    }
  }
  const last = P.at(-1)
  const out = prog(t, last.end, last.end + 0.25)
  return { x: last.to[0] + 30 * out, y: last.to[1] + 60 * out, vis: 1 - out, down: 0 }
}

const applyFinger = (t) => {
  const f = $("#finger")
  const { x, y, vis, down } = t > E.appEnd ? { vis: 0, x: 0, y: 0, down: 0 } : fingerState(t)
  css(f, {
    opacity: vis,
    transform: `translate(${x + 12}px, ${y + 12}px) scale(${lerp(1, 0.84, down) * lerp(1.2, 1, vis)})`,
    background: `radial-gradient(circle at 50% 45%, rgba(249,246,244,${0.5 + 0.3 * down}), rgba(249,246,244,${0.2 + 0.2 * down}) 70%)`,
  })
  const rip = $("#ripples")
  if (!rip.children.length) rip.innerHTML = E.taps.map(() => `<div class="ripple"></div>`).join("")
  E.taps.forEach((a, i) => {
    const r = rip.children[i]
    const p = (t - a.t) / 0.5
    if (p < 0 || p > 1) { r.style.opacity = 0; return }
    css(r, { opacity: 0.75 * (1 - ease.out(p)), transform: `translate(${a.x + 12}px, ${a.y + 12}px) scale(${lerp(1, 4.2, ease.expo(p))})` })
  })
}

/* ── Camera ── */
const PHONE_SCALE = 1.55
const PHONE_CX = 540, PHONE_CY = 1100
// The phone is laid out at the largest size the camera reaches and only ever scaled down,
// so text stays sharp under the 3D tilt.
const MAX_ZOOM = 1.32
const LAYOUT_ZOOM = PHONE_SCALE * MAX_ZOOM

// Offset so a point on the screen (screen px) lands at a stage target when zoomed.
const focusOffset = ([x, y], zoom, target) => {
  const s = PHONE_SCALE * zoom
  return [Math.round(target[0] - PHONE_CX - (x + 12 - 207) * s), Math.round(target[1] - PHONE_CY - (y + 12 - 434) * s)]
}

let camKeys = []
const buildCamera = () => {
  const keys = [[0, 0.9, 0, 260], [INTRO_END, 0.94, 0, 70], [INTRO_END + 1.2, 1, 0, 0]]
  for (const ch of E.chapters) {
    if (!ch.zoom) continue
    const { match, keys: onKeys, z, at } = ch.zoom
    let t0, t1, pts
    if (onKeys) {
      const ks = E.keys.filter((k) => k.t >= ch.t && k.t < ch.end)
      const focusTap = E.taps.filter((a) => a.ch === ch.id && /review-text/.test(a.label)).at(-1)
      t0 = ks[0].t - 0.25
      t1 = ks.at(-1).t + 0.2
      // The keyboard pushes the review sheet up by its own height.
      pts = [[focusTap.x, focusTap.y - KEYBOARD_H + 40]]
    } else {
      const taps = E.taps.filter((a) => a.ch === ch.id && match.test(a.label))
      t0 = taps[0].t - 0.15
      t1 = taps.at(-1).t + 0.35
      pts = taps.map((a) => [a.x, a.y])
    }
    const pt = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]
    const [fx, fy] = focusOffset(pt, z, [540 + (at[0] - 0.5) * 300, 820 + at[1] * 600])
    keys.push([t0 - 0.45, 1, 0, 0], [t0, z, fx, fy], [t1, z, fx, fy], [t1 + 0.45, 1, 0, 0])
  }
  keys.push([E.appEnd - 0.6, 0.96, 0, 40], [E.appEnd, 0.9, 0, 120], [DURATION, 0.9, 0, 120])
  keys.sort((a, b) => a[0] - b[0])
  // Drop keys that would run backwards in time after sorting.
  camKeys = keys.filter((k, i) => i === 0 || k[0] > keys[i - 1][0] + 0.01)
}

const camera = (t) => {
  let k = camKeys.length - 2
  for (let i = 0; i < camKeys.length - 1; i++) if (t < camKeys[i + 1][0]) { k = i; break }
  const [t0, s0, x0, y0] = camKeys[k]
  const [t1, s1, x1, y1] = camKeys[k + 1]
  const p = ease.inOut(clamp((t - t0) / (t1 - t0)))
  return { s: lerp(s0, s1, p), x: lerp(x0, x1, p), y: lerp(y0, y1, p) }
}

const applyCamera = (t) => {
  const c = camera(t)
  const ry = (5 * Math.sin(t * 0.55 + 0.6)) / c.s
  const rx = (3 * Math.sin(t * 0.42)) / c.s
  $("#phone").style.zoom = LAYOUT_ZOOM
  css($("#rig"), {
    left: `${PHONE_CX}px`,
    top: `${PHONE_CY}px`,
    transform: `translate(${c.x}px, ${c.y}px) scale(${(PHONE_SCALE * c.s) / LAYOUT_ZOOM}) rotateX(${rx}deg) rotateY(${ry}deg)`,
  })
  $("#sheen").style.transform = `translateX(${ry * 14}px)`
  $("#scrim").style.opacity = clamp((c.s - 1) / 0.15)
  $("#glow").style.transform = `translate(${c.x * 0.3}px, ${c.y * 0.3}px) scale(${0.9 + 0.1 * c.s})`
  return c
}

/* ── Stage: captions, intro, wipes, end card ── */
const LOGO_TILES = ["o", "o", "o", "o", "o", "o", "o", "r", "d", "d"]
const TILE_COLOR = { o: "#9ea46b", r: "#d690a7", d: "#4d3e44", l: "#b9bd86" }
let T = {}

const buildStage = () => {
  T = { wipeIn: INTRO_END - 0.5, wipeCut: INTRO_END, wipe2In: E.appEnd - 0.25, wipe2Cut: E.appEnd + 0.25 }
  T.endTile = T.wipe2Cut + 1.25
  $("#status-wrap").innerHTML = statusBar()
  $("#kb-wrap").innerHTML = keyboard()

  $("#captions").innerHTML = E.chapters.map((c, i) => `
    <div class="cap" id="cap-${i}">
      <div class="cap-ep mono" id="cap-ep-${i}"><b>${epLabel(i)}</b> &nbsp;·&nbsp; ${c.name}</div>
      <div class="anton" style="margin-top:18px">
        ${c.lines.map((l, j) => `<span class="cap-line"><span id="cap-l${i}-${j}" class="cap-inner ${j === c.lines.length - 1 ? "accent" : ""}">${l}</span></span>`).join("")}
      </div>
    </div>`).join("")
  $("#bigwords").innerHTML = E.chapters.map((c, i) => `<div class="bigword anton" id="bw-${i}">${c.word}</div>`).join("")
  $("#palettes").innerHTML = PALETTES.map((p) => `<span data-pal="${p.key}">${p.key}</span>`).join("") + `<span id="pal-mode" style="margin-left:auto;color:rgba(249,246,244,.5)">Light</span>`

  const n = E.chapters.length
  $("#eprow").innerHTML = E.chapters.map((_, i) => `<div class="eptile" id="et-${i}" style="left:${540 - (n * 34 + (n - 1) * 12) / 2 + i * 46}px"></div>`).join("")

  const tileSize = 96, gap = 18, gridW = 5 * tileSize + 4 * gap
  $("#intro").innerHTML = `
    <div id="logo-grid" style="position:absolute;left:${540 - gridW / 2}px;top:640px;width:${gridW}px;height:${2 * tileSize + gap}px">
      ${LOGO_TILES.map((c, i) => `<div class="tile" id="lt-${i}" style="left:${(i % 5) * (tileSize + gap)}px;top:${Math.floor(i / 5) * (tileSize + gap)}px;width:${tileSize}px;height:${tileSize}px;background:${TILE_COLOR[c]}"></div>`).join("")}
    </div>
    <div id="intro-word" class="anton" style="position:absolute;left:0;right:0;top:930px;text-align:center;font-size:170px;line-height:1;letter-spacing:.02em;color:#f9f6f4">
      <span style="display:inline-flex;align-items:center">${"RERUN".split("").map((l, i) => `<span id="il-${i}" style="display:inline-block;overflow:hidden">${l}</span>`).join("")}<span id="i-caret" style="display:inline-block;width:8px;height:140px;margin-left:12px;border-radius:3px;background:#d690a7"></span></span>
    </div>
    <div class="anton" style="position:absolute;left:0;right:0;top:1130px;text-align:center;font-size:84px;line-height:1.05;color:#d4a0ac">
      <span class="endline"><span id="i-tag" style="display:block">Your TV diary.</span></span>
    </div>
    <div id="i-sub" class="mono" style="position:absolute;left:0;right:0;top:1262px;text-align:center;font-size:26px;letter-spacing:.16em;text-transform:uppercase;color:rgba(249,246,244,.6)">Season 1 &nbsp;·&nbsp; ${n} episodes &nbsp;·&nbsp; 60 seconds</div>
    <div id="end-cta" style="position:absolute;left:0;right:0;top:1300px;text-align:center">
      <div class="mono" style="display:inline-block;padding:26px 54px;border-radius:999px;background:#818455;color:#f9f6f4;font-size:28px;letter-spacing:.14em;text-transform:uppercase;box-shadow:0 10px 30px rgba(101,105,55,.4)">Free on Android &amp; web</div>
      <div class="mono" style="margin-top:34px;font-size:30px;letter-spacing:.08em;color:rgba(249,246,244,.75)">rerun-diary.vercel.app</div>
    </div>`

  const cell = 135, cols = 8, rows = 15
  let w = ""
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = (r * 7 + c * 3) % 11 === 0 ? "r" : (r + c) % 5 === 0 ? "d" : (r * c) % 3 === 1 ? "l" : "o"
      const dist = Math.hypot(c - (cols - 1) / 2, (r - (rows - 1) / 2) * 0.8)
      w += `<div class="tile" data-d="${dist.toFixed(3)}" style="left:${c * cell}px;top:${r * cell - 52}px;width:${cell}px;height:${cell}px;background:${TILE_COLOR[k]}"></div>`
    }
  $("#wipe").innerHTML = w
}

const chapterAt = (t) => {
  if (t >= E.appEnd) return -1
  let c = -1
  E.chapters.forEach((ch, i) => { if (t >= ch.t) c = i })
  return c
}

// Palette and dark mode as tapped in the last chapter.
const skinAt = (t) => {
  let pal = 0, dark = false
  for (const a of E.taps) {
    if (a.t > t) break
    const m = /(Rose|Ink|Moss|Ember) palette/.exec(a.label)
    if (m) pal = PALETTES.findIndex((p) => p.key === m[1])
    if (/dark mode/.test(a.label)) dark = true
  }
  return { pal, dark }
}

const applyStage = (t, cam) => {
  E.chapters.forEach((ch, i) => {
    const next = ch.end
    const visible = t >= ch.t - 0.05 && t < next + 0.35 && ch.t < E.appEnd
    $(`#cap-${i}`).style.display = visible ? "" : "none"
    const bw = $(`#bw-${i}`)
    if (!visible) { bw.style.opacity = 0; return }
    const outP = prog(t, next - 0.02, next + 0.3, ease.in)
    const epIn = prog(t, ch.t, ch.t + 0.4, ease.expo)
    css($(`#cap-ep-${i}`), { opacity: epIn * (1 - outP), transform: `translateY(${14 * (1 - epIn) - 14 * outP}px)` })
    ch.lines.forEach((_, j) => {
      const inP = prog(t, ch.t + 0.04 + j * 0.08, ch.t + 0.7 + j * 0.08, ease.expo)
      const o = prog(t, next - 0.02 + j * 0.04, next + 0.28 + j * 0.04, ease.in)
      $(`#cap-l${i}-${j}`).style.transform = `translateY(${110 * (1 - inP) - 110 * o}%)`
    })
    const fade = Math.min(prog(t, ch.t, ch.t + 0.5), 1 - prog(t, next - 0.1, next + 0.3))
    css(bw, { opacity: fade, transform: `translate(calc(-50% + ${lerp(120, -120, clamp((t - ch.t) / (next - ch.t + 0.4)))}px), -50%)` })
  })

  const skin = skinAt(t)
  document.documentElement.style.setProperty("--accent", PALETTES[skin.pal].accent)
  const yours = E.chapters.find((c) => c.id === "yours")
  const palOn = prog(t, yours.t + 0.6, yours.t + 1.0) * (1 - prog(t, E.appEnd - 0.1, E.appEnd + 0.2))
  css($("#palettes"), { opacity: palOn, transform: `translateY(${10 * (1 - palOn)}px)` })
  $$("#palettes [data-pal]").forEach((el) => {
    const on = el.dataset.pal === PALETTES[skin.pal].key
    css(el, { opacity: on ? 1 : 0.3, color: on ? PALETTES[skin.pal].accent : "#f9f6f4" })
  })
  $("#pal-mode").textContent = skin.dark ? "Dark" : "Light"

  const ch = chapterAt(t)
  const zoomed = clamp((cam.s - 1) / 0.12)
  $("#eprow").style.opacity = prog(t, T.wipeCut, T.wipeCut + 0.4) * (1 - prog(t, E.appEnd - 0.2, E.appEnd)) * (1 - zoomed)
  E.chapters.forEach((c, i) => {
    const el = $(`#et-${i}`)
    el.style.background = TILE_COLOR[i < ch ? "o" : i === ch ? "r" : "d"]
    el.style.transform = i === ch ? `scale(${lerp(1.35, 1, prog(t, c.t, c.t + 0.4, ease.back))})` : ""
  })

  // Intro / end card
  const isIntro = t < T.wipeCut
  const isEnd = t >= T.wipe2Cut
  $("#intro").style.display = isIntro || isEnd ? "" : "none"
  $("#camera").style.visibility = isIntro || isEnd ? "hidden" : ""
  for (const s of ["#bigwords", "#captions", "#glow"]) $(s).style.visibility = isIntro || isEnd ? "hidden" : ""
  if (isIntro || isEnd) {
    const tl = t - (isIntro ? 0 : T.wipe2Cut + 0.05)
    LOGO_TILES.forEach((k, i) => {
      const at = isIntro ? 0.25 + i * 0.125 : 0.05 + i * 0.05
      const p = pop(tl, at, 0.45)
      let color = TILE_COLOR[k]
      if (isIntro && k === "r") color = tl < 1.5 ? TILE_COLOR.o : TILE_COLOR.r
      if (isEnd && i === 8) color = t >= T.endTile ? TILE_COLOR.o : TILE_COLOR.d
      const bump = isEnd && i === 8 ? 1 + 0.25 * Math.sin(Math.PI * clamp((t - T.endTile) / 0.35)) : isIntro && k === "r" ? 1 + 0.22 * Math.sin(Math.PI * clamp((tl - 1.5) / 0.35)) : 1
      css($(`#lt-${i}`), { transform: `scale(${p * bump}) rotate(${lerp(-10, 0, clamp(p))}deg)`, opacity: clamp(p * 3), background: color })
    })
    $("#logo-grid").style.transform = isIntro ? "" : "translateY(-60px) scale(.8)"
    for (let i = 0; i < 5; i++) {
      const on = isIntro ? tl >= 1.5 + i * 0.1 : tl >= 0.3 + i * 0.06
      css($(`#il-${i}`), { maxWidth: on ? "1em" : "0", opacity: on ? 1 : 0 })
    }
    const caretT = isIntro ? tl - 1.38 : tl - 0.2
    $("#i-caret").style.opacity = caretT < 0 || caretT > 1.2 ? 0 : Math.floor(caretT / 0.22) % 2 ? 0.15 : 1
    $("#intro-word").style.transform = isIntro ? "" : "translateY(-80px)"
    const tag = prog(tl, isIntro ? 2.0 : 0.7, isIntro ? 2.6 : 1.3, ease.expo)
    $("#i-tag").style.transform = `translateY(${110 * (1 - tag)}%)`
    $("#i-tag").parentElement.parentElement.style.transform = isIntro ? "" : "translateY(-80px)"
    const sub = prog(tl, 2.25, 2.7, ease.expo)
    css($("#i-sub"), { display: isIntro ? "" : "none", opacity: sub, transform: `translateY(${10 * (1 - sub)}px)` })
    const cta = prog(tl, 1.0, 1.5, ease.expo)
    css($("#end-cta"), { display: isEnd ? "" : "none", opacity: cta, transform: `translateY(${30 * (1 - cta)}px)` })
  }

  const wipe = (tIn, tCut) => {
    if (t < tIn || t > tCut + 0.6) return null
    return (d) => {
      const delay = d * 0.04
      if (t < tCut) return prog(t, tIn + delay, tIn + delay + 0.26, ease.out)
      return 1 - prog(t, tCut + delay, tCut + delay + 0.28, ease.in)
    }
  }
  const w = wipe(T.wipeIn, T.wipeCut) || wipe(T.wipe2In, T.wipe2Cut)
  const wipeEl = $("#wipe")
  wipeEl.style.display = w ? "" : "none"
  if (w) for (const tile of wipeEl.children) {
    const s = w(+tile.dataset.d)
    css(tile, { transform: `scale(${s * 1.12})`, opacity: s > 0 ? 1 : 0 })
  }
}

/* ── Public API ── */
window.seek = async (t) => {
  await applyPhone(t)
  const cam = applyCamera(t)
  applyFinger(t)
  applyStage(t, cam)
}

// Sound cues for scripts/soundtrack.py
const sfx = () => {
  const list = []
  for (const a of E.taps) {
    list.push({ t: a.t, type: "tap" })
    if (/5 stars/.test(a.label)) list.push({ t: a.t, type: "sparkle" })
    if (/^(log episode|quick log)/.test(a.label)) list.push({ t: a.t + 0.02, type: "log" })
    if (/palette|dark mode/.test(a.label)) list.push({ t: a.t, type: "reveal" })
  }
  for (const d of E.drags) list.push({ t: d.t0, type: "swipe", dur: d.t1 - d.t0 })
  for (const k of E.keys) list.push({ t: k.t, type: "key" })
  list.push({ t: T.wipeIn, type: "whoosh" }, { t: T.wipe2In, type: "whoosh" }, { t: T.endTile, type: "bell" })
  LOGO_TILES.forEach((_, i) => list.push({ t: 0.25 + i * 0.125, type: "tile", i }))
  for (let i = 0; i < 5; i++) list.push({ t: 1.5 + i * 0.1, type: "key" })
  return {
    duration: DURATION,
    grooveStart: INTRO_END + 0.5,
    grooveEnd: T.wipe2Cut,
    lift: E.chapters[Math.floor(E.chapters.length / 2)].t,
    impacts: [T.wipeCut, T.wipe2Cut],
    cues: list.sort((a, b) => a.t - b.t),
  }
}

window.ready = (async () => {
  makeGrain()
  await loadClips()
  buildEdit()
  buildStage()
  buildFingerPath()
  buildCamera()
  await document.fonts.ready
  window.SFX = sfx()
  window.DURATION = DURATION
  window.EDIT = { appEnd: E.appEnd, chapters: E.chapters.map((c) => [c.id, +c.t.toFixed(2), +c.end.toFixed(2)]) }
  await window.seek(0)
  return true
})()
