// Markup for each Rerun screen, lifted from the app's components (same Tailwind classes),
// with the app's responsive clamp() sizes fixed to what they resolve to on a 390px phone.

const MONO = "font-[family-name:var(--font-space-mono)]"
const ANTON = "font-[family-name:var(--font-anton)]"

const ICON = {
  discover: (a) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>`,
  library: (a) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="7" height="16" rx="1.5" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}"/><rect x="14" y="4" width="7" height="16" rx="1.5" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}"/></svg>`,
  activity: (a) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h10M4 18h14" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}" stroke-linecap="round"/></svg>`,
  people: (a) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}"/><path d="M3.5 19c0-2.8 2.5-5 5.5-5s5.5 2.2 5.5 5" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}" stroke-linecap="round"/><circle cx="17" cy="9" r="2.4" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}"/><path d="M14.2 19c.4-2 2-3.5 4.3-3.5 1.2 0 2.3.4 3 .1" stroke="currentColor" stroke-width="${a ? 2.2 : 1.6}" stroke-linecap="round"/></svg>`,
  plus: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 9a6 6 0 0 1 12 0c0 4.5 1.5 6.5 2 7H4c.5-.5 2-2.5 2-7z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 19.5a2.2 2.2 0 0 0 4 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/><path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8"/><path d="M20 20l-3-3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  heart: (filled) => `<svg width="15" height="15" viewBox="0 0 24 24"><path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
}

const avatar = (initials, size = "sm", extra = "") => {
  const sizes = { sm: "h-9 w-9 text-[11px] border", md: "h-12 w-12 text-sm border-[1.5px]", lg: "h-20 w-20 text-2xl border-2" }
  return `<div class="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-rose bg-panel ${ANTON} text-rose-deep shadow-[0_4px_16px_rgba(169,110,123,0.12)] ring-1 ring-rose/10 ${sizes[size]} ${extra}">${initials}</div>`
}

const stars = (rating, size = "sm", idPrefix = "") =>
  `<div class="flex gap-0.5 ${size === "md" ? "text-base" : "text-xs"}">${[1, 2, 3, 4, 5]
    .map((v) => `<span ${idPrefix ? `id="${idPrefix}${v}"` : ""} class="inline-block leading-none ${rating >= v ? "text-rose-deep" : "text-rule"}">★</span>`)
    .join("")}</div>`

const logo = (size = "sm") =>
  `<div class="flex items-center gap-2 ${ANTON} ${size === "sm" ? "text-lg" : "text-[22px]"} tracking-wide text-ink"><img src="assets/logo.png" width="${size === "sm" ? 24 : 32}" height="${size === "sm" ? 24 : 32}" class="shrink-0" alt="">RERUN</div>`

const headerActions = (id) => `
  <div class="flex shrink-0 items-center gap-1.5">
    <div class="relative flex h-9 w-9 items-center justify-center rounded-full text-ink">${ICON.bell}<span data-bell-dot class="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-bg bg-rose-deep" style="opacity:0"></span></div>
    <div id="${id}-theme" class="flex h-9 w-9 items-center justify-center rounded-full text-ink">${ICON.moon}</div>
    <div id="${id}-avatar" class="relative rounded-full">${avatar(ME.initials)}</div>
  </div>`

const mainHeader = (id, title, subtitle, search) => `
  <header class="sticky top-0 z-30 border-b border-rule header-blur">
    <div class="px-4 py-3.5">${logo("sm")}</div>
    <div class="relative z-20 flex items-start justify-between gap-3 px-4 pb-4">
      <div class="min-w-0 flex-1">
        <h1 class="${ANTON} text-[27px] leading-none tracking-wide text-ink">${title}</h1>
        <p class="mt-2 text-[13px] leading-snug text-muted">${subtitle}</p>
      </div>
      ${headerActions(id)}
    </div>
    ${search ? `<div class="relative z-10 px-4 pb-4"><div class="relative">${ICON.search}<div class="w-full rounded-[20px] border border-transparent bg-panel py-2.5 pl-10 pr-4 text-[13px] text-muted">${search}</div></div></div>` : ""}
  </header>`

const footer = (text) =>
  `<footer class="border-t border-rule px-4 py-5 text-center ${MONO} text-[10.5px] uppercase tracking-wider text-muted">${text}</footer>`

// PosterCard (discover / library variants)
const posterCard = (key, { id = "", meta, variant = "discover", tracked = false, liked = false, watched = false, progress } = {}) => {
  const s = SHOWS[key]
  const trackBtn = variant === "discover"
    ? `<div ${id ? `id="${id}-track"` : ""} class="absolute right-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full text-sm leading-none shadow-sm ${tracked ? "bg-olive text-cream" : "bg-bg/90 text-rose-deep"}">${tracked ? "✓" : "+"}</div>`
    : `<div class="absolute right-2 top-2 z-10 flex gap-1.5">
        ${liked ? `<span class="flex h-6 w-6 items-center justify-center rounded-full bg-rose-deep text-[11px] text-cream">♥</span>` : ""}
        ${watched ? `<span class="flex h-6 w-6 items-center justify-center rounded-full bg-olive-deep text-[11px] text-cream">✓</span>` : ""}
        ${tracked ? `<span class="flex h-6 w-6 items-center justify-center rounded-full bg-olive text-[11px] text-cream">+</span>` : ""}
      </div>`
  return `
  <article ${id ? `id="${id}"` : ""} class="group relative aspect-[2/3] overflow-hidden rounded-md">
    ${poster(key, "h-full w-full rounded-md")}
    <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgba(59,44,48,0.8)] via-[rgba(59,44,48,0.1)] to-transparent"></div>
    ${trackBtn}
    <div class="absolute bottom-0 left-0 right-0 z-[1] p-2.5">
      <h3 class="${ANTON} text-sm leading-tight text-cream">${s.title}</h3>
      <p class="mt-0.5 ${MONO} text-[8.5px] uppercase tracking-wider text-cream/75">${meta ?? `${s.genre} · ${s.year}`}</p>
    </div>
    ${progress !== undefined ? `<div class="absolute bottom-0 left-0 right-0 z-[2] h-[3px] bg-bg/25"><div class="h-full bg-rose-deep" style="width:${progress}%"></div></div>` : ""}
  </article>`
}

const rail = (id, title, subtitle, items) => `
  <section class="pb-5">
    <div class="px-5">
      <h2 class="${ANTON} text-lg tracking-wide text-ink">${title}</h2>
      <p class="mt-0.5 ${MONO} text-[10px] uppercase tracking-wider text-muted">${subtitle}</p>
    </div>
    <ul id="${id}" class="rail mt-3 flex gap-3 overflow-x-auto px-5 pb-1">
      ${items.map(([key, meta, opts = {}], i) => `<li class="w-[128px] shrink-0">${posterCard(key, { id: `${id}-${i}`, meta, ...opts })}</li>`).join("")}
    </ul>
  </section>`

const pills = (options, active, variant = "olive", extra = "") => {
  const activeCls = variant === "olive"
    ? "border-olive bg-olive text-cream shadow-[0_2px_8px_rgba(101,105,55,0.25)]"
    : "border-rose-deep bg-card text-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.2)]"
  return `<div class="relative overflow-hidden ${extra}"><div class="flex w-max min-w-full gap-2 px-5 py-3.5">
    ${options.map(([label, count, dropdown]) => `<div class="flex shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 py-2 ${MONO} text-[11px] uppercase tracking-wider ${label === active ? activeCls : "border-rule text-muted"}"><span>${label}</span>${count !== undefined ? `<span class="min-w-[1.125rem] rounded-full px-1.5 py-px text-[9px] leading-tight tracking-normal ${label === active ? "bg-rose-deep/15 text-rose-deep" : "bg-rule/60 text-muted"}">${count}</span>` : ""}${dropdown ? `<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}</div>`).join("")}
  </div><div class="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-bg via-bg/80 to-transparent"></div></div>`
}

const statusBar = () => `
  <div id="statusbar" class="absolute left-0 right-0 top-0 z-[60] flex h-[34px] items-center justify-between px-7 pt-1 text-[13px] font-semibold text-ink">
    <span>21:04</span>
    <div class="flex items-center gap-1.5">
      <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 0.6 4.2a10.5 10.5 0 0 1 14.8 0Z" fill="currentColor"/></svg>
      <svg width="15" height="12" viewBox="0 0 15 12"><path d="M1 11h2V8H1zM5 11h2V6H5zM9 11h2V3.5H9zM13 11h2V1h-2z" fill="currentColor"/></svg>
      <svg width="24" height="12" viewBox="0 0 24 12"><rect x=".5" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="14" height="8" rx="1.6" fill="currentColor"/><rect x="21.5" y="4" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".5"/></svg>
    </div>
  </div>
  <div class="absolute left-1/2 top-[11px] z-[61] h-[13px] w-[13px] -translate-x-1/2 rounded-full bg-[#0b0809] shadow-[inset_0_0_0_2px_#1d1719]"></div>`

/* ── Welcome ── */
const welcomeScreen = () => `
  <div class="flex h-full min-h-0 flex-col overflow-hidden">
    <div class="flex min-h-0 flex-1 flex-col px-6 pb-6 pt-10">
      <div class="shrink-0">
        <div class="flex items-center gap-2 ${ANTON} text-[22px] tracking-wide text-ink">
          <img id="w-logo" src="assets/logo.png" width="32" height="32" class="shrink-0" alt="">
          <span class="flex items-center">${"RERUN".split("").map((l, i) => `<span id="w-l${i}" class="welcome-type-letter">${l}</span>`).join("")}<span id="w-caret" class="welcome-type-caret"></span></span>
        </div>
      </div>
      <div class="my-auto pt-8">
        <h1 class="${ANTON} text-[33px] leading-[1.05] tracking-[-0.02em] text-ink">
          ${["Your TV", "diary starts", "here."].map((line, i) => `<span class="welcome-line"><span id="w-h${i}" class="welcome-line-inner ${i === 2 ? "text-rose-deep" : ""}">${line}</span></span>`).join("")}
        </h1>
        <ul class="mt-8">
          ${[["Log every episode", "Track what you watch, season by season"], ["Rate & review", "Share your take on the shows you love"], ["Discover new series", "Browse the catalog and build your watchlist"]].map(([t, d], i) => `<li id="w-f${i}" class="border-t border-rule py-3.5 ${i === 2 ? "border-b" : ""}"><p class="text-[15px] font-medium text-ink">${t}</p><p class="mt-0.5 text-[13px] text-muted">${d}</p></li>`).join("")}
        </ul>
      </div>
    </div>
    <div id="w-actions" class="shrink-0 border-t border-rule px-6 py-6 pb-8">
      <div id="w-start" class="w-full rounded-full bg-ink py-3.5 text-center ${MONO} text-[12px] uppercase tracking-wider text-bg shadow-[0_4px_16px_rgba(59,44,48,0.25)]">Get started</div>
      <div class="mt-3 w-full rounded-full py-3 text-center text-[13px] text-muted">Already have an account? <span class="font-medium text-rose-deep">Log in</span></div>
    </div>
  </div>`

/* ── Discover ── */
const discoverScreen = () => `
  <div id="d-scroll" class="scroller">
    ${mainHeader("d", "Discover", "Every show in the catalog — tap to log, like, or add to watchlist", "Search the catalog...")}
    ${pills([["All"], ["Year", undefined, true], ["Drama"], ["Comedy"], ["Sci-Fi"], ["Crime"], ["Horror"]], "All")}
    <div class="pt-1">
      ${rail("r-next", "For your next watch", "Based on your ratings and favourite genres", [["glass", "You rated Low Tide"], ["north", "You like Drama"], ["static", "You rated Orchard"], ["under", "You like Comedy"], ["wild", "You like Mystery"]])}
      ${rail("r-friends", "What your friends are watching", "From people you follow", [["lowtide", "Maya + 2 others"], ["nightdesk", "Maya"], ["static", "Jun"], ["orchard", "Theo + 1 other"]])}
      ${rail("r-top", "Top rated on Rerun", "Highest rated by Rerun users", [["velvet", "★ 4.8 · 212 ratings"], ["moons", "★ 4.7 · 158 ratings"], ["copper", "★ 4.6 · 97 ratings"], ["shift", "★ 4.5 · 301 ratings"]])}
      <h2 class="px-5 pb-3 ${ANTON} text-lg tracking-wide text-ink">Trending now</h2>
    </div>
    <div class="grid grid-cols-2 gap-3 px-5 pb-24">
      ${["copper", "shift", "wild", "velvet"].map((k) => posterCard(k)).join("")}
    </div>
  </div>`

/* ── Show detail (Low Tide) ── */
const episodeRow = (n) => `
  <div id="ep-${n}" class="flex items-center gap-3 border-b border-rule py-3">
    <div class="relative shrink-0">
      ${poster("lowtide", "h-12 w-[72px] rounded")}
      <span id="ep-${n}-check" class="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-olive-deep text-[9px] text-cream">✓</span>
    </div>
    <div class="min-w-0 flex-1">
      <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">S1E${n}<span id="ep-${n}-watched"> · Watched</span><span id="ep-${n}-reviewed"> · Reviewed</span></p>
      <p class="truncate text-sm text-ink">${EPISODES[n - 1]}</p>
    </div>
    <div id="ep-${n}-review" class="shrink-0 rounded-full border border-rule px-2.5 py-1.5 ${MONO} text-[10px] uppercase tracking-wider text-muted">Review</div>
    <div id="ep-${n}-reviewstar" class="shrink-0 rounded-full bg-rose/15 px-2.5 py-1.5 ${MONO} text-[10px] uppercase tracking-wider text-rose-deep">★</div>
    <div id="ep-${n}-log" class="shrink-0 rounded-full bg-olive px-3 py-1.5 ${MONO} text-[10px] uppercase tracking-wider text-cream">Log</div>
    <div id="ep-${n}-undo" class="shrink-0 rounded-full border border-rule px-3 py-1.5 ${MONO} text-[10px] uppercase tracking-wider text-muted">Undo</div>
  </div>`

const detailScreen = () => `
  <div id="s-scroll" class="scroller">
    <header class="sticky top-0 z-10 border-b border-rule header-blur">
      <div class="flex items-center gap-3 px-4 py-3">
        <div id="s-back" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink">${ICON.back}</div>
        <div class="min-w-0 flex-1">
          <h1 class="truncate ${ANTON} text-lg tracking-wide text-ink">Low Tide</h1>
          <p class="truncate text-xs text-muted">Drama · 2025</p>
        </div>
      </div>
    </header>
    <div class="relative mx-4 mt-4 aspect-[16/9] overflow-hidden rounded-xl bg-panel shadow-[0_8px_24px_rgba(59,44,48,0.12)]">
      <div class="absolute inset-0 poster-t12"><svg class="poster-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice">${MOTIFS.waves()}</svg><div class="grain" style="opacity:.35"></div></div>
      <div class="absolute inset-0 bg-gradient-to-t from-[rgba(59,44,48,0.85)] via-[rgba(59,44,48,0.2)] to-transparent"></div>
      <div class="absolute bottom-4 left-4 right-4">
        <p class="${MONO} text-[10px] uppercase tracking-wider text-cream/75">Harbor · 3 seasons · 24 eps</p>
        <h2 class="mt-1 ${ANTON} text-[22px] tracking-wide text-cream">Low Tide</h2>
      </div>
    </div>
    <div id="s-rating" class="flex items-center justify-between gap-4 px-4 py-4">
      <div>
        <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">Your rating</p>
        <div class="mt-1 flex items-center gap-2">${stars(0, "md", "s-star-")}<span id="s-rating-num" class="text-sm font-medium text-ink">5</span></div>
      </div>
      <div class="text-right">
        <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">TMDB avg</p>
        <div class="mt-1 flex items-center justify-end gap-2">${stars(4, "md")}<span class="text-sm font-medium text-ink">4.4</span></div>
      </div>
    </div>
    <div class="mx-4 mb-4 flex items-center justify-between gap-3 rounded-xl bg-panel/40 px-4 py-3">
      <div class="min-w-0">
        <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">On Rerun</p>
        <p class="mt-0.5 text-[13px] text-ink/80">1,204 people track this show</p>
      </div>
      <div class="shrink-0 text-right">
        <div class="flex items-center justify-end gap-2">${stars(4.5)}<span class="text-sm font-medium text-ink">4.6</span></div>
        <p class="mt-0.5 ${MONO} text-[9px] uppercase tracking-wider text-muted">386 ratings</p>
      </div>
    </div>
    <div class="flex gap-2 px-4 pb-4">
      <div id="s-like" class="relative flex flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-rule py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-muted">
        <span id="s-like-fill" class="absolute inset-0 rounded-full bg-rose-deep shadow-[0_2px_8px_rgba(169,110,123,0.3)]"></span>
        <span id="s-like-label" class="relative">♥ Like</span>
      </div>
      <div class="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-rule py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-muted">+ Watchlist</div>
      <div class="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-ink py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-bg shadow-[0_2px_8px_rgba(59,44,48,0.2)]">Log ep</div>
    </div>
    <div class="mx-4 mb-4 rounded-xl bg-panel/60 px-4 py-3">
      <div class="flex items-center justify-between">
        <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">Progress</p>
        <div class="flex items-center gap-3">
          <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">Undo last</p>
          <p id="s-progress-label" class="${MONO} text-[10px] uppercase tracking-wider text-rose-deep">S1E3</p>
        </div>
      </div>
      <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-rule"><div id="s-progress" class="h-full rounded-full bg-rose-deep" style="width:12.5%"></div></div>
    </div>
    <section class="px-4 pb-4">
      <h3 class="${ANTON} text-lg tracking-wide text-ink">Synopsis</h3>
      <p class="mt-2 text-[13px] leading-relaxed text-muted">When the sea pulls back further than anyone remembers, a harbour town finds what it has been hiding for thirty years.</p>
      <p class="mt-2 ${MONO} text-[10px] uppercase tracking-wider text-muted">Created by Ines Calder</p>
    </section>
    <section class="border-t border-rule py-4">
      <div class="px-4">
        <h3 class="${ANTON} text-lg tracking-wide text-ink">Episodes</h3>
        <p class="mt-1 ${MONO} text-[10px] uppercase tracking-wider text-muted">8 episodes · Season 1</p>
      </div>
      <div class="mt-3">${pills([["S1"], ["S2"], ["S3"]], "S1", "rose", "")}</div>
      <div class="mt-2 px-4">${[1, 2, 3, 4, 5, 6, 7, 8].map(episodeRow).join("")}</div>
    </section>
    <div class="h-40"></div>
  </div>`

/* ── Sheets ── */
const reviewSheet = () => `
  <div id="rv" class="absolute inset-0 z-30 flex flex-col justify-end">
    <div id="rv-backdrop" class="absolute inset-0 bg-ink/40"></div>
    <div id="rv-panel" class="relative w-full overflow-hidden rounded-t-2xl bg-bg shadow-[0_-8px_32px_rgba(59,44,48,0.12)]">
      <div class="flex justify-center pt-3"><div class="sheet-handle"></div></div>
      <div class="flex items-center justify-between border-b border-rule px-4 pb-4 pt-1">
        <h2 class="truncate pr-4 ${ANTON} text-xl tracking-wide text-ink">Review S1E6</h2>
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted">✕</div>
      </div>
      <div class="px-4 py-4">
        <p class="${MONO} text-[10px] uppercase tracking-wider text-muted">Your rating</p>
        <div class="mt-2 flex items-center gap-2">${stars(0, "md", "rv-star-")}<span id="rv-rating-num" class="text-sm font-medium text-ink">5</span></div>
        <p class="mt-5 block ${MONO} text-[10px] uppercase tracking-wider text-muted">Your thoughts</p>
        <div id="rv-text" class="mt-2 h-[118px] w-full rounded-xl border border-rule bg-panel/30 px-3 py-2.5 text-[13px] leading-relaxed text-ink">
          <span id="rv-placeholder" class="text-muted/60">What did you think of this episode?</span><span id="rv-typed"></span><span id="rv-caret" class="ml-px inline-block h-[15px] w-[1.5px] translate-y-[3px] bg-rose-deep"></span>
        </div>
      </div>
      <div class="flex gap-2 border-t border-rule px-4 py-4 pb-6">
        <div id="rv-post" class="flex-1 rounded-full bg-ink py-2.5 text-center ${MONO} text-[11px] uppercase tracking-wider text-bg shadow-[0_2px_8px_rgba(59,44,48,0.2)]">Post review</div>
      </div>
    </div>
  </div>`

const KB_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"]
const keyboard = () => `
  <div id="kb" class="absolute bottom-0 left-0 right-0 z-40 bg-[#efe5e7] px-1 pb-7 pt-2">
    <div class="mb-2 flex items-center justify-around px-6 ${MONO} text-[11px] uppercase tracking-wider text-muted"><span>the</span><span class="text-ink">that</span><span>this</span></div>
    ${KB_ROWS.map((row, r) => `<div class="mb-2 flex gap-[5px] ${r === 1 ? "px-[18px]" : ""}">
      ${r === 2 ? `<div class="kb-key mod" style="flex:1.5">⇧</div>` : ""}
      ${row.split("").map((k) => `<div id="kb-${k}" class="kb-key" style="flex:1">${k}</div>`).join("")}
      ${r === 2 ? `<div class="kb-key mod" style="flex:1.5">⌫</div>` : ""}
    </div>`).join("")}
    <div class="flex gap-[5px]">
      <div class="kb-key mod" style="flex:1.5">?123</div>
      <div id="kb-," class="kb-key mod" style="flex:1">,</div>
      <div id="kb- " class="kb-key" style="flex:5"></div>
      <div id="kb-." class="kb-key mod" style="flex:1">.</div>
      <div class="kb-key mod !bg-olive !text-cream" style="flex:1.5">⏎</div>
    </div>
  </div>`

/* ── Activity ── */
const activityCard = (icon, key, detail, date, id = "") => `
  <article ${id ? `id="${id}"` : ""} class="flex items-start gap-4 rounded-xl border border-rule bg-bg p-4">
    ${poster(key, "h-12 w-9 shrink-0 rounded")}
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2"><span class="text-sm text-rose-deep">${icon}</span><p class="truncate text-sm font-medium text-ink">${SHOWS[key].title}</p></div>
      <p class="mt-0.5 text-[13px] text-muted">${detail}</p>
      <p class="mt-1 ${MONO} text-[9px] uppercase tracking-wider text-muted">${date}</p>
    </div>
  </article>`

const socialCard = (f, i) => `
  <article id="fl-${i}" class="rounded-xl border border-rule bg-bg p-4">
    <div class="flex w-full items-center gap-2 text-left">
      ${avatar(f.initials)}
      <div class="min-w-0 flex-1"><p class="truncate text-sm font-medium text-ink">${f.name}</p><p class="truncate ${MONO} text-[9px] text-muted">@${f.username}</p></div>
    </div>
    <div class="mt-3 flex items-start gap-3">
      <span class="text-sm text-rose-deep">${f.icon}</span>
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-medium text-ink">${SHOWS[f.show].title}</p>
        <p class="mt-0.5 text-[13px] text-muted">${f.detail}</p>
        <p class="mt-1 ${MONO} text-[9px] uppercase tracking-wider text-muted">${f.date}</p>
      </div>
    </div>
  </article>`

const activityScreen = () => `
  <div class="scroller">
    ${mainHeader("a", "Activity", "Your logs and updates from people you follow")}
    <div class="px-4 pt-4">
      <div class="relative flex gap-2 rounded-full border border-rule bg-panel/40 p-1">
        <div id="a-pill" class="absolute bottom-1 top-1 rounded-full bg-bg shadow-sm"></div>
        <div id="a-tab-you" class="relative flex-1 rounded-full py-2 text-center ${MONO} text-[10px] uppercase tracking-wider">You</div>
        <div id="a-tab-following" class="relative flex-1 rounded-full py-2 text-center ${MONO} text-[10px] uppercase tracking-wider">Following</div>
      </div>
    </div>
    <div class="relative">
      <section id="a-you" class="px-4 pt-5 pb-4">
        <h2 class="${ANTON} text-lg tracking-wide text-ink">Recent</h2>
        <div class="mt-4 flex flex-col gap-3.5">
          ${activityCard("★", "lowtide", `S1E6 · ${REVIEW_TEXT}`, "Just now", "a-new")}
          ${activityCard("▶", "lowtide", "S1E6", "Just now")}
          ${activityCard("♥", "lowtide", "Added to liked shows", "Just now")}
          ${activityCard("+", "glass", "Added to watchlist", "Just now")}
        </div>
      </section>
      <section id="a-following" class="absolute left-0 right-0 top-0 px-4 pt-5 pb-4">
        <h2 class="${ANTON} text-lg tracking-wide text-ink">From people you follow</h2>
        <div class="mt-4 flex flex-col gap-3.5">${FRIENDS.map(socialCard).join("")}</div>
      </section>
    </div>
  </div>`

/* ── Library ── */
const libraryScreen = () => `
  <div id="l-scroll" class="scroller">
    ${mainHeader("l", "My Shows", "Everything tied to your account — watched, watching, and liked", "Search your shows...")}
    <div class="grid grid-cols-3 gap-3 px-4 pt-2 pb-4">
      ${[["l-stat-0", "In Rotation"], ["l-stat-1", "Completed"], ["l-stat-2", "Episodes"]].map(([id, label]) => `
        <div id="${id}-box" class="rounded-xl border border-rule bg-panel/30 px-3 py-4 text-center">
          <p id="${id}" class="${ANTON} text-[23px] text-rose-deep">0</p>
          <p class="mt-0.5 ${MONO} text-[8.5px] uppercase tracking-widest text-muted">${label}</p>
        </div>`).join("")}
    </div>
    ${pills([["All", 38], ["Watching", 4], ["Done", 27], ["Liked", 15], ["Watchlist", 7]], "All", "rose", "border-t border-rule")}
    <div class="grid grid-cols-2 gap-3.5 px-5 pt-2 pb-24">
      ${[
        ["lowtide", { liked: true, progress: 25, meta: "S1E6 · Watching" }],
        ["nightdesk", { liked: true, watched: true, meta: "Completed" }],
        ["orchard", { progress: 62, meta: "S2E3 · Watching" }],
        ["glass", { tracked: true, meta: "Watchlist" }],
        ["velvet", { watched: true, liked: true, meta: "Completed" }],
        ["shift", { progress: 40, meta: "S1E4 · Watching" }],
      ].map(([k, o], i) => `<div id="l-card-${i}">${posterCard(k, { variant: "library", ...o })}</div>`).join("")}
    </div>
  </div>`

const profileMenu = () => `
  <div id="pm" class="absolute right-4 top-[104px] z-50 min-w-[168px] overflow-hidden rounded-xl border border-rule bg-bg py-1 shadow-[0_12px_40px_rgba(59,44,48,0.16)]">
    <div id="pm-profile" class="flex w-full items-center px-3.5 py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-ink">Profile</div>
    <div class="flex w-full items-center px-3.5 py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-ink">Settings</div>
    <div class="my-1 border-t border-rule"></div>
    <div class="flex w-full items-center px-3.5 py-2.5 ${MONO} text-[11px] uppercase tracking-wider text-rose-deep">Sign out</div>
  </div>`

/* ── Profile ── */
const profileScreen = (id) => `
  <div class="scroller">
    ${mainHeader(id, "Profile", "Your TV diary at a glance")}
    <div class="px-4 pt-4 pb-5">
      <div class="flex items-center gap-4">
        ${avatar(ME.initials, "lg")}
        <div class="grid min-w-0 flex-1 grid-cols-3 gap-px overflow-hidden rounded-xl border border-rule bg-rule">
          ${[["1,284", "Episodes"], ["46", "Reviews"], ["642", "Hours"]].map(([v, l]) => `<div class="bg-bg px-3 py-3.5 text-center"><p class="${ANTON} text-xl text-rose-deep">${v}</p><p class="mt-0.5 ${MONO} text-[9px] uppercase tracking-widest text-muted">${l}</p></div>`).join("")}
        </div>
      </div>
      <div class="mt-4">
        <div class="flex items-center gap-2">
          <h2 class="shrink-0 ${ANTON} text-[23px] tracking-wide text-ink">${ME.name}</h2>
          <p class="min-w-0 truncate text-[13px] text-muted">${ME.bio}</p>
        </div>
        <p class="mt-0.5 ${MONO} text-[11px] text-muted">@${ME.username}</p>
      </div>
      <div class="mt-2 flex items-center gap-1 text-[13px] text-muted"><span><span class="font-medium text-ink">128</span> followers</span><span>·</span><span><span class="font-medium text-ink">96</span> following</span></div>
    </div>
    <div class="flex flex-col gap-6 px-4 pb-2">
      <section class="border-t border-rule pt-6">
        <div class="flex items-center justify-between gap-3"><h3 class="${ANTON} text-lg tracking-wide text-ink">Favorite Genres</h3><span class="${MONO} text-[10px] uppercase tracking-wider text-rose-deep">Edit</span></div>
        <div class="mt-3 flex flex-wrap gap-2">${["Drama", "Mystery", "Sci-Fi"].map((g) => `<span class="rounded-full bg-olive-deep px-4 py-1.5 ${MONO} text-[11px] uppercase tracking-wider text-cream dark:bg-olive dark:text-bg">${g}</span>`).join("")}</div>
      </section>
      <section>
        <div class="flex items-center justify-between gap-3"><h3 class="${ANTON} text-lg tracking-wide text-ink">Top 4 Shows</h3><span class="${MONO} text-[10px] uppercase tracking-wider text-rose-deep">Edit</span></div>
        <div class="mt-4 grid grid-cols-4 gap-2.5">${["lowtide", "velvet", "nightdesk", "moons"].map((k, i) => `<div data-top="${i}" class="aspect-[2/3] overflow-hidden rounded">${poster(k, "h-full w-full rounded")}</div>`).join("")}</div>
      </section>
      <section>
        <div class="flex items-center justify-between gap-3"><h3 class="${ANTON} text-lg tracking-wide text-ink">Watchlist</h3><span class="${MONO} text-[10px] uppercase tracking-wider text-rose-deep">Edit</span></div>
        <div class="mt-4 grid grid-cols-4 gap-2.5">${["glass", "static", "north", "wild"].map((k) => `<div class="aspect-[2/3] overflow-hidden rounded">${poster(k, "h-full w-full rounded")}</div>`).join("")}</div>
      </section>
    </div>
  </div>`

/* ── Bottom nav ── */
const navTab = (id, label) => `
  <div id="nav-${id}" class="relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-1.5">
    <span class="nav-ico flex h-9 w-9 items-center justify-center rounded-xl"></span>
    <span class="max-w-full truncate ${MONO} text-[10px] uppercase tracking-wider">${label}</span>
  </div>`

const bottomNav = () => `
  <nav id="nav" class="absolute bottom-0 left-0 right-0 z-20 border-t border-rule header-blur pb-5">
    <div class="flex items-end px-1.5 pb-1 pt-1">
      ${navTab("discover", "Discover")}${navTab("library", "Shows")}
      <div class="flex w-[3.75rem] shrink-0 flex-col items-center justify-end pb-1">
        <div class="flex h-12 w-12 -translate-y-2 items-center justify-center rounded-full bg-olive text-cream shadow-[0_4px_14px_rgba(101,105,55,0.32)] ring-[3px] ring-bg">${ICON.plus}</div>
        <span class="mt-0.5 ${MONO} text-[10px] uppercase tracking-wider text-olive-deep">Log</span>
      </div>
      ${navTab("activity", "Activity")}${navTab("people", "People")}
    </div>
  </nav>`

/* ── Phone alert (Android heads-up) ── */
const pushBanner = () => `
  <div id="push" class="absolute left-2.5 right-2.5 top-2.5 z-[70] rounded-[22px] bg-[#fbf8f7]/95 p-3.5 shadow-[0_12px_32px_rgba(26,21,23,0.28)]">
    <div class="flex items-center gap-1.5 text-[11px] text-[#8f7680]"><img src="assets/logo.png" width="16" height="16" class="rounded" alt=""><span class="font-medium text-[#3b2c30]">Rerun</span><span>· now</span></div>
    <div class="mt-1.5 flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-[14px] font-semibold text-[#3b2c30]">New like</p>
        <p class="mt-0.5 text-[13px] leading-snug text-[#3b2c30]/80">Maya Ortiz liked your review of Low Tide S1E6</p>
      </div>
      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ce8f9e] bg-[#eacfd9] ${ANTON} text-[13px] text-[#a96e7b]">MO</div>
    </div>
  </div>`
