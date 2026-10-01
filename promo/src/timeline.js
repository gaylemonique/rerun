// The whole video is seek(t): every frame is a pure function of time, so the renderer can
// step through it frame by frame and get the same result every run.

const DURATION = 30
const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

/* ── Easing and time helpers ── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a, b, p) => a + (b - a) * p
const ease = {
  linear: (x) => x,
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  expo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  back: (x) => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2) },
}
const prog = (t, a, b, e = ease.out) => e(clamp((t - a) / (b - a)))
// 0 → overshoot → 1 scale, like the app's welcome-pop / scale-in
const pop = (t, t0, dur = 0.42) => (t < t0 ? 0 : ease.back(clamp((t - t0) / dur)))
const css = (el, styles) => { for (const k in styles) el.style[k] = styles[k] }
const show = (el, on) => { el.style.display = on ? "" : "none" }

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

/* ── Story beats (seconds) ── */
const CHAPTERS = [
  { t: 3.5, ep: "S1E01", name: "Pilot", word: "PILOT", lines: ["A diary for", "everything you watch."] },
  { t: 5.5, ep: "S1E02", name: "Discover", word: "DISCOVER", lines: ["Find your", "next obsession."] },
  { t: 9.0, ep: "S1E03", name: "Rate", word: "RATE IT", lines: ["Rate it.", "Love it."] },
  { t: 11.5, ep: "S1E04", name: "Log", word: "LOG", lines: ["Log every", "episode."] },
  { t: 15.0, ep: "S1E05", name: "Review", word: "REVIEW", lines: ["Say how", "it hit."] },
  { t: 18.75, ep: "S1E06", name: "Friends", word: "FRIENDS", lines: ["Watch", "with friends."] },
  { t: 22.5, ep: "S1E07", name: "Library", word: "LIBRARY", lines: ["Every show,", "all in one place."] },
  { t: 24.75, ep: "S1E08", name: "Yours", word: "YOURS", lines: ["Make it", "yours."] },
]
const APP_END = 27.5

const T = {
  wipeIn: 3.0, wipeCut: 3.5,
  welcome: 3.55, start: 5.0, toDiscover: 5.25,
  railDrag: [6.0, 6.5, 6.9], trackTap: 7.0,
  discScroll: [7.25, 7.75, 8.15], friendTap: 8.5, toDetail: 8.75,
  star: 9.95, like: 10.75,
  detScroll: [11.6, 12.1, 12.45], logs: [12.75, 13.25, 13.75], reviewTap: 14.5, sheetIn: 14.6,
  rvStar: 15.5, focus: 16.0, kbUp: 16.05, typeStart: 16.4, typeStep: 0.05, kbDown: 18.0, post: 18.4, sheetOut: 18.5,
  back: 19.0, actTap: 19.5, followTap: 20.25, pushIn: 21.0, pushOut: 22.1,
  libTap: 22.5, libScroll: [23.4, 23.8, 24.05], avatarTap: 24.1, profileTap: 24.5,
  themeTap: 25.25, reveals: [25.3, 25.9, 26.4, 26.9],
  wipe2In: 27.25, wipe2Cut: 27.75, endTile: 29.0,
}

const PROFILE_SKINS = [
  { cls: "", palette: "", label: "Rose" },
  { cls: "dark", palette: "", label: "Rose", origin: "toggle" },
  { cls: "dark", palette: "ink", label: "Ink", origin: [0, 844] },
  { cls: "", palette: "moss", label: "Moss", origin: [390, 120] },
  { cls: "dark", palette: "ember", label: "Ember", origin: [195, 844] },
]
const SKIN_ACCENT = ["#d4a0ac", "#d4a0ac", "#8eaccc", "#8aab8d", "#d48972"]

/* ── Build ── */
const LOGO_TILES = ["o", "o", "o", "o", "o", "o", "o", "r", "d", "d"]
const TILE_COLOR = { o: "#9ea46b", r: "#d690a7", d: "#4d3e44", l: "#b9bd86" }

const build = () => {
  $("#L-welcome").innerHTML = welcomeScreen()
  $("#L-discover").innerHTML = discoverScreen()
  $("#L-detail").innerHTML = detailScreen()
  $("#L-activity").innerHTML = activityScreen()
  $("#L-library").innerHTML = libraryScreen()
  $("#L-profiles").innerHTML = PROFILE_SKINS.map((s, i) =>
    `<div id="L-p${i}" class="layer ${s.cls}" ${s.palette ? `data-palette="${s.palette}"` : ""}>${profileScreen(`p${i}`)}</div>`).join("")
  PROFILE_SKINS.forEach((s, i) => { if (s.cls === "dark") $(`#p${i}-theme`).innerHTML = ICON.sun })
  $("#nav-wrap").innerHTML = bottomNav()
  $("#sheet-wrap").innerHTML = reviewSheet()
  $("#menu-wrap").innerHTML = profileMenu()
  $("#kb-wrap").innerHTML = keyboard()
  $("#push-wrap").innerHTML = pushBanner()
  $("#status-wrap").innerHTML = statusBar()
  // The app content sits below the status bar.
  $$("#app > .layer, #L-profiles > .layer").forEach((l) => (l.style.top = "34px"))
  $("#sheet-wrap").style.top = "0"

  // Captions
  $("#captions").innerHTML = CHAPTERS.map((c, i) => `
    <div class="cap" id="cap-${i}">
      <div class="cap-ep mono" id="cap-ep-${i}"><b>${c.ep}</b> &nbsp;·&nbsp; ${c.name}</div>
      <div class="anton" style="margin-top:18px">
        ${c.lines.map((l, j) => `<span class="cap-line"><span id="cap-l${i}-${j}" class="cap-inner ${j === c.lines.length - 1 ? "accent" : ""}">${l}</span></span>`).join("")}
      </div>
    </div>`).join("")
  $("#bigwords").innerHTML = CHAPTERS.map((c, i) => `<div class="bigword anton" id="bw-${i}">${c.word}</div>`).join("")
  $("#palettes").innerHTML = ["Rose", "Ink", "Moss", "Ember"].map((p) => `<span data-pal="${p}">${p}</span>`).join("") + `<span id="pal-mode" style="margin-left:auto;color:rgba(249,246,244,.5)">Light</span>`

  // Episode row: one tile per chapter, like the app icon's grid
  $("#eprow").innerHTML = CHAPTERS.map((_, i) => `<div class="eptile" id="et-${i}" style="left:${540 - (8 * 34 + 7 * 12) / 2 + i * 46}px"></div>`).join("")

  // Intro / end card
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
    <div id="i-sub" class="mono" style="position:absolute;left:0;right:0;top:1262px;text-align:center;font-size:26px;letter-spacing:.16em;text-transform:uppercase;color:rgba(249,246,244,.6)">Season 1 &nbsp;·&nbsp; 8 episodes &nbsp;·&nbsp; 30 seconds</div>
    <div id="end-cta" style="position:absolute;left:0;right:0;top:1300px;text-align:center">
      <div class="mono" style="display:inline-block;padding:26px 54px;border-radius:999px;background:#818455;color:#f9f6f4;font-size:28px;letter-spacing:.14em;text-transform:uppercase;box-shadow:0 10px 30px rgba(101,105,55,.4)">Free on Android &amp; web</div>
      <div class="mono" style="margin-top:34px;font-size:30px;letter-spacing:.08em;color:rgba(249,246,244,.75)">rerun-diary.vercel.app</div>
    </div>`

  // Wipe grid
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

/* ── Interactions: taps and drags the finger performs ── */
const ACTIONS = [
  { type: "tap", t: T.start, sel: "#w-start" },
  { type: "drag", t0: T.railDrag[0], t1: T.railDrag[1], sel: "#r-next-1", by: [-240, 6] },
  { type: "tap", t: T.trackTap, sel: "#r-next-3-track" },
  { type: "drag", t0: T.discScroll[0], t1: T.discScroll[1], at: [250, 690], by: [-14, -330] },
  { type: "tap", t: T.friendTap, sel: "#r-friends-0" },
  { type: "tap", t: T.star, sel: "#s-star-5" },
  { type: "tap", t: T.like, sel: "#s-like" },
  { type: "drag", t0: T.detScroll[0], t1: T.detScroll[1], at: [270, 700], by: [-10, -340] },
  { type: "tap", t: T.logs[0], sel: "#ep-4-log" },
  { type: "tap", t: T.logs[1], sel: "#ep-5-log" },
  { type: "tap", t: T.logs[2], sel: "#ep-6-log" },
  { type: "tap", t: T.reviewTap, sel: "#ep-6-review" },
  { type: "tap", t: T.rvStar, sel: "#rv-star-5" },
  { type: "tap", t: T.focus, sel: "#rv-text", hideAfter: true },
  { type: "tap", t: T.post, sel: "#rv-post" },
  { type: "tap", t: T.back, sel: "#s-back" },
  { type: "tap", t: T.actTap, sel: "#nav-activity" },
  { type: "tap", t: T.followTap, sel: "#a-tab-following" },
  { type: "tap", t: T.libTap, sel: "#nav-library" },
  { type: "drag", t0: T.libScroll[0], t1: T.libScroll[1], at: [230, 690], by: [-8, -230] },
  { type: "tap", t: T.avatarTap, sel: "#l-avatar" },
  { type: "tap", t: T.profileTap, sel: "#pm-profile" },
  { type: "tap", t: T.themeTap, sel: "#p0-theme", hideAfter: true },
]
const TAPS = ACTIONS.filter((a) => a.type === "tap")

/* ── Measured layout (filled in by measure()) ── */
const M = { scroll: {}, pts: {} }
let measuring = false

const rectIn = (el) => {
  const s = $("#screen").getBoundingClientRect()
  const r = el.getBoundingClientRect()
  return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2, w: r.width, h: r.height }
}

/* ── Scroll positions over time ── */
// Finger-driven drag, then a momentum glide to rest.
const momentum = (t, [t0, t1, t2], from, mid, to) => {
  if (t <= t0) return from
  if (t <= t1) return lerp(from, mid, prog(t, t0, t1, ease.inOut))
  return lerp(mid, to, prog(t, t1, t2, ease.out))
}
const railX = (t) => momentum(t, T.railDrag, 0, 240, 300)
const DRAG_SHARE = 0.82
const discY = (t) => momentum(t, T.discScroll, 0, M.scroll.disc * DRAG_SHARE, M.scroll.disc)
const detY = (t) => momentum(t, T.detScroll, 0, M.scroll.det * DRAG_SHARE, M.scroll.det)
const libY = (t) => momentum(t, T.libScroll, 0, 230, 280)

/* ── Screen states ── */
const navActive = (t) => (t < T.actTap ? "discover" : t < T.libTap ? "activity" : t < T.profileTap ? "library" : "none")
let lastNav = null
const setNav = (active) => {
  if (active === lastNav) return
  lastNav = active
  for (const id of ["discover", "library", "activity", "people"]) {
    const tab = $(`#nav-${id}`)
    const on = id === active
    tab.className = `relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5 ${on ? "text-rose-deep" : "text-muted"}`
    const ico = tab.querySelector(".nav-ico")
    ico.className = `nav-ico flex h-9 w-9 items-center justify-center rounded-xl ${on ? "bg-card shadow-[0_2px_8px_rgba(169,110,123,0.14)]" : "bg-transparent"}`
    ico.innerHTML = ICON[id](on)
  }
}

const fmt = (n) => Math.round(n).toLocaleString("en-US")

const applyApp = (t) => {
  /* Welcome */
  const w0 = T.welcome
  const welcomeOut = prog(t, T.toDiscover, T.toDiscover + 0.4, ease.expo)
  css($("#L-welcome"), { transform: `translateX(${-30 * welcomeOut}%)`, display: t < T.toDiscover + 0.45 ? "" : "none" })
  const lp = pop(t, w0, 0.52)
  css($("#w-logo"), { transform: `scale(${lerp(0.6, 1, lp)}) rotate(${lerp(-8, 0, clamp(lp))}deg)`, opacity: clamp(lp * 2) })
  for (let i = 0; i < 5; i++) {
    const on = t >= w0 + 0.2 + i * 0.075
    css($(`#w-l${i}`), { maxWidth: on ? "1em" : "0", opacity: on ? 1 : 0 })
  }
  const caretT = t - (w0 + 0.12)
  css($("#w-caret"), { opacity: caretT < 0 || caretT > 1.1 ? 0 : Math.floor(caretT / 0.26) % 2 ? 0.2 : 1 })
  for (let i = 0; i < 3; i++) $(`#w-h${i}`).style.transform = `translateY(${120 * (1 - prog(t, w0 + 0.62 + i * 0.065, w0 + 1.1 + i * 0.065, ease.expo))}%)`
  for (let i = 0; i < 3; i++) {
    const p = prog(t, w0 + 0.85 + i * 0.05, w0 + 1.2 + i * 0.05, ease.expo)
    css($(`#w-f${i}`), { opacity: p, transform: `translateY(${8 * (1 - p)}px)` })
  }
  const ap = prog(t, w0 + 0.7, w0 + 1.15, ease.expo)
  css($("#w-actions"), { opacity: ap, transform: `translateY(${24 * (1 - ap)}px)` })

  /* Discover */
  const dIn = prog(t, T.toDiscover, T.toDiscover + 0.4, ease.expo)
  const onDiscover = t >= T.toDiscover && t < T.actTap + 0.25
  css($("#L-discover"), { display: onDiscover ? "" : "none", transform: `translateX(${100 * (1 - dIn)}%)` })
  $("#d-scroll").scrollTop = discY(t)
  $("#r-next").scrollLeft = railX(t)
  const tracked = t >= T.trackTap
  const tb = $("#r-next-3-track")
  tb.className = `absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full text-sm leading-none shadow-sm ${tracked ? "bg-olive text-cream" : "bg-bg/90 text-rose-deep"}`
  tb.textContent = tracked ? "✓" : "+"
  tb.style.transform = tracked ? `scale(${lerp(0.6, 1, pop(t, T.trackTap, 0.35))})` : ""

  /* Show detail */
  const detIn = prog(t, T.toDetail, T.toDetail + 0.4, ease.expo)
  const detOut = prog(t, T.back + 0.05, T.back + 0.38, ease.inOut)
  const onDetail = t >= T.toDetail && t < T.back + 0.4
  css($("#L-detail"), { display: onDetail ? "" : "none", transform: `translateX(${20 * (1 - detIn) + 100 * detOut}%)`, opacity: Math.min(1, detIn * 1.4) })
  $("#s-scroll").scrollTop = detY(t)

  for (let v = 1; v <= 5; v++) {
    const at = T.star + (v - 1) * 0.05
    const filled = t >= at
    const star = $(`#s-star-${v}`)
    star.className = `inline-block leading-none ${filled ? "text-rose-deep" : "text-rule"}`
    star.style.transform = filled ? `scale(${lerp(1.5, 1, prog(t, at, at + 0.3, ease.back))})` : ""
  }
  css($("#s-rating-num"), { opacity: prog(t, T.star + 0.25, T.star + 0.4) })

  const liked = t >= T.like
  const lf = prog(t, T.like, T.like + 0.3, ease.expo)
  css($("#s-like-fill"), { opacity: liked ? 1 : 0, transform: `scale(${liked ? lerp(0.3, 1, lf) : 0.3})` })
  $("#s-like-label").textContent = liked ? "♥ Liked" : "♥ Like"
  $("#s-like-label").style.color = liked ? "var(--cream)" : ""

  // Episodes: S1E3 was the latest logged; the finger logs 4, 5 and 6.
  const logged = 3 + T.logs.filter((lt) => t >= lt).length
  for (let n = 1; n <= 8; n++) {
    const watched = n <= logged
    const logT = T.logs[n - 4]
    const reviewed = n === 6 && t >= T.post
    show($(`#ep-${n}-check`), watched)
    $(`#ep-${n}-check`).style.transform = watched && logT ? `scale(${pop(t, logT, 0.38)})` : ""
    show($(`#ep-${n}-watched`), watched)
    show($(`#ep-${n}-reviewed`), reviewed)
    show($(`#ep-${n}-log`), !watched)
    show($(`#ep-${n}-undo`), n === logged)
    show($(`#ep-${n}-review`), !reviewed)
    show($(`#ep-${n}-reviewstar`), reviewed)
  }
  // Progress bar eases toward each new episode count (3 → 6 of 24).
  let width = 12.5
  T.logs.forEach((lt, i) => { width += (100 / 24) * prog(t, lt, lt + 0.45, ease.expo) })
  $("#s-progress").style.width = `${width}%`
  $("#s-progress-label").textContent = `S1E${logged}`

  /* Review sheet */
  const sIn = prog(t, T.sheetIn, T.sheetIn + 0.4, ease.expo)
  const sOut = prog(t, T.sheetOut, T.sheetOut + 0.3, ease.inOut)
  const onSheet = t >= T.sheetIn && t < T.sheetOut + 0.32
  show($("#rv"), onSheet)
  const kbUp = prog(t, T.kbUp, T.kbUp + 0.3, ease.expo) * (1 - prog(t, T.kbDown, T.kbDown + 0.25, ease.inOut))
  const kbH = M.kbH || 260
  css($("#rv-backdrop"), { opacity: sIn * (1 - sOut) })
  $("#rv-panel").style.transform = `translateY(calc(${100 * (1 - sIn) + 100 * sOut}% - ${kbUp * (kbH - 26)}px))`
  for (let v = 1; v <= 5; v++) {
    const at = T.rvStar + (v - 1) * 0.05
    const star = $(`#rv-star-${v}`)
    star.className = `inline-block leading-none ${t >= at ? "text-rose-deep" : "text-rule"}`
    star.style.transform = t >= at ? `scale(${lerp(1.5, 1, prog(t, at, at + 0.3, ease.back))})` : ""
  }
  css($("#rv-rating-num"), { opacity: prog(t, T.rvStar + 0.25, T.rvStar + 0.4) })
  const typed = clamp(Math.floor((t - T.typeStart) / T.typeStep) + 1, 0, REVIEW_TEXT.length)
  $("#rv-typed").textContent = REVIEW_TEXT.slice(0, typed)
  show($("#rv-placeholder"), typed === 0)
  const focused = t >= T.focus && t < T.post
  css($("#rv-caret"), { opacity: focused && (typed < REVIEW_TEXT.length && t > T.typeStart ? 1 : Math.floor((t - T.focus) / 0.5) % 2 === 0 ? 1 : 0) ? 1 : 0 })
  $("#rv-text").style.borderColor = focused ? "color-mix(in srgb, var(--rose) 40%, transparent)" : ""
  $("#rv-text").style.boxShadow = focused ? "0 0 0 3px rgba(206,143,158,0.15)" : ""

  /* Keyboard */
  css($("#kb"), { transform: `translateY(${100 * (1 - kbUp)}%)`, display: kbUp > 0 ? "" : "none" })
  const keyIdx = Math.floor((t - T.typeStart) / T.typeStep)
  const inKey = (t - T.typeStart) % T.typeStep < 0.04
  const hitKey = keyIdx >= 0 && keyIdx < REVIEW_TEXT.length && inKey ? REVIEW_TEXT[keyIdx].toLowerCase() : null
  $$("#kb .kb-key").forEach((k) => k.classList.toggle("hit", k.id === `kb-${hitKey}`))

  /* Activity */
  const onActivity = t >= T.actTap && t < T.libTap + 0.25
  css($("#L-activity"), { display: onActivity ? "" : "none", opacity: prog(t, T.actTap + 0.03, T.actTap + 0.25), zIndex: 2 })
  const fp = prog(t, T.followTap, T.followTap + 0.3, ease.expo)
  const youTab = $("#a-tab-you"), folTab = $("#a-tab-following")
  css($("#a-pill"), { left: `${lerp(youTab.offsetLeft, folTab.offsetLeft, fp)}px`, width: `${youTab.offsetWidth}px` })
  youTab.style.color = fp < 0.5 ? "var(--rose-deep)" : "var(--muted)"
  folTab.style.color = fp >= 0.5 ? "var(--rose-deep)" : "var(--muted)"
  css($("#a-you"), { opacity: 1 - prog(t, T.followTap, T.followTap + 0.15) })
  show($("#a-following"), t >= T.followTap)
  css($("#a-following"), { opacity: prog(t, T.followTap + 0.05, T.followTap + 0.2) })
  for (let i = 0; i < FRIENDS.length; i++) {
    const p = prog(t, T.followTap + 0.06 + i * 0.06, T.followTap + 0.45 + i * 0.06, ease.expo)
    css($(`#fl-${i}`), { opacity: p, transform: `translateX(${-12 * (1 - p)}px)` })
  }
  const newCard = prog(t, T.actTap + 0.1, T.actTap + 0.5, ease.expo)
  css($("#a-new"), { transform: `translateX(${-12 * (1 - newCard)}px)`, opacity: newCard })
  $$("[data-bell-dot]").forEach((d) => (d.style.opacity = t >= T.pushIn + 0.05 && t < T.profileTap ? 1 : 0))

  /* Library */
  const onLibrary = t >= T.libTap && t < T.profileTap + 0.3
  css($("#L-library"), { display: onLibrary ? "" : "none", opacity: prog(t, T.libTap + 0.03, T.libTap + 0.25), zIndex: 3 })
  $("#l-scroll").scrollTop = libY(t)
  ;[4, 27, 1284].forEach((v, i) => {
    const p = prog(t, T.libTap + 0.1 + i * 0.04, T.libTap + 0.95, ease.out)
    $(`#l-stat-${i}`).textContent = fmt(v * p)
    const box = prog(t, T.libTap + 0.04 + i * 0.04, T.libTap + 0.3 + i * 0.04, ease.expo)
    css($(`#l-stat-${i}-box`), { transform: `scale(${lerp(0.96, 1, box)})`, opacity: box })
  })
  for (let i = 0; i < 6; i++) {
    const p = prog(t, T.libTap + 0.08 + i * 0.04, T.libTap + 0.38 + i * 0.04, ease.expo)
    css($(`#l-card-${i}`), { transform: `scale(${lerp(0.96, 1, p)})`, opacity: p })
  }
  const menuOn = t >= T.avatarTap + 0.04 && t < T.profileTap + 0.08
  css($("#pm"), { display: menuOn ? "" : "none", opacity: prog(t, T.avatarTap + 0.04, T.avatarTap + 0.2) })

  /* Profile + theme / palette reveals */
  const pIn = prog(t, T.profileTap + 0.05, T.profileTap + 0.3)
  PROFILE_SKINS.forEach((skin, i) => {
    const layer = $(`#L-p${i}`)
    if (i === 0) {
      css(layer, { display: t >= T.profileTap ? "" : "none", opacity: pIn, zIndex: 4 })
      return
    }
    const r0 = T.reveals[i - 1]
    const rp = prog(t, r0, r0 + 0.5, ease.inOut)
    const o = skin.origin === "toggle" ? M.pts.toggle || [300, 80] : skin.origin
    css(layer, { display: t >= r0 ? "" : "none", zIndex: 4 + i, clipPath: `circle(${rp * 1000}px at ${o[0]}px ${o[1] - 34}px)` })
  })
  const topLeft = $$("[data-top]")
  topLeft.forEach((el) => {
    const i = +el.dataset.top
    const p = prog(t, T.profileTap + 0.12 + i * 0.04, T.profileTap + 0.4 + i * 0.04, ease.expo)
    el.style.transform = `scale(${lerp(0.96, 1, p)})`
  })

  setNav(navActive(t))
  css($("#nav"), { display: t >= T.toDiscover && t < T.profileTap + 0.3 ? "" : "none", transform: `translateX(${100 * (1 - dIn)}%)`, zIndex: 20 })
  // Status bar follows the theme on screen.
  const skin = currentSkin(t)
  $("#statusbar").style.color = PROFILE_SKINS[skin].cls === "dark" && t >= T.reveals[0] + 0.15 ? "#f2e8ea" : "#3b2c30"

  /* Phone alert */
  const pushP = prog(t, T.pushIn, T.pushIn + 0.4, ease.expo) * (1 - prog(t, T.pushOut, T.pushOut + 0.3, ease.inOut))
  css($("#push"), { display: pushP > 0 ? "" : "none", transform: `translateY(${-130 * (1 - pushP)}%)` })

  /* Press states on whatever the finger is touching */
  for (const a of TAPS) {
    const el = $(a.sel)
    const d = pressDepth(t, a.t)
    el.style.scale = d > 0 ? String(1 - 0.04 * d) : ""
  }
}

const currentSkin = (t) => {
  let s = 0
  T.reveals.forEach((r, i) => { if (t >= r + 0.25) s = i + 1 })
  return s
}

const pressDepth = (t, at) => {
  if (t < at - 0.07 || t > at + 0.2) return 0
  if (t < at) return prog(t, at - 0.07, at, ease.out)
  return 1 - prog(t, at + 0.06, at + 0.2, ease.inOut)
}

/* ── Finger ── */
const fingerPath = []
const buildFingerPath = () => {
  for (const a of ACTIONS) {
    if (a.type === "tap") {
      const p = M.pts[a.sel]
      fingerPath.push({ a, start: a.t - 0.1, end: a.t + 0.2, from: p, to: p })
    } else {
      const from = a.sel ? M.pts[a.sel] : a.at
      fingerPath.push({ a, start: a.t0 - 0.06, end: a.t1 + 0.08, from, to: [from[0] + a.by[0], from[1] + a.by[1]], drag: true })
    }
  }
}

// Where the finger is, how visible, and how pressed, at time t.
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
      const enters = !prev || prev.a.hideAfter || cur.start - prev.end > 1.4
      if (!enters) {
        const mp = prog(t, Math.max(prev.end, cur.start - 0.45), cur.start, ease.inOut)
        return { x: lerp(prev.to[0], cur.from[0], mp), y: lerp(prev.to[1], cur.from[1], mp), vis: 1, down: approachDown }
      }
      // Lift off after the previous action, then come back in for this one.
      const moveStart = cur.start - 0.5
      if (prev && t < moveStart) {
        const out = prog(t, prev.end + (prev.a.hideAfter ? 0 : 0.3), prev.end + (prev.a.hideAfter ? 0.25 : 0.55))
        return { x: prev.to[0] + 30 * out, y: prev.to[1] + 60 * out, vis: 1 - out, down: 0 }
      }
      const mp = prog(t, moveStart, cur.start, ease.out)
      return { x: cur.from[0] + 70 * (1 - mp), y: cur.from[1] + 150 * (1 - mp), vis: prog(t, moveStart, moveStart + 0.25), down: approachDown }
    }
  }
  const last = P[P.length - 1]
  const out = prog(t, last.end, last.end + 0.25)
  return { x: last.to[0] + 30 * out, y: last.to[1] + 60 * out, vis: 1 - out, down: 0 }
}

const finger = (t) => {
  const f = $("#finger")
  const { x, y, vis, down } = fingerState(t)
  const scale = lerp(1, 0.84, down) * lerp(1.2, 1, vis)
  css(f, {
    opacity: vis,
    transform: `translate(${x + 12}px, ${y + 12}px) scale(${scale})`,
    background: `radial-gradient(circle at 50% 45%, rgba(249,246,244,${0.5 + 0.3 * down}), rgba(249,246,244,${0.2 + 0.2 * down}) 70%)`,
  })
  const rip = $("#ripples")
  if (!rip.children.length) rip.innerHTML = TAPS.map(() => `<div class="ripple"></div>`).join("")
  TAPS.forEach((a, i) => {
    const r = rip.children[i]
    const p = (t - a.t) / 0.5
    if (p < 0 || p > 1) { r.style.opacity = 0; return }
    const [px, py] = M.pts[a.sel]
    css(r, { opacity: 0.75 * (1 - ease.out(p)), transform: `translate(${px + 12}px, ${py + 12}px) scale(${lerp(1, 4.2, ease.expo(p))})` })
  })
}

/* ── Camera ── */
const CAM = () => [
  // t, scale, x, y   (x/y: stage px offset of the phone)
  [0, 0.9, 0, 260],
  [T.wipeCut, 0.94, 0, 70],
  [T.wipeCut + 1.2, 1, 0, 0],
  [T.start - 0.3, 1, 0, 0],
  [T.start + 0.4, 1, 0, 0],
  [T.toDetail + 0.6, 1, 0, 0],
  [T.star - 0.4, 1.3, ...M.focus.rating],
  [T.like + 0.25, 1.3, ...M.focus.rating],
  [T.detScroll[0] + 0.3, 1, 0, 0],
  [T.logs[0] - 0.35, 1.22, ...M.focus.episodes],
  [T.logs[2] + 0.3, 1.22, ...M.focus.episodes],
  [T.reviewTap + 0.4, 1, 0, 0],
  [T.focus + 0.1, 1, 0, 0],
  [T.typeStart + 0.2, 1.24, ...M.focus.review],
  [T.kbDown - 0.1, 1.24, ...M.focus.review],
  [T.post, 1, 0, 0],
  [T.pushIn - 0.2, 1, 0, 0],
  [T.pushIn + 0.4, 1.2, ...M.focus.push],
  [T.pushOut + 0.1, 1.2, ...M.focus.push],
  [T.libTap, 1, 0, 0],
  [T.reveals[0], 1, 0, 0],
  [T.reveals[3] + 0.6, 0.96, 0, 30],
  [APP_END, 0.9, 0, 120],
  [DURATION, 0.9, 0, 120],
]
let camKeys = null
const camera = (t) => {
  let k = camKeys.length - 2
  for (let i = 0; i < camKeys.length - 1; i++) if (t < camKeys[i + 1][0]) { k = i; break }
  const [t0, s0, x0, y0] = camKeys[k]
  const [t1, s1, x1, y1] = camKeys[k + 1]
  const p = ease.inOut(clamp((t - t0) / (t1 - t0)))
  return { s: lerp(s0, s1, p), x: lerp(x0, x1, p), y: lerp(y0, y1, p) }
}

const PHONE_SCALE = 1.55
const PHONE_CX = 540, PHONE_CY = 1100
// The phone is laid out at the largest size the camera reaches and only ever scaled down,
// so text stays sharp under the 3D tilt.
const MAX_ZOOM = 1.3
const LAYOUT_ZOOM = PHONE_SCALE * MAX_ZOOM

const applyCamera = (t) => {
  const phone = $("#phone"), rig = $("#rig")
  if (measuring) {
    phone.style.zoom = 1
    css(rig, { transform: "none", left: "207px", top: "434px" })
    $("#scrim").style.opacity = 0
    return
  }
  const c = camera(t)
  const ry = 5 * Math.sin(t * 0.55 + 0.6) * (1 / c.s)
  const rx = 3 * Math.sin(t * 0.42) * (1 / c.s)
  phone.style.zoom = LAYOUT_ZOOM
  css(rig, {
    left: `${PHONE_CX}px`,
    top: `${PHONE_CY}px`,
    transform: `translate(${c.x}px, ${c.y}px) scale(${(PHONE_SCALE * c.s) / LAYOUT_ZOOM}) rotateX(${rx}deg) rotateY(${ry}deg)`,
  })
  $("#sheen").style.transform = `translateX(${ry * 14}px)`
  $("#scrim").style.opacity = clamp((c.s - 1) / 0.15)
  $("#glow").style.transform = `translate(${c.x * 0.3}px, ${c.y * 0.3}px) scale(${0.9 + 0.1 * c.s})`
}

// Offset so a point on the screen (screen px) lands at a stage target when zoomed.
const focusOffset = (pt, zoom, target = [540, 1180]) => {
  const s = PHONE_SCALE * zoom
  const dx = (pt[0] + 12 - 207) * s
  const dy = (pt[1] + 12 - 434) * s
  return [Math.round(target[0] - PHONE_CX - dx), Math.round(target[1] - PHONE_CY - dy)]
}

/* ── Stage: captions, intro, wipes, end card ── */
const chapterAt = (t) => {
  let c = -1
  CHAPTERS.forEach((ch, i) => { if (t >= ch.t) c = i })
  return t >= APP_END ? -1 : c
}

const applyStage = (t) => {
  // Captions
  CHAPTERS.forEach((ch, i) => {
    const next = i < CHAPTERS.length - 1 ? CHAPTERS[i + 1].t : APP_END
    const visible = t >= ch.t - 0.05 && t < next + 0.35
    $(`#cap-${i}`).style.display = visible ? "" : "none"
    if (!visible) return
    const outP = prog(t, next - 0.02, next + 0.3, ease.in)
    const epIn = prog(t, ch.t, ch.t + 0.4, ease.expo)
    css($(`#cap-ep-${i}`), { opacity: epIn * (1 - outP), transform: `translateY(${14 * (1 - epIn) - 14 * outP}px)` })
    ch.lines.forEach((_, j) => {
      const inP = prog(t, ch.t + 0.04 + j * 0.08, ch.t + 0.7 + j * 0.08, ease.expo)
      const o = prog(t, next - 0.02 + j * 0.04, next + 0.28 + j * 0.04, ease.in)
      $(`#cap-l${i}-${j}`).style.transform = `translateY(${110 * (1 - inP) - 110 * o}%)`
    })
    // Big outlined word drifting behind the phone
    const bw = $(`#bw-${i}`)
    const fade = Math.min(prog(t, ch.t, ch.t + 0.5), 1 - prog(t, next - 0.1, next + 0.3))
    css(bw, { opacity: fade, transform: `translate(calc(-50% + ${lerp(120, -120, clamp((t - ch.t) / (next - ch.t + 0.4)))}px), -50%)` })
  })
  CHAPTERS.forEach((ch, i) => { if (t < ch.t - 0.05 || t >= (CHAPTERS[i + 1]?.t ?? APP_END) + 0.35) $(`#bw-${i}`).style.opacity = 0 })
  // Accent follows the palette in the last chapter
  const skin = currentSkin(t)
  document.documentElement.style.setProperty("--accent", SKIN_ACCENT[t >= T.reveals[0] ? skin : 0])

  // Palette names under the "Make it yours" caption
  const palOn = prog(t, T.reveals[0] - 0.2, T.reveals[0] + 0.2) * (1 - prog(t, APP_END - 0.1, APP_END + 0.2))
  css($("#palettes"), { opacity: palOn, transform: `translateY(${10 * (1 - palOn)}px)` })
  $$("#palettes [data-pal]").forEach((el) => {
    const on = el.dataset.pal === PROFILE_SKINS[skin].label
    css(el, { opacity: on ? 1 : 0.3, color: on ? SKIN_ACCENT[skin] : "#f9f6f4" })
  })
  $("#pal-mode").textContent = PROFILE_SKINS[skin].cls === "dark" ? "Dark" : "Light"

  // Episode tiles along the bottom
  const ch = chapterAt(t)
  const rowOn = prog(t, T.wipeCut, T.wipeCut + 0.4) * (1 - prog(t, APP_END - 0.2, APP_END))
  const zoomed = clamp((camera(t).s - 1) / 0.12)
  $("#eprow").style.opacity = rowOn * (1 - zoomed)
  CHAPTERS.forEach((c, i) => {
    const el = $(`#et-${i}`)
    const state = i < ch ? "o" : i === ch ? "r" : "d"
    el.style.background = TILE_COLOR[state]
    el.style.transform = i === ch ? `scale(${lerp(1.35, 1, prog(t, c.t, c.t + 0.4, ease.back))})` : ""
  })

  // Intro / end card
  const intro = $("#intro")
  const isIntro = t < T.wipeCut
  const isEnd = t >= T.wipe2Cut
  intro.style.display = isIntro || isEnd ? "" : "none"
  $("#camera").style.visibility = isIntro || isEnd ? "hidden" : ""
  ;["#bigwords", "#captions", "#glow"].forEach((s) => ($(s).style.visibility = isIntro || isEnd ? "hidden" : ""))
  if (isIntro || isEnd) {
    const base = isIntro ? 0 : T.wipe2Cut + 0.05
    const tl = t - base
    LOGO_TILES.forEach((k, i) => {
      const at = isIntro ? 0.25 + i * 0.125 : 0.05 + i * 0.05
      const el = $(`#lt-${i}`)
      const p = pop(tl, at, 0.45)
      let color = TILE_COLOR[k]
      if (isIntro && k === "r") color = tl < 1.5 ? TILE_COLOR.o : TILE_COLOR.r
      if (isEnd && i === 8) color = t >= T.endTile ? TILE_COLOR.o : TILE_COLOR.d
      const bump = isEnd && i === 8 ? 1 + 0.25 * Math.sin(Math.PI * clamp((t - T.endTile) / 0.35)) : isIntro && k === "r" ? 1 + 0.22 * Math.sin(Math.PI * clamp((tl - 1.5) / 0.35)) : 1
      css(el, { transform: `scale(${p * bump}) rotate(${lerp(-10, 0, clamp(p))}deg)`, opacity: clamp(p * 3), background: color })
    })
    const grid = $("#logo-grid")
    css(grid, { transform: isIntro ? "" : "translateY(-60px) scale(.8)" })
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

  // Tile wipes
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
window.seek = (t) => {
  applyApp(t)
  applyCamera(t)
  if (!measuring) {
    finger(t)
    applyStage(t)
  }
}

const measure = () => {
  measuring = true
  M.scroll.disc = 0
  M.scroll.det = 0
  // Scroll targets: bring the friends rail and episodes 3–8 into view.
  window.seek(T.discScroll[0])
  M.scroll.disc = $("#r-friends").parentElement.offsetTop - 210
  window.seek(T.detScroll[0])
  M.scroll.det = $("#ep-3").offsetTop - 250
  // The finger drags most of the distance; momentum carries the rest.
  ACTIONS.find((a) => a.t0 === T.discScroll[0]).by[1] = -M.scroll.disc * DRAG_SHARE
  ACTIONS.find((a) => a.t0 === T.detScroll[0]).by[1] = -M.scroll.det * DRAG_SHARE
  window.seek(T.kbUp + 0.5)
  M.kbH = $("#kb").offsetHeight
  window.seek(T.avatarTap)
  const av = rectIn($("#l-avatar"))
  $("#pm").style.top = `${av.y + av.h / 2 + 8}px`
  for (const a of ACTIONS) {
    if (!a.sel) continue
    window.seek((a.t ?? a.t0) - 0.001)
    const r = rectIn($(a.sel))
    M.pts[a.sel] = [r.x, r.y]
  }
  window.seek(T.star)
  const star3 = rectIn($("#s-star-3"))
  window.seek(T.logs[1])
  const ep5 = rectIn($("#ep-5"))
  window.seek(T.typeStart + 1)
  const txt = rectIn($("#rv-text"))
  window.seek(T.pushIn + 0.5)
  const push = rectIn($("#push"))
  window.seek(T.themeTap)
  const tg = rectIn($("#p0-theme"))
  M.pts.toggle = [tg.x, tg.y]
  M.focus = {
    rating: focusOffset([star3.x + 60, star3.y + 40], 1.3, [540, 1060]),
    episodes: focusOffset([ep5.x, ep5.y], 1.22, [540, 1120]),
    review: focusOffset([txt.x, txt.y + 40], 1.24, [540, 1100]),
    push: focusOffset([push.x, push.y + 120], 1.2, [540, 820]),
  }
  measuring = false
  camKeys = CAM()
  buildFingerPath()
}

// Sound cues for the soundtrack script.
const sfx = () => {
  const list = []
  for (const a of ACTIONS) {
    if (a.type === "tap") list.push({ t: a.t, type: "tap" })
    else list.push({ t: a.t0, type: "swipe", dur: a.t1 - a.t0 })
  }
  T.logs.forEach((t) => list.push({ t: t + 0.02, type: "log" }))
  for (let i = 0; i < REVIEW_TEXT.length; i++) list.push({ t: T.typeStart + i * T.typeStep, type: "key" })
  list.push({ t: T.wipeIn, type: "whoosh" }, { t: T.wipe2In, type: "whoosh" })
  list.push({ t: T.pushIn, type: "chime" })
  T.reveals.forEach((t) => list.push({ t, type: "reveal" }))
  list.push({ t: T.star, type: "sparkle" }, { t: T.rvStar, type: "sparkle" })
  list.push({ t: T.endTile, type: "bell" })
  LOGO_TILES.forEach((_, i) => list.push({ t: 0.25 + i * 0.125, type: "tile", i }))
  for (let i = 0; i < 5; i++) list.push({ t: 1.5 + i * 0.1, type: "key" })
  return list.sort((a, b) => a.t - b.t)
}

window.ready = (async () => {
  makeGrain()
  build()
  await document.fonts.ready
  await Promise.all([...document.images].map((im) => (im.complete ? 0 : new Promise((r) => (im.onload = im.onerror = r)))))
  measure()
  window.SFX = sfx()
  window.DURATION = DURATION
  window.seek(0)
  return true
})()
