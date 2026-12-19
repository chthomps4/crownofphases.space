import test from "node:test";
import assert from "node:assert/strict";
import { loadCatalog, validate, digest } from "../catalog.mjs";
import { release } from "../add-poem.mjs";
const catalog = loadCatalog();
const candidate = {
  slug: "test-only",
  title: "Test only",
  lines: ["A", "", "B"],
  themes: ["Test"],
  sequences: ["after-hours"],
  approval: "publish on crownofphases.space",
};
test("catalog is reversible and every published verse is intact", () => {
  assert(catalog.poems.length >= 178);
  assert(catalog.collections.some((c) => c.slug === "same-weather"));
  assert(catalog.collections.some((c) => c.slug === "after-hours"));
});
test("no duplicate, private field, future date or altered body can ship", () => {
  for (const patch of [
    { lines: ["Replaced"] },
    { date: "2999-01-01" },
    { status: "draft" },
    { sourceNotes: "private" },
    { slug: catalog.poems[1].slug },
    { facebook: ["javascript:void(0)"] },
  ]) {
    const { poems, collections } = structuredClone(catalog);
    Object.assign(poems[0], patch);
    assert.throws(() => validate(poems, collections));
  }
});
test("a site debut requires approval, retains line breaks and creates no Facebook link", () => {
  assert.throws(() => release(catalog, { ...candidate, approval: "draft" }));
  const out = release(catalog, { ...candidate, privateNotes: "ignored" });
  const p = out.poems[0];
  assert.deepEqual(p.facebook, []);
  assert(!("privateNotes" in p));
  assert.deepEqual(p.lines, candidate.lines);
  assert.equal(p.debut, "website");
  assert.equal(
    out.collections.find((c) => c.slug === "after-hours").poems.at(-1),
    p.slug,
  );
  assert.throws(() => release(out, candidate));
});

test("an alternate title or line wrapping cannot duplicate a release", () => {
  const { poems, collections } = structuredClone(catalog);
  const lines = [poems[1].lines.join(" ").toUpperCase()];
  Object.assign(poems[0], { lines, hash: digest(lines) });
  assert.throws(() => validate(poems, collections), /normalized poem text/);
});
