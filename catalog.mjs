import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";

export const digest = (lines) =>
  createHash("sha256").update(lines.join("\n")).digest("hex");
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/New_York" }).format(
    new Date(),
  );
const unique = (values, name) =>
  assert.equal(new Set(values).size, values.length, "Duplicate " + name);
const slugOK = (s) =>
  typeof s === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
const label = (s) => typeof s === "string" && s.trim() && !/[\r\n]/.test(s);
const source = (s) =>
  typeof s === "string" && /^https:\/\/(www\.)?facebook\.com\/\S+$/.test(s);
const keys = (v, allowed) =>
  assert(
    Object.keys(v).every((k) => allowed.includes(k)),
    "Unexpected field in " + v.slug,
  );
export function validate(poems, collections, now = today()) {
  assert(poems.length && collections.length);
  unique(
    poems.map((p) => p.slug),
    "slug",
  );
  unique(
    poems.map((p) => p.title.normalize("NFKC").trim().toLowerCase()),
    "title",
  );
  unique(
    poems.map((p) => p.hash),
    "poem text",
  );
  unique(
    poems.map((p) =>
      p.lines
        .join(" ")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, ""),
    ),
    "normalized poem text",
  );
  unique(
    collections.map((c) => c.slug),
    "collection slug",
  );
  unique(
    collections.map((c) => c.name),
    "collection name",
  );
  for (const p of poems) {
    keys(p, [
      "slug",
      "title",
      "lines",
      "date",
      "themes",
      "collections",
      "facebook",
      "music",
      "italics",
      "hash",
      "debut",
    ]);
    assert(slugOK(p.slug) && label(p.title), "Invalid title or slug");
    assert(
      Array.isArray(p.lines) &&
        p.lines.every((l) => typeof l === "string" && !/[\r\n]/.test(l)) &&
        p.lines[0]?.trim() &&
        p.lines.at(-1)?.trim(),
      p.slug + " has incomplete lines",
    );
    assert.equal(digest(p.lines), p.hash, p.slug + " has changed since review");
    assert(
      /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
        new Date(p.date).toISOString().slice(0, 10) === p.date &&
        p.date <= now,
      "Not a current release: " + p.slug,
    );
    assert(
      p.themes.length && p.themes.every(label) && p.collections.every(label),
    );
    assert(p.facebook.every(source), "Check release link for " + p.slug);
    assert(
      p.debut === undefined ||
        (["website", "archive"].includes(p.debut) && !p.facebook.length),
      "Website releases have no social post",
    );
    assert(
      p.facebook.length || p.debut,
      "Declare the publication channel for " + p.slug,
    );
    assert(
      p.italics.every(
        (n) => Number.isInteger(n) && n >= 0 && n < p.lines.length,
      ),
    );
    for (const track of p.music) {
      keys(track, ["title", "url", "credit"]);
      assert(
        label(track.title) &&
          track.credit === "Parallax Hearts" &&
          source(track.url),
      );
    }
    unique(p.collections, p.slug + " collections");
    for (const name of p.collections)
      assert(
        collections.some((c) => c.name === name && c.poems.includes(p.slug)),
        p.slug + " missing from " + name,
      );
  }
  for (const c of collections) {
    keys(c, ["slug", "name", "description", "poems"]);
    assert(
      slugOK(c.slug) && label(c.name) && label(c.description) && c.poems.length,
    );
    unique(c.poems, c.name + " entries");
    for (const slug of c.poems)
      assert(
        poems.some((p) => p.slug === slug && p.collections.includes(c.name)),
        c.slug + " has unknown entry " + slug,
      );
  }
  return { poems, collections };
}
export function loadCatalog() {
  const read = (name) =>
    JSON.parse(
      readFileSync(
        new URL("./content/" + name + ".json", import.meta.url),
        "utf8",
      ),
    );
  return validate(read("poems"), read("collections"));
}
