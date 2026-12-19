import { readFileSync, writeFileSync } from "node:fs";
import { loadCatalog, validate, digest, today } from "./catalog.mjs";

export function release({ poems, collections }, input) {
  if (input.approval !== "publish on crownofphases.space")
    throw Error("Website publication requires the author's explicit approval.");
  const { slug, title, lines, themes, italics = [], sequences = [] } = input;
  const groups = sequences.map((id) => {
    const group = collections.find((c) => c.slug === id);
    if (!group) throw Error("Unknown collection " + id);
    return group.name;
  });
  const next = {
    slug,
    title,
    lines,
    date: today(),
    themes,
    italics,
    collections: groups,
    facebook: [],
    music: [],
    debut: "website",
    hash: digest(lines),
  };
  return validate(
    [next, ...poems],
    collections.map((c) =>
      groups.includes(c.name) ? { ...c, poems: [...c.poems, slug] } : c,
    ),
  );
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file)
    throw Error("Supply an approved manuscript path outside this repository.");
  const batch = release(loadCatalog(), JSON.parse(readFileSync(file, "utf8")));
  if (process.argv[3] === "--apply") {
    for (const [name, value] of Object.entries(batch))
      writeFileSync(
        new URL("./content/" + name + ".json", import.meta.url),
        JSON.stringify(value, null, 2) + "\n",
      );
    console.log(
      "Added locally. Inspect the changes and run npm run check before release.",
    );
  } else
    console.log(
      "Validated without changes. Use --apply to update the local catalog.",
    );
}
