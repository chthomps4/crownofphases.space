// Run after build.mjs. Crawl the production files without a server, credentials or network.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { loadCatalog } from "../catalog.mjs";

const origin = "https://crownofphases.space";
const profiles = [
  "https://www.instagram.com/crownofphases/",
  "https://www.facebook.com/Crownofphases/",
];
const whySpace = "/about/#why-space";
const dist = new URL("../dist/", import.meta.url);
const read = (path) => readFileSync(new URL(path.slice(1), dist), "utf8");
const { poems, collections } = loadCatalog();
const poemPath = (slug) => "/poetry/" + slug + "/";
const works = new Map(poems.map((p) => [poemPath(p.slug), p]));
const files = new Set(
  readdirSync(dist, { recursive: true })
    .filter((name) =>
      statSync(new URL(name.replaceAll("\\", "/"), dist)).isFile(),
    )
    .map((name) => "/" + name.replaceAll("\\", "/")),
);
const pages = new Map();
const indexed = new Set();
const hidden = new Set(["/404.html", "/saved/"]);
const titles = new Set();
const descriptions = new Set();
const targets = [];

// These readers are scoped to the generated markup (quoted attributes, escaped text).
const entities = {
  amp: "&",
  quot: '"',
  "#39": "'",
  apos: "'",
  lt: "<",
  gt: ">",
};
const decode = (s) =>
  s.replace(/&(amp|quot|#39|apos|lt|gt);/g, (_, k) => entities[k]);
const text = (s) =>
  decode(s.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, ""));
const attrs = (s) =>
  Object.fromEntries(
    Array.from(s.matchAll(/([\w:-]+)=(["'])(.*?)\2/gs), ([, k, , v]) => [
      k,
      decode(v),
    ]),
  );
const tags = (s, tag) =>
  Array.from(s.matchAll(new RegExp("<" + tag + "\\b[^>]*>", "gi")), ([raw]) =>
    attrs(raw),
  );
const values = (s, tag) =>
  Array.from(
    s.matchAll(new RegExp("<" + tag + "\\b[^>]*>(.*?)</" + tag + ">", "gis")),
    ([, v]) => text(v),
  );
function single(s, tag, path) {
  const entries = values(s, tag);
  assert(
    entries.length === 1 && entries[0].trim(),
    path + " needs one nonempty " + tag,
  );
  return entries[0];
}

function linkedData(html, path) {
  const nodes = [];
  for (const [, attributes, body] of html.matchAll(
    /<script\b([^>]*)>(.*?)<\/script>/gis,
  )) {
    if (attrs(attributes).type !== "application/ld+json") continue;
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch (e) {
      throw new Error(path + " invalid JSON-LD: " + e.message);
    }
    for (const block of [parsed].flat()) {
      assert(
        /^https:\/\/schema\.org\/?$/.test(block?.["@context"]),
        path + " missing schema context",
      );
      for (const node of block["@graph"] ?? [block]) {
        assert(node["@type"], path + " missing schema type");
        nodes.push(node);
      }
    }
  }
  return nodes;
}

function checkPoem(html, path, h1, title, nodes, poem) {
  const source = html.match(/<p class="post-links">(.*?)<\/p>/s)?.[1] ?? "";
  assert.deepEqual(
    tags(source, "a").map((a) => a.href),
    poem.facebook,
    path + " changed the original post links",
  );
  assert.equal(h1, poem.title, path + " heading differs from title");
  assert(title.includes(poem.title), path + " title omits poem name");
  const verse = html.match(
    /<div\b[^>]*class="[^"]*\bverse\b[^"]*"[^>]*>(.*?)<\/div>/s,
  );
  assert(verse, path + " missing HTML verse");
  const manuscript = poem.lines.join("\n");
  assert.equal(
    values(verse[1], "p").join("\n\n"),
    manuscript,
    path + " altered lines or stanzas",
  );
  const work = nodes.find(
    (n) =>
      [n["@type"]].flat().includes("CreativeWork") && n.name === poem.title,
  );
  assert(work, path + " missing titled CreativeWork");
  assert.equal(
    work.text,
    manuscript,
    path + " structured verse differs from manuscript",
  );
  assert.equal(work.datePublished, poem.date, path + " wrong publication date");
  const author = [work.author].flat()[0];
  const person = author?.name
    ? author
    : nodes.find((n) => author?.["@id"] && n["@id"] === author["@id"]);
  assert.equal(
    person?.name,
    "Chad T.",
    path + " missing author or unresolved author reference",
  );
}

for (const file of files) {
  if (file.endsWith(".css")) {
    for (const [, ref] of read(file).matchAll(
      /url\(\s*["']?([^)"'\s]+)["']?\s*\)/g,
    )) {
      const url = new URL(ref, origin + file);
      if (url.origin === origin) targets.push([file, url]);
    }
  }
  if (!file.endsWith(".html")) continue;
  const path = file.replace(/\/index\.html$/, "/");
  const html = read(file);
  // Google may request a plain-text ownership token with an HTML extension.
  if (/^\/google[a-f0-9]+\.html$/i.test(file)) {
    assert.equal(html.trim(), "google-site-verification: " + file.slice(1));
    continue;
  }
  const head = html.split("</head>")[0];
  const title = single(head, "title", path);
  const h1 = single(html, "h1", path);
  const metadata = tags(head, "meta");
  const meta = Object.fromEntries(
    metadata.map((m) => [m.property || m.name, m.content]),
  );
  assert(tags(head, "html")[0]?.lang, path + " missing language");
  assert(
    metadata.some((m) => m.charset?.toLowerCase() === "utf-8"),
    path + " missing UTF-8",
  );
  assert(
    meta.viewport?.includes("width=device-width"),
    path + " missing mobile viewport",
  );
  const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, path + " duplicate element ID");
  const footer = tags(html.split("<footer")[1] || "", "a").map((a) => a.href);
  for (const url of [...profiles, whySpace]) {
    assert(footer.includes(url), path + " missing footer link " + url);
  }
  if (path === "/" || path === "/about/") {
    const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)[1];
    const hrefs = tags(main, "a").map((a) => a.href);
    for (const url of profiles) {
      assert(hrefs.includes(url), path + " missing profile link " + url);
    }
    assert(main.includes("divine feminine"), path + " missing site meaning");
    if (path === "/") assert(hrefs.includes(whySpace), "Missing note link");
  }
  const links = new Set();
  pages.set(path, { ids: new Set(ids), links });
  for (const tag of ["a", "link", "script", "img", "form", "source"]) {
    for (const el of tags(html, tag)) {
      const ref = el.href ?? el.src ?? el.action;
      if (ref == null) continue;
      const url = new URL(ref, origin + path);
      if (url.origin !== origin) continue;
      targets.push([path, url]);
      if (tag === "a") links.add(url.pathname);
    }
  }
  const nodes = linkedData(html, path);
  const noindex = metadata.some(
    (m) =>
      /^(robots|googlebot)$/i.test(m.name) &&
      /\b(noindex|none)\b/i.test(m.content),
  );
  assert.equal(noindex, hidden.has(path), path + " unexpected indexing policy");
  if (noindex) continue;
  indexed.add(origin + path);
  const canonical = tags(head, "link")
    .filter((l) => l.rel === "canonical")
    .map((l) => l.href);
  assert.deepEqual(canonical, [origin + path], path + " wrong canonical");
  assert(!titles.has(title), path + " duplicate title");
  titles.add(title);
  assert.equal(
    metadata.filter((m) => m.name === "description").length,
    1,
    path + " expected one description",
  );
  for (const field of [
    "description",
    "og:title",
    "og:url",
    "og:description",
    "og:image",
    "og:image:alt",
    "twitter:card",
  ]) {
    assert(meta[field]?.trim(), path + " missing " + field);
  }
  assert(!descriptions.has(meta.description), path + " duplicate description");
  descriptions.add(meta.description);
  assert.equal(meta["og:url"], origin + path, path + " wrong share URL");
  const image = new URL(meta["og:image"]);
  assert.equal(image.origin, origin, path + " unexpected share image host");
  targets.push([path, image]);
  assert(nodes.length, path + " missing JSON-LD");
  const web = nodes.find((n) => n["@type"] === "WebSite");
  assert.equal(web?.name, "Crown of Phases", path + " missing site identity");
  for (const url of profiles)
    assert(web.sameAs?.includes(url), path + " missing site profile " + url);
  const profile = nodes.find((n) => n["@type"] === "Person");
  assert.equal(profile?.url, origin + "/about/", path + " missing author URL");
  const current = nodes.find(
    (n) =>
      n.url === origin + path &&
      ["ProfilePage", "CollectionPage", "WebPage"].includes(n["@type"]),
  );
  assert(
    current && current.isPartOf?.["@id"] === web["@id"],
    path + " disconnected webpage",
  );
  if (path === "/about/") {
    assert.equal(current["@type"], "ProfilePage");
    assert.equal(current.mainEntity?.["@id"], profile["@id"]);
  }
  if (path !== "/") {
    const trail = nodes.find((n) => n["@type"] === "BreadcrumbList");
    assert.equal(
      trail?.itemListElement?.at(-1)?.item,
      origin + path,
      path + " wrong breadcrumb",
    );
  }
  if (works.has(path)) checkPoem(html, path, h1, title, nodes, works.get(path));
}

for (const path of [
  "/",
  "/about/",
  "/collections/",
  "/poetry/",
  ...works.keys(),
  ...hidden,
]) {
  assert(pages.has(path), "Missing page " + path);
}
const openings = pages.get("/first-lines/")?.links;
assert(openings, "Missing first-line index");
for (const [route] of works)
  assert(openings.has(route), "Missing first-line link to " + route);
for (const path of pages.keys()) {
  if (/^\/poetry\/[^/]+\/$/.test(path))
    assert(works.has(path), "Unlisted poem " + path);
}
for (const c of collections) {
  const path = "/collections/" + c.slug + "/";
  const links = pages.get(path)?.links;
  assert(links, path + " missing collection");
  for (const slug of c.poems)
    assert(links.has(poemPath(slug)), path + " missing " + slug);
}
for (const [source, url] of targets) {
  const page = pages.get(url.pathname);
  assert(
    page || (files.has(url.pathname) && !url.pathname.endsWith(".html")),
    source + " broken or noncanonical reference " + url.href,
  );
  if (page && url.hash)
    assert(
      page.ids.has(decodeURIComponent(url.hash.slice(1))),
      source + " broken fragment " + url.href,
    );
}

// Traverse actual anchors, ignoring search queries, client scripts and noindex pages.
const reachable = new Set(["/"]);
for (const path of reachable) {
  for (const link of pages.get(path).links) {
    if (indexed.has(origin + link)) reachable.add(link);
  }
}
for (const address of indexed)
  assert(reachable.has(new URL(address).pathname), "Orphan " + address);

const robots = read("/robots.txt")
  .split(/\r?\n/)
  .map((l) => l.split("#")[0].trim());
assert(
  robots.some((l) => /^User-agent:\s*\*$/i.test(l)),
  "Missing default robots group",
);
assert(
  robots.some(
    (l) =>
      /^Sitemap:/i.test(l) &&
      l.replace(/^Sitemap:\s*/i, "") === origin + "/sitemap.xml",
  ),
  "Missing sitemap directive",
);
let agent;
for (const line of robots) {
  if (/^User-agent:/i.test(line))
    agent = line.split(":")[1].trim().toLowerCase();
  if (["*", "googlebot"].includes(agent) && /^Disallow:\s*\//i.test(line)) {
    const prefix = line.replace(/^Disallow:\s*/i, "").replace(/\*$/, "");
    for (const path of reachable)
      assert(!path.startsWith(prefix), "Robots blocks " + path);
  }
}

const urls = values(read("/sitemap.xml"), "loc");
assert.equal(urls.length, new Set(urls).size, "Duplicate sitemap entry");
assert.deepEqual(
  new Set(urls),
  indexed,
  "Sitemap differs from canonical indexable pages",
);
const search = JSON.parse(read("/assets/index.json"));
assert.deepEqual(
  search.poems.map((q) => q.slug),
  poems.map((p) => p.slug),
  "Search index differs from catalog",
);
const rssItems = Array.from(
  read("/feed.xml").matchAll(/<item\b[^>]*>(.*?)<\/item>/gs),
  (m) => m[1],
);
const rssLinks = rssItems.map((item) => single(item, "link", "RSS"));
assert.equal(new Set(rssLinks).size, rssItems.length, "Duplicate feed item");
assert.deepEqual(
  new Set(rssLinks),
  new Set([...works.keys()].map((path) => origin + path)),
  "Feed differs from catalog",
);
for (const [i, item] of rssItems.entries()) {
  const poem = works.get(new URL(rssLinks[i]).pathname);
  assert.equal(
    single(item, "title", "RSS"),
    poem.title,
    "Wrong RSS title for " + poem.slug,
  );
}
console.log(
  "Crawl passed:",
  pages.size,
  "HTML pages,",
  indexed.size,
  "canonical URLs,",
  targets.length,
  "internal references,",
  works.size,
  "manuscripts and feed items,",
  collections.length,
  "collections.",
);
