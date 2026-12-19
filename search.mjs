// Only public content is passed to these builders. Keep the writer and the
// publication distinct so that a collection, a poem and its URL resolve cleanly.
export const domain = "https://crownofphases.space";
export const facebook = "https://www.facebook.com/Crownofphases/";
export const instagram = "https://www.instagram.com/crownofphases/";
const site = domain + "/#website";
const author = domain + "/about/#author";
const ref = (id) => ({ "@id": id });
const person = {
  "@type": "Person",
  "@id": author,
  name: "Chad T.",
  url: domain + "/about/",
  jobTitle: "Poet",
  sameAs: ["https://www.parallaxhearts.org/author/chad-t"],
  description:
    "Chad T. writes the poems in Crown of Phases and makes music as Parallax Hearts.",
};
const website = {
  "@type": "WebSite",
  "@id": site,
  url: domain + "/",
  name: "Crown of Phases",
  author: ref(author),
  inLanguage: "en",
  sameAs: [facebook, instagram],
};

const readings = {
  "her-tone":
    "How far will a woman drive to find a gentle way to tell a man he hurt her?",
  "body-english":
    "A woman leans into a bowling ball halfway down the lane. Someone watching moves with her.",
  "the-shallow-end":
    "A memory of learning to float changes years later, when a parent takes a daughter to the pool.",
  "at-the-quarry":
    "A swimmer holds in her stomach underwater until the moon rolls over beside her in the old rock quarry.",
  "one-ticket":
    "A woman goes to hear a band on her own. A blurry concert photo tells the rest of the story.",
  "the-loom":
    "A man moving for work discovers what three moves have meant for his wife when the crew asks how to pack her loom.",
  "the-sleeve":
    "A woman reaches across the table for bread. The person talking to her loses the thread of the conversation.",
  "somewhere-safe":
    "Where does Venus put her reading glasses during a kiss? A love poem about the pause while she decides.",
  "the-moon-washes-the-dead":
    "The moon washes the dead. A question about how to part a sister’s hair brings grief close enough to touch.",
  "the-part-i-almost-missed":
    "In the pause before correcting a woman, a speaker gets a second chance to listen.",
  "the-kind-of-closeness":
    "What does it mean to feel close to someone? The poem follows the small acts of being remembered and included.",
  "the-people-who-change-the-light":
    "Some people change the way a room feels long after they have gone. A poem about the trace they leave.",
};

export function poemDescription(p) {
  const credit = `${p.title}, a poem by Chad T.`;
  if (readings[p.slug]) return `${readings[p.slug]} Read ${credit}`;
  const lines = p.lines.filter((line) => line.trim());
  // Preserve the turn. Leave at least one line for the full poem, and never
  // truncate a word just to meet a length target.
  const budget = Math.max(64, 142 - credit.length);
  const opening = lines.slice(0, Math.max(1, lines.length - 1)).join(" ");
  let quote = opening.slice(0, budget + 1);
  if (opening.length > budget)
    quote =
      quote
        .slice(0, quote.lastIndexOf(" ") > 20 ? quote.lastIndexOf(" ") : budget)
        .trimEnd() + "…";
  return `“${quote}” Read ${credit}`;
}

function crumbs(path, label, parent) {
  const trail = [
    ["/", "Crown of Phases"],
    ...(parent ? [parent] : []),
    [path, label],
  ];
  return {
    "@type": "BreadcrumbList",
    "@id": domain + path + "#breadcrumb",
    itemListElement: trail.map(([route, name], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: domain + route,
    })),
  };
}

export function graph(path, title, description, options) {
  const url = domain + path;
  const poem = options?.poem;
  const name = poem?.title || options?.name || title;
  const page = {
    "@type":
      path === "/about/"
        ? "ProfilePage"
        : options?.items
          ? "CollectionPage"
          : "WebPage",
    "@id": url + "#page",
    url,
    name,
    description,
    inLanguage: "en",
    isPartOf: ref(site),
    author: ref(author),
    isAccessibleForFree: true,
  };
  const nodes = [website, person, page];
  if (path !== "/") {
    const parent = poem
      ? ["/poetry/", "All poems"]
      : path.startsWith("/collections/") && path !== "/collections/"
        ? ["/collections/", "Collections"]
        : null;
    const list = crumbs(path, name, parent);
    page.breadcrumb = ref(list["@id"]);
    nodes.push(list);
  } else {
    page.mainEntity = ref(site);
    page.primaryImageOfPage = {
      "@type": "ImageObject",
      contentUrl: domain + "/assets/crown-of-phases.jpg",
      width: 1200,
      height: 630,
    };
  }
  if (path === "/about/") {
    page.mainEntity = ref(author);
  }
  if (poem) {
    const id = url + "#poem";
    page.mainEntity = ref(id);
    nodes.push({
      "@type": "CreativeWork",
      "@id": id,
      url,
      mainEntityOfPage: ref(page["@id"]),
      name,
      description,
      author: ref(author),
      copyrightHolder: ref(author),
      genre: "Poetry",
      datePublished: poem.date,
      inLanguage: "en",
      isAccessibleForFree: true,
      keywords: poem.themes,
      text: poem.lines.join("\n"),
      isPartOf: [
        ref(site),
        ...options.collections.map((c) =>
          ref(domain + "/collections/" + c.slug + "/#page"),
        ),
      ],
    });
  }
  if (options?.items) {
    page.mainEntity = {
      "@type": "ItemList",
      numberOfItems: options.items.length,
      itemListElement: options.items.map(([name, path], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        url: domain + path,
      })),
    };
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}
