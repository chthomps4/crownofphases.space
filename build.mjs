import { createHash } from "node:crypto";
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  cpSync,
  rmSync,
} from "node:fs";
import { loadCatalog } from "./catalog.mjs";
const { poems, collections } = loadCatalog();
import { domain, facebook, instagram, graph, poemDescription } from "./search.mjs";
const poemList = (items) => items.map((p) => [p.title, poemUrl(p)]);
const poemUrl = (p) => "/poetry/" + p.slug + "/";
const sequenceUrl = (c) => "/collections/" + c.slug + "/";
const find = (slug) => poems.find((p) => p.slug === slug);
const sequence = (slug) => collections.find((c) => c.slug === slug);
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const e = escape;
const tags = (s) => JSON.stringify(s).replaceAll("<", "\\u003c");
const date = (s, short = false) =>
  new Date(s + "T12:00Z").toLocaleDateString("en-US", {
    month: short ? "short" : "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const initial = (p) =>
  p.lines
    .slice(0, p.lines.indexOf("") < 0 ? 3 : p.lines.indexOf(""))
    .join(" ")
    .slice(0, 155);
const nav = [
  ["Home", "/"],
  ["Poems", "/poetry/"],
  ["Collections", "/collections/"],
  ["After Hours", "/collections/after-hours/"],
  ["About", "/about/"],
];
const paths = {
  arrow: "M3 12h17m-6-6 6 6-6 6",
  back: "M21 12H4m6 6-6-6 6-6",
  external: "M5 19 19 5M6 5h13v13",
  instagram:
    "M8 2.5h8A5.5 5.5 0 0 1 21.5 8v8a5.5 5.5 0 0 1-5.5 5.5H8A5.5 5.5 0 0 1 2.5 16V8A5.5 5.5 0 0 1 8 2.5Zm8.3 9.5a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 0 1 8.6 0Zm1.2-5.5h.15",
  facebook:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 22V9.5C12 7 13.4 6 16 6m-7 6h6.5",
  bookmark: "M6 3h12v18l-6-4-6 4Z",
  shuffle:
    "M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-4m4-5c1-1.8 2-3 4-3h3m-3-3 3 3-3 3",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M2 6h20M2 12h20M2 18h20",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  share: "M5 11v10h14V11M12 15V2m-5 5 5-5 5 5",
  minus: "M4 12h16",
  plus: "M4 12h16M12 4v16",
  paint: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m0 0v20",
};
const icon = (k) =>
  `<svg class="icon i-${k}" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55"><path d="${paths[k]}"/></svg>`;
const mark = `<svg class="mark" aria-hidden="true" width="43" height="43" viewBox="0 0 48 48" fill="none" stroke="currentColor"><path d="M39 36A20 20 0 1 1 22 4a18 18 0 1 0 17 32Z" fill="currentColor" stroke="none"/><path d="m15 18 6 4.8L26 14l5 8.8 7-5.8-3 13H18zM18 33h17" stroke-width="1.35" stroke-linejoin="round"/><path d="M26 2q0 6-5 6 5 0 5 5 0-5 5-5-5 0-5-6Zm13 3q0 4-3 4 3 0 3 3 0-3 3-3-3 0-3-4Z" fill="currentColor" stroke="none"/></svg>`;
const phases = `<svg class="phases" viewBox="0 0 242 26" width="242" height="26" fill="currentColor" aria-hidden="true"><path d="M1 13h34m172 0h34" stroke="currentColor" stroke-width=".7"/><g transform="translate(121 13)"><circle r="9.2"/>${[1, -1].map((n) => `<g transform="scale(${n} 1)"><path d="M24-8a8 8 0 0 0 0 16 4 8 0 0 0 0-16"/><path d="M48-7a7 7 0 0 0 0 14 2.6 7 0 0 1 0-14"/><circle cx="70" r="5.4" fill="none" stroke="currentColor"/></g>`).join("")}</g></svg>`;
const brand = `<a class="brand" href="/" aria-label="Crown of Phases home">${mark}<span>Crown <i>of</i> Phases</span></a>`;
function header(active) {
  return `<a class="skip" href="#main">Skip to content</a><header class="top"><div class="wrap top-inner">${brand}
 <nav id="menu" aria-label="Main navigation">${nav.map(([title, url]) => `<a href="${url}"${title === active ? ' aria-current="page"' : ""}>${title}</a>`).join("")}</nav>
 <div class="top-actions"><a class="nav-search" href="/poetry/#find" aria-label="Search poems">${icon("search")}</a>
 <a class="saved" href="/saved/" aria-label="Saved poems" ${active === "Saved" ? 'aria-current="page"' : ""}>${icon("bookmark")}<span>Saved</span></a>
 <button id="nav-toggle" aria-expanded="false" aria-controls="menu" aria-label="Open menu">${icon("menu")}${icon("close")}</button></div></div></header>`;
}
const profiles = `<div class="profiles">
 <a href="${instagram}" rel="external" aria-label="Crown of Phases on Instagram">${icon("instagram")} Instagram</a>
 <a href="${facebook}" rel="external" aria-label="Crown of Phases on Facebook">${icon("facebook")} Facebook</a>
</div>`;
const whySpace = "/about/#why-space";
const footer = `<footer class="foot"><div class="wrap"><div>${brand}<p>Original poetry by <a href="/about/">Chad T.</a></p>${profiles}</div><nav aria-label="More from Crown of Phases"><a href="/poetry/">All poems</a><a href="/first-lines/">First lines</a><a href="/collections/">Collections</a><a href="/collections/after-hours/">After Hours</a><a href="/saved/">Saved poems</a></nav>
<nav aria-label="Elsewhere"><a href="/about/">About the poet</a><a href="${whySpace}">Why .space?</a><a href="/feed.xml">Poetry feed</a><a href="https://www.parallaxhearts.org/music/">Parallax Hearts music ${icon("external")}</a></nav>
<div class="legal">© Chad T. · All rights reserved.<a href="#top">Back to top ↑</a></div></div></footer>`;
// New deployments immediately load the current script and styles even
// when a browser still has cached assets from an older daily edition.
const version = (name) =>
  createHash("sha256")
    .update(readFileSync("assets/" + name))
    .digest("hex")
    .slice(0, 12);
const jsVersion = version("site.js"),
  cssVersion = version("site.css");
const pages = [];
const write = (name, body) => {
  const dest = "dist/" + name;
  mkdirSync(dest.slice(0, dest.lastIndexOf("/")), { recursive: true });
  writeFileSync(dest, body);
};
rmSync("dist", { recursive: true, force: true });
cpSync("assets", "dist/assets", { recursive: true });

function page(
  path,
  title,
  description,
  body,
  active = "",
  options = null,
  style = "",
) {
  const noindex = ["/saved/", "/404.html"].includes(path);
  if (!noindex) pages.push(domain + path);
  const full =
    path === "/"
      ? "Crown of Phases · Poetry by Chad T."
      : title + " · Crown of Phases";
  write(
    path === "/404.html" ? "404.html" : path.slice(1) + "index.html",
    `<!doctype html>
<html lang="en" id="top"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(full)}</title><meta name="description" content="${e(description)}">
<meta name="author" content="Chad T."><meta name="theme-color" content="#0b141c">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}${path === "/404.html" ? "" : `<link rel="canonical" href="${domain + path}">`}
<meta property="og:title" content="${e(full)}"><meta property="og:description" content="${e(description)}"><meta property="og:site_name" content="Crown of Phases">
<meta property="og:url" content="${domain + path}"><meta property="og:type" content="${options?.poem ? "article" : "website"}">
${
  path === "/"
    ? `<meta property="og:image" content="${domain}/assets/crown-of-phases.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Crown of Phases by Chad T. A golden crescent over a lake beside the poem Her Tone on parchment.">`
    : `<meta property="og:image" content="${domain}/assets/moonrise.webp"><meta property="og:image:alt" content="A golden crescent reflected on a mountain lake.">`
}
<meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${e(full)}"><meta name="twitter:description" content="${e(description)}">
<meta name="twitter:image" content="${domain}/assets/${path === "/" ? "crown-of-phases.jpg" : "moonrise.webp"}">
<link rel="author" href="/about/">
<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="Crown of Phases">
<link rel="icon" href="/assets/icon.png" sizes="512x512" type="image/png">
<link rel="icon" href="/assets/mark.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" href="/assets/icon.png">
<link rel="preload" href="/assets/cormorant.woff2" as="font" type="font/woff2" crossorigin>
${
  path !== "/404.html"
    ? `<link rel="preload" as="image" href="/assets/moonrise-mobile.webp" media="(max-width: 760px)" fetchpriority="high">
<link rel="preload" as="image" href="/assets/moonrise.webp" media="(width > 760px)" fetchpriority="high">`
    : ""
}
${path === "/" ? '<link rel="preload" href="/assets/cormorant-italic.woff2" as="font" type="font/woff2" crossorigin>' : ""}
<link rel="stylesheet" href="/assets/site.css?v=${cssVersion}">
<script defer src="/assets/site.js?v=${jsVersion}"></script>
${!noindex ? `<script type="application/ld+json">${tags(graph(path, title, description, options))}</script>` : ""}
</head><body class="${style}">${header(active)}<main id="main" tabindex="-1">${body}</main>${footer}<div id="toast" role="status" aria-live="polite"></div></body></html>`,
  );
}
function bookmark(p, word = false) {
  return `<button type="button" class="save needs-js" data-save="${p.slug}" aria-label="Save ${e(p.title)}" aria-pressed="false">${icon("bookmark")}${word ? "<span>Save</span>" : ""}</button>`;
}
function paper(p, small = false) {
  const parts = p.lines
    .map((s, i) => {
      let line = p.italics.includes(i) ? "<em>" + e(s) + "</em>" : e(s);
      if (i === 0) line = "<strong>" + line + "</strong>";
      return line;
    })
    .join("\n")
    .split("\n\n");
  const tag = small ? "h2" : "h1";
  return `<div class="paper"><div class="imprint">Crown of Phases</div><${tag}>${e(p.title)}</${tag}><div class="half" aria-hidden="true"><i></i></div>
 <div class="verse">${parts.map((s) => "<p>" + s + "</p>").join("")}</div><div class="signature">— Chad T.</div></div>`;
}
function card(p, context = "") {
  let n = p.lines.indexOf("");
  const lines = p.lines.slice(0, Math.min(n < 0 ? 3 : n, 3));
  return `<article class="card" data-id="${p.slug}"><div class="card-line"><time datetime="${p.date}">${date(p.date, true)}</time>${p.debut === "website" ? "<span>Site original</span>" : ""}${bookmark(p)}</div>
 <h3><a href="${poemUrl(p) + context}">${e(p.title)}</a></h3><p>${lines.map(e).join("<br>")}</p><span class="card-arrow" aria-hidden="true">${icon("arrow")}</span></article>`;
}
function collectionTile(c, i) {
  return `<a class="collection-tile" href="${sequenceUrl(c)}"><div class="small"><span class="moon m${i % 4}" aria-hidden="true"></span>${c.poems.length} poems</div><h3>${e(c.name)} ${icon("arrow")}</h3><p>${e(c.description)}</p></a>`;
}
const features = [
  "her-tone",
  "body-english",
  "at-the-quarry",
  "the-shallow-end",
  "somewhere-safe",
]
  .map(find)
  .filter(Boolean);
const home = `<section class="hero"><div class="wrap spread">
 <div class="hero-copy"><p class="byline">Poetry by <a href="/about/">Chad T.</a></p>
 <h1>Crown <em>of Phases</em></h1>
 ${phases}
 <div class="actions"><a class="btn" href="/poetry/">Explore poems ${icon("arrow")}</a><a class="random needs-js" href="/poetry/">${icon("shuffle")} Surprise me</a></div>
 </div>
 <div class="feature" aria-label="Featured poetry" role="region" aria-roledescription="carousel">
 <div class="leaves" aria-live="polite">${features.map((p, i) => `<a class="leaf" href="${poemUrl(p)}" ${i ? "hidden" : ""}><span class="visually-hidden">Read </span>${paper(p, true)}</a>`).join("")}</div>
 <div class="pager needs-js"><button type="button" data-slide="-1" aria-label="Previous featured poem">${icon("back")}</button><span><b id="current">01</b> <i></i> ${String(features.length).padStart(2, "0")}</span><button type="button" data-slide="1" aria-label="Next featured poem">${icon("arrow")}</button></div>
 </div>
 </div></section>
<div class="skyline"><div class="wrap">
 <a class="skyline-note" href="${whySpace}"><span>Why <i>.space</i>?</span> For the divine feminine, as vast as the night sky. ${icon("arrow")}</a>
 ${profiles}
</div></div>
<section class="wrap part new"><div class="section-top"><h2>Latest poems</h2><a href="/poetry/">All ${poems.length} poems ${icon("arrow")}</a></div>
<div class="grid">${poems
  .slice(0, 3)
  .map((p) => card(p))
  .join("")}</div></section>
<section class="ink-section"><div class="wrap"><div class="section-top"><h2>Read by collection</h2><a href="/collections/">All collections ${icon("arrow")}</a></div>
<div class="grid">${["the-courtesy", "what-women-know", "after-hours"].map(sequence).map(collectionTile).join("")}</div></div></section>
<section class="wrap part"><div class="section-top"><h2>Reader favorites</h2><a href="/about/">About Chad T. ${icon("arrow")}</a></div><div class="grid">${[
  "the-part-i-almost-missed",
  "the-people-who-change-the-light",
  "the-kind-of-closeness",
]
  .map(find)
  .map((p) => card(p))
  .join("")}</div></section>`;
page(
  "/",
  "Crown of Phases",
  "Crown of Phases is a collection of original poems by Chad T. about women’s lives, love, desire and loss. Find a favorite by its first line.",
  home,
  "Home",
  null,
  "home",
);

function intro(label, heading, description = "") {
  return `<header class="page-heading"><div class="wrap"><p class="byline">${e(label)}</p><h1>${e(heading)}</h1>${description ? `<p class="blurb">${e(description)}</p>` : ""}</div></header>`;
}
const topics = [...new Set(poems.flatMap((p) => p.themes))].sort((a, b) =>
  a.localeCompare(b, "en"),
);
const options = (rows) =>
  rows
    .map(([value, text]) => `<option value="${e(value)}">${e(text)}</option>`)
    .join("");
const order = [
  "the-courtesy",
  "what-women-know",
  "women-of-the-moon",
  "after-hours",
  "love-in-the-details",
  "same-weather",
  "in-their-absence",
];
const shelves = [
  ...order.map(sequence),
  ...collections.filter((c) => !order.includes(c.slug)),
];
for (const saved of [false, true]) {
  const body =
    intro(
      saved ? "On this device" : "Poetry by Chad T.",
      saved ? "Saved poems" : "All poems",
      saved ? "Your bookmarks stay in this browser." : "",
    ) +
    `<section class="wrap library" data-library="${saved ? "saved" : "all"}">
 ${saved ? "" : `<div class="archive-links"><a href="/first-lines/">Browse by first line ${icon("arrow")}</a><a href="/collections/">Read a collection ${icon("arrow")}</a></div>`}
 <form id="filters" class="needs-js" role="search" action="/poetry/">
 <label class="search">${icon("search")}<input name="q" type="search" id="find" placeholder="Search by title, word or line…" aria-label="Find a poem" autocomplete="off"></label>
 <label><span>Collection</span><select name="collection" aria-label="Collection"><option value="">All collections</option>${options(shelves.map((c) => [c.slug, c.name]))}</select></label>
 <label><span>Theme</span><select name="theme" aria-label="Theme"><option value="">All themes</option>${options(topics.map((t) => [t, t]))}</select></label>
 <label><span>Sort</span><select name="sort" aria-label="Sort poems"><option value="">Newest first</option><option value="title">Title A–Z</option><option value="oldest">Oldest first</option></select></label>
 </form>
 <div class="result-info needs-js"><span id="count" role="status"></span><button id="clear" type="button" hidden>Clear filters</button>
 <a class="random" href="/poetry/">${icon("shuffle")} Surprise me</a></div>
 <h2 class="visually-hidden">Poem results</h2><div id="results" class="grid${saved ? " needs-js" : ""}">${poems.map((p) => card(p)).join("")}</div>
 <div id="empty" hidden><h2>No matching poems</h2><p>Try a shorter phrase or clear the filters.</p></div>
 ${saved ? `<div id="no-saves" hidden>${icon("bookmark")}<h2>Keep a poem for later</h2><p>Use the bookmark beside any poem to find it here.</p><a class="btn" href="/poetry/">Browse poems ${icon("arrow")}</a></div><noscript><p>Saving poems needs JavaScript in this browser.</p><a href="/poetry/">Read the archive</a></noscript>` : ""}
 <button id="more" class="needs-js" type="button" hidden>Show more poems ${icon("plus")}</button></section>`;
  page(
    saved ? "/saved/" : "/poetry/",
    saved ? "Saved poems" : "All poems by Chad T.",
    saved
      ? "Revisit the poems you saved on this device."
      : `Find one of ${poems.length} poems by Chad T. Search for a line you remember, browse titles or explore poems about love, womanhood and grief.`,
    body,
    saved ? "Saved" : "Poems",
    saved ? null : { name: "All poems", items: poemList(poems) },
  );
}
page(
  "/collections/",
  "Poetry collections",
  "Read Crown of Phases in curated sequences, from Women of the Moon to After Hours.",
  intro("Crown of Phases", "Collections") +
    `<section class="wrap part"><h2 class="visually-hidden">Reading sequences</h2><div class="grid shelves">${shelves.map(collectionTile).join("")}</div></section>`,
  "Collections",
  { name: "Collections", items: shelves.map((c) => [c.name, sequenceUrl(c)]) },
);
function pairedEdition(c, list) {
  if (list.length % 2) throw Error("Incomplete pair in " + c.name);
  const path = sequenceUrl(c);
  const pairs = Array.from({ length: list.length / 2 }, (_, i) =>
    list.slice(i * 2, i * 2 + 2),
  );
  const route = (n) => path + n + "/";
  const contents = pairs.map((pair, i) => {
    const n = i + 1;
    const title = c.name + " · Vol. " + n;
    const heading = pair.map((p) => p.title).join(" / ");
    const nav = `<nav class="vol-nav" aria-label="Read another volume">
      ${i ? `<a href="${route(n - 1)}" rel="prev">${icon("back")} Vol. ${n - 1}</a>` : ""}
      <a href="${path}#vol-${n}">All volumes</a>
      ${n < pairs.length ? `<a href="${route(n + 1)}" rel="next">Vol. ${n + 1} ${icon("arrow")}</a>` : `<a href="/collections/">Collections ${icon("arrow")}</a>`}
    </nav>`;
    page(
      route(n),
      title + " — " + heading,
      heading + ". Two poems by Chad T. from " + title + ".",
      `<section class="leaf-stage paired"><div class="wrap">
      <a class="return" href="${path}">${icon("back")} ${e(c.name)}</a>
      <h1><span class="visually-hidden">${e(c.name)} · </span>Volume ${n} <i>of ${pairs.length}</i></h1>
      <div class="duet">${pair.map((p) => `<article>${paper(p, true)}
        <div class="pair-tools"><a href="${poemUrl(p)}" data-collection="${c.slug}">Read separately ${icon("arrow")}</a>${bookmark(p)}</div>
      </article>`).join("")}</div>${nav}</div></section>`,
      "Collections",
      { name: title, items: poemList(pair) },
    );
    return `<li id="vol-${n}"><h2><a href="${route(n)}">Volume ${n} ${icon("arrow")}</a></h2>
      ${pair.map((p) => `<a href="${poemUrl(p)}" data-collection="${c.slug}">${e(p.title)}</a>`).join("")}</li>`;
  }).join("");
  page(
    path,
    c.name,
    c.description,
    `<div class="sequence-intro"><div class="wrap">
      <a class="return" href="/collections/">${icon("back")} All collections</a>
      <div class="small">${list.length} poems · ${pairs.length} volumes</div>
      <h1>${e(c.name)}</h1><p>${e(c.description)}</p>
      <a class="btn" href="${route(1)}">Read the first pair ${icon("arrow")}</a>
    </div></div>
    <section class="wrap part"><h2 class="visually-hidden">Volumes and individual poems</h2>
    <ol class="volume-list">${contents}</ol></section>`,
    "Collections",
    { name: c.name, items: poemList(list) },
  );
}

for (const c of collections) {
  const isNight = c.slug === "after-hours";
  const list = c.poems.map(find);
  if (c.slug === "the-courtesy") {
    pairedEdition(c, list);
    continue;
  }
  const path = sequenceUrl(c);

  page(
    path,
    c.name,
    c.description,
    `<div class="sequence-intro"><div class="wrap"><a class="return" href="/collections/">${icon("back")} All collections</a>
 <div class="small">${isNight ? "Intimate poems · " : ""}${list.length} poems</div><h1>${e(c.name)}</h1><p>${e(c.description)}</p>
 <a class="btn" href="${poemUrl(list[0])}" data-collection="${c.slug}">Start reading ${icon("arrow")}</a></div></div>
 <section class="wrap part"><ol class="reading-order">${list.map((p, i) => `<li><small>${String(i + 1).padStart(2, "0")}</small><a href="${poemUrl(p)}" data-collection="${c.slug}"><h2>${e(p.title)}</h2><p>${e(p.lines[0])}</p>${icon("arrow")}</a>${bookmark(p)}</li>`).join("")}</ol>
 ${["same-weather", "the-things-we-choose"].includes(c.slug) ? `<a class="outro" href="https://www.parallaxhearts.org/music/">Listen to Parallax Hearts ${icon("external")}</a>` : ""}</section>`,
    isNight ? "After Hours" : "Collections",
    { name: c.name, items: poemList(list) },
    isNight ? "after" : "",
  );
}
function turn(p, rel) {
  return p
    ? `<a rel="${rel}" href="${poemUrl(p)}">${rel === "prev" ? icon("back") : ""}<span>${rel === "prev" ? "Previous" : "Next"} poem<b>${e(p.title)}</b></span>${rel === "next" ? icon("arrow") : ""}</a>`
    : "";
}
for (const [i, p] of poems.entries()) {
  const path = poemUrl(p);
  const groups = p.collections.map((name) =>
    collections.find((c) => c.name === name),
  );
  const related = [
    ...new Set(
      groups.flatMap((c) => {
        const pos = c.poems.indexOf(p.slug);
        return [...c.poems.slice(pos + 1), ...c.poems.slice(0, pos)];
      }),
    ),
  ]
    .filter((s) => s !== p.slug)
    .map(find);
  const similar = poems.filter(
    (r) => r.slug !== p.slug && r.themes.some((t) => p.themes.includes(t)),
  );
  const recommendations = [...new Set([...related, ...similar, ...poems])]
    .filter((q) => q !== p)
    .slice(0, 3);
  const body = `<div class="leaf-stage"><div class="reader-wrap" data-poem="${p.slug}">
 <div class="read-tools"><a id="return" href="/poetry/">${icon("back")} All poems</a>
 <div class="reader-settings needs-js">
 <button id="smaller" aria-label="A− Decrease text size" title="Smaller text">A−</button><button id="larger" aria-label="A+ Increase text size" title="Larger text">A+</button>
 <button id="plain" aria-label="Plain paper" aria-pressed="false" title="Toggle plain paper">${icon("paint")}</button>
 <button id="share" aria-label="Share poem" title="Share poem">${icon("share")}</button>
 ${bookmark(p)}</div></div>
 <article>${paper(p)}</article>
 <nav class="turns" id="turns" aria-label="Continue reading">${turn(poems[i - 1], "prev")}${turn(poems[i + 1], "next")}</nav>
 </div></div>
 <section class="reader-wrap details"><p class="small">${p.debut === "website" ? "Website premiere · " : ""}<time datetime="${p.date}">${date(p.date)}</time> · <a href="/about/">Chad T.</a></p>
 ${groups.length ? `<p>In ${groups.map((c) => `<a href="${sequenceUrl(c)}">${e(c.name)}</a>`).join(" · ")}</p>` : ""}
 <p class="topics">${p.themes.map((t) => `<a href="/poetry/?theme=${encodeURIComponent(t)}">${e(t)}</a>`).join("   ")}</p>
 ${p.music.map((m) => `<p>Companion music · <a href="${e(m.url)}">${e(m.title)} by ${e(m.credit)} ${icon("external")}</a></p>`).join("")}
 ${p.facebook.length ? `<p class="post-links">${p.facebook.map((link, n) => `<a href="${e(link)}">Facebook post${p.facebook.length > 1 ? " " + (n + 1) : ""} ${icon("external")}</a>`).join(" · ")}</p>` : ""}
 </section><section class="wrap part more-reading"><div class="section-top"><h2>Keep reading</h2><a href="/poetry/">All poems ${icon("arrow")}</a></div><div class="grid">${recommendations.map((q) => card(q)).join("")}</div></section>`;
  page(
    path,
    p.title + " — Chad T.",
    poemDescription(p),
    body,
    "Poems",
    { poem: p, collections: groups },
    "reader",
  );
}
page(
  "/about/",
  "About Chad T.",
  "Meet Chad T., the poet behind Crown of Phases and the music of Parallax Hearts. Read why he chose .space for poems about the divine feminine.",
  `<section class="about"><div class="wrap"><p class="byline">About the poet</p><h1>Chad T.</h1>
<p>Chad T. writes Crown of Phases, a collection of poems about women’s lives, love, desire and loss. In <a href="/poetry/one-ticket/">One Ticket</a>, a woman goes to hear a band on her own. In <a href="/poetry/her-tone/">Her Tone</a>, she drives past her own house, looking for the words to tell a man he hurt her.</p>
<p>There’s also the woman who <a href="/poetry/body-english/">steers a bowling ball with her hips</a>.</p>
<p>The music came first. In <a href="/collections/same-weather/">Same Weather</a>, six poems trace the connection between Crown of Phases and <a href="https://www.parallaxhearts.org/author/chad-t">Chad’s music as Parallax Hearts</a>.</p>
<div class="actions"><a class="btn" href="/poetry/">Read the poems ${icon("arrow")}</a>${profiles}</div></div></section>
<section id="why-space" class="wrap sky-note" aria-labelledby="why-space-title">
 <div><h2 id="why-space-title">Why <i>.space</i>?</h2>${phases}</div>
 <div class="sky-letter">
  <p>To me, the divine feminine is cosmic. That’s why I chose <i>.space</i>.</p>
  <p>I love that one word can hold every star in the sky and still mean a Thursday evening a woman keeps for herself.</p>
  <p class="signature">— Chad T.</p>
  <a href="/poetry/new-moon-thursday/">Read <i>New Moon, Thursday</i> ${icon("arrow")}</a>
 </div>
</section>
<section class="wrap part reading-guide"><h2>Finding a poem</h2>
<dl>
<dt>Where should I start?</dt>
<dd>Try <a href="/collections/what-women-know/">What Women Know</a> for a woman’s eye on love and ordinary life. For something more intimate, begin with <a href="/poetry/the-sleeve/">The Sleeve</a> in <a href="/collections/after-hours/">After Hours</a>.</dd>
<dt>What if I remember only a few words?</dt>
<dd>Type them into <a href="/poetry/#find">the poem search</a>. Even <a href="/poetry/?q=her+own+driveway">her own driveway</a> will find <em>Her Tone</em>. You can also browse the <a href="/first-lines/">index of first lines</a>.</dd>
<dt>How do I keep a poem?</dt>
<dd>Tap the bookmark beside a poem. <a href="/saved/">Saved poems</a> stay in this browser. To take a poem to another device, use the share button on its page.</dd>
<dt>Where can I read new work?</dt>
<dd>The <a href="/poetry/">archive</a> opens with the newest poems. Subscribe to the <a href="/feed.xml">RSS feed</a> or follow Crown of Phases on <a href="${instagram}">Instagram</a> and <a href="${facebook}">Facebook</a>.</dd>
</dl></section>`,
  "About",
  { name: "Chad T." },
);
// This server-rendered index also works when search scripts or storage are unavailable.
const sortKey = (p) =>
  p.lines[0]
    .normalize("NFKD")
    .replace(/^[^a-z0-9]+/i, "")
    .toUpperCase();
const alphabetical = [...poems].sort(
  (a, b) =>
    sortKey(a).localeCompare(sortKey(b), "en") ||
    a.title.localeCompare(b.title, "en"),
);
const letters = Map.groupBy(alphabetical, (p) =>
  /^[A-Z]/.test(sortKey(p)) ? sortKey(p)[0] : "Other",
);
page(
  "/first-lines/",
  "Index of first lines",
  `Browse the opening lines of ${poems.length} poems by Chad T. in alphabetical order. Follow a remembered line to the full poem in Crown of Phases.`,
  intro(
    "Crown of Phases",
    "First lines",
    "An alphabetical index of the opening line of every poem.",
  ) +
    `<div class="wrap opening-lines">
<nav aria-label="Jump to a first letter" class="alphabet" id="letters">${[...letters.keys()].map((l) => `<a href="#letter-${l}">${l}</a>`).join("")}</nav>
${[...letters]
  .map(
    ([
      l,
      items,
    ]) => `<section><h2 id="letter-${l}" tabindex="-1">${l}</h2><ul>${items.map((p) => `<li><a href="${poemUrl(p)}"><span>${e(p.lines[0])}</span><em>${e(p.title)}</em></a></li>`).join("")}</ul>
<a href="#letters" class="back-letters">Back to letters ↑</a></section>`,
  )
  .join("")}</div>`,
  "Poems",
  { name: "First lines", items: poemList(alphabetical) },
);
page(
  "/404.html",
  "Page not found",
  "Return to the Crown of Phases archive.",
  `<div class="wrap part"><h1>Page not found</h1><p>Find a poem by its title or a line you remember.</p><a class="btn" href="/poetry/">Search the poems ${icon("arrow")}</a></div>`,
);
write(
  "sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages.map((u) => "<url><loc>" + e(u) + "</loc></url>").join("\n") +
    "</urlset>",
);
write(
  "robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + domain + "/sitemap.xml\n",
);
write(
  "feed.xml",
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><atom:link href="${domain}/feed.xml" rel="self" type="application/rss+xml"/><language>en</language><title>Crown of Phases</title><link>${domain}/</link><description>Original poetry by Chad T.</description>${poems.map((p) => `<item><title>${e(p.title)}</title><link>${domain + poemUrl(p)}</link><guid>${domain + poemUrl(p)}</guid><dc:creator>Chad T.</dc:creator><dc:date>${p.date}</dc:date><description>${e(initial(p))}</description></item>`).join("\n")}</channel></rss>`,
);
write(
  "assets/index.json",
  JSON.stringify({
    poems: poems.map(({ slug, title, lines, themes }) => ({
      slug,
      title,
      text: lines.join(" "),
      themes,
    })),
    sequences: Object.fromEntries(collections.map((c) => [c.slug, c.poems])),
  }),
);
console.log(
  "Published catalog:",
  poems.length,
  "poems,",
  collections.length,
  "sequences,",
  pages.length,
  "indexed URLs",
);
