// Demo catalog. The shows are made up so the promo needs no TMDB artwork; each poster is
// the app's own placeholder gradient (.poster-t*) with a drawn motif on top.

const SHOWS = {
  lowtide: { title: "Low Tide", genre: "Drama", year: 2025, theme: "t12", art: "waves", network: "Harbor", seasons: 3, eps: 24 },
  nightdesk: { title: "The Night Desk", genre: "Crime", year: 2024, theme: "t1", art: "windows" },
  orchard: { title: "Orchard", genre: "Drama", year: 2023, theme: "t8", art: "trees" },
  static: { title: "Static Bloom", genre: "Sci-Fi", year: 2026, theme: "t7", art: "rings" },
  glass: { title: "Glasshouse", genre: "Mystery", year: 2025, theme: "t3", art: "glass" },
  shift: { title: "Second Shift", genre: "Comedy", year: 2024, theme: "t11", art: "clock" },
  moons: { title: "Paper Moons", genre: "Romance", year: 2022, theme: "t9", art: "moons" },
  north: { title: "North of Nowhere", genre: "Drama", year: 2026, theme: "t5", art: "peaks" },
  velvet: { title: "Velvet Hour", genre: "Drama", year: 2021, theme: "t10", art: "curtain" },
  copper: { title: "Copper Lane", genre: "Crime", year: 2025, theme: "t4", art: "road" },
  under: { title: "The Understudy", genre: "Comedy", year: 2023, theme: "t6", art: "spot" },
  wild: { title: "Wildgrass", genre: "Mystery", year: 2024, theme: "t2", art: "grass" },
}

const EPISODES = [
  "Slack Water",
  "The Pier at Night",
  "Undertow",
  "Salt",
  "What the Gulls Saw",
  "Spring Tide",
  "Breakwater",
  "Low Tide",
]

const REVIEW_TEXT = "That ending. I need a minute."

const ME = { name: "Alex Kim", initials: "AK", username: "alexwatches", bio: "Sunday night is TV night" }

const FRIENDS = [
  { name: "Maya Ortiz", initials: "MO", username: "mayawatches", icon: "▶", show: "nightdesk", detail: "S2E8", date: "12m ago" },
  { name: "Jun Park", initials: "JP", username: "junp", icon: "★", show: "static", detail: "S1E10 · Best finale of the year, easily.", date: "1h ago" },
  { name: "Theo Banks", initials: "TB", username: "theob", icon: "+", show: "orchard", detail: "Added to watchlist", date: "3h ago" },
  { name: "Priya Nair", initials: "PN", username: "priyan", icon: "♥", show: "moons", detail: "Added to liked shows", date: "Yesterday" },
]

let artSeq = 0
const C = "#f9f6f4"

// Motifs are drawn in a 200x300 poster box.
const MOTIFS = {
  waves: () => `
    <circle cx="132" cy="92" r="40" fill="${C}" opacity=".5"/>
    ${[168, 192, 216, 240, 264].map((y, i) => `<path d="M-10 ${y} Q 25 ${y - 14} 60 ${y} T 130 ${y} T 210 ${y}" fill="none" stroke="${C}" stroke-width="${5 - i * 0.6}" opacity="${0.5 - i * 0.07}"/>`).join("")}`,
  windows: () => {
    let s = ""
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 5; c++) {
        const lit = (r * 5 + c) % 7 === 3 || (r * 5 + c) % 11 === 1
        s += `<rect x="${28 + c * 30}" y="${40 + r * 30}" width="18" height="20" rx="2" fill="${lit ? "#f2cecd" : C}" opacity="${lit ? 0.85 : 0.12}"/>`
      }
    return s
  },
  trees: () => `
    ${[[52, 120, 34], [106, 96, 42], [158, 128, 30]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C}" opacity=".3"/><rect x="${x - 3}" y="${y + r - 6}" width="6" height="${200 - y - r}" fill="${C}" opacity=".35"/>`).join("")}
    <rect x="0" y="198" width="200" height="3" fill="${C}" opacity=".4"/>
    ${[[60, 108], [96, 84], [120, 110], [150, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#f2cecd" opacity=".9"/>`).join("")}`,
  rings: () => [18, 34, 50, 66, 82, 98].map((r, i) => `<circle cx="100" cy="128" r="${r}" fill="none" stroke="${C}" stroke-width="${i % 2 ? 2 : 5}" opacity="${0.55 - i * 0.07}"/>`).join("") + `<circle cx="100" cy="128" r="8" fill="#f2cecd"/>`,
  glass: () => `
    <path d="M30 210 L100 70 L170 210 Z" fill="${C}" opacity=".12" stroke="${C}" stroke-width="3" stroke-opacity=".55"/>
    ${[58, 79, 100, 121, 142].map((x) => `<line x1="${x}" y1="${210 - (x < 100 ? (x - 30) * 2 : (170 - x) * 2)}" x2="${x}" y2="210" stroke="${C}" stroke-width="2" opacity=".4"/>`).join("")}
    <circle cx="100" cy="150" r="10" fill="#f2cecd" opacity=".85"/>`,
  clock: () => `
    <circle cx="100" cy="120" r="62" fill="none" stroke="${C}" stroke-width="6" opacity=".5"/>
    ${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<line x1="${100 + Math.sin(a) * 50}" y1="${120 - Math.cos(a) * 50}" x2="${100 + Math.sin(a) * 56}" y2="${120 - Math.cos(a) * 56}" stroke="${C}" stroke-width="3" opacity=".5"/>` }).join("")}
    <line x1="100" y1="120" x2="100" y2="80" stroke="${C}" stroke-width="6" stroke-linecap="round" opacity=".8"/>
    <line x1="100" y1="120" x2="132" y2="138" stroke="#f2cecd" stroke-width="5" stroke-linecap="round"/>`,
  moons: () => {
    const id = `m${artSeq++}`
    return `<defs><mask id="${id}"><rect width="200" height="300" fill="#fff"/>${[[70, 90, 30], [140, 140, 22], [84, 196, 18]].map(([x, y, r]) => `<circle cx="${x + r * 0.45}" cy="${y - r * 0.2}" r="${r}" fill="#000"/>`).join("")}</mask></defs>
      <g mask="url(#${id})">${[[70, 90, 30], [140, 140, 22], [84, 196, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C}" opacity=".75"/>`).join("")}</g>`
  },
  peaks: () => `
    <polyline points="-10,220 40,140 80,190 120,110 170,180 210,150" fill="none" stroke="${C}" stroke-width="4" opacity=".55"/>
    <polyline points="-10,250 50,190 95,230 140,170 210,230" fill="none" stroke="${C}" stroke-width="3" opacity=".3"/>
    <circle cx="150" cy="70" r="14" fill="#f2cecd" opacity=".85"/>`,
  curtain: () => `
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${i * 34 - 4} 0 Q ${i * 34 + 14} 140 ${i * 34 - 4} 300" fill="none" stroke="${C}" stroke-width="10" opacity="${0.1 + (i % 2) * 0.12}"/>`).join("")}
    <path d="M40 300 L40 150 A60 60 0 0 1 160 150 L160 300" fill="none" stroke="${C}" stroke-width="4" opacity=".6"/>`,
  road: () => `
    <path d="M100 90 L20 300 M100 90 L180 300" stroke="${C}" stroke-width="3" opacity=".5"/>
    ${[110, 140, 180, 230, 290].map((y, i) => `<rect x="${98 - i}" y="${y}" width="${4 + i * 2}" height="${8 + i * 6}" fill="${C}" opacity=".7"/>`).join("")}
    ${[30, 52, 74].map((y, i) => `<rect x="${24 + i * 8}" y="${y + 40}" width="${36 - i * 6}" height="${70 - i * 14}" fill="${C}" opacity=".14"/><rect x="${140 - i * 8}" y="${y + 40}" width="${36 - i * 6}" height="${70 - i * 14}" fill="${C}" opacity=".14"/>`).join("")}`,
  spot: () => `
    <polygon points="96,0 104,0 170,230 30,230" fill="${C}" opacity=".16"/>
    <ellipse cx="100" cy="232" rx="70" ry="12" fill="${C}" opacity=".35"/>
    <circle cx="100" cy="176" r="14" fill="#f2cecd" opacity=".9"/>
    <rect x="90" y="190" width="20" height="40" rx="8" fill="#f2cecd" opacity=".9"/>`,
  grass: () => Array.from({ length: 22 }, (_, i) => {
    const x = 6 + i * 9
    const h = 70 + ((i * 37) % 80)
    return `<path d="M${x} 300 Q ${x + 8} ${300 - h * 0.6} ${x + ((i % 3) - 1) * 18} ${300 - h}" fill="none" stroke="${C}" stroke-width="2.5" opacity="${0.25 + (i % 4) * 0.1}"/>`
  }).join("") + `<circle cx="60" cy="80" r="16" fill="#f2cecd" opacity=".8"/>`,
}

const posterArt = (key, slice = false) =>
  `<svg class="poster-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid ${slice ? "slice" : "meet"}" aria-hidden="true">${MOTIFS[SHOWS[key].art]()}</svg>`

// A poster box: gradient theme + motif + film grain.
const poster = (key, cls = "", slice = true) =>
  `<div class="relative overflow-hidden poster-${SHOWS[key].theme} ${cls}">${posterArt(key, slice)}<div class="grain" style="opacity:.35"></div></div>`
