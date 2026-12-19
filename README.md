# Crown of Phases

[Read the poems](https://crownofphases.space/poetry/) · [Collections](https://crownofphases.space/collections/) · [After Hours](https://crownofphases.space/collections/after-hours/) · [Editorial and build prompt](BUILD_PROMPT.md)

An independent home for poetry by Chad T. The launch edition contains 178 poems and 15 collections. Every poem has a permanent page with readable text, an attribution and a clean sharing link. Readers can search a remembered line, save poems in their browser, change type size or choose plain paper. The archive and all poems can be read with JavaScript disabled.

## Build and preview

Use Node 24. The site uses built-in modules and local assets. No keys, database or package installation are required.

```sh
npm run check
python3 -m http.server 8411 --directory dist --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8411/). The build regenerates `dist/`, including the individual pages, search index, sitemap and RSS feed. Edit source files and run the build again to preview changes.

## Release a website premiere

Everything committed to this repository is public. After Hours is a public collection. Keep working manuscripts, rejected material, private source documents, personal notes and credentials outside this repository and its history.

Once the author has approved the exact text for web publication, prepare a JSON file outside the checkout. Include the following fields.

| Field | Value |
| --- | --- |
| `slug` | Permanent lowercase URL segment with hyphens |
| `title` | Author’s exact title |
| `lines` | Array of verse lines in order. Use an empty string between stanzas. |
| `themes` | One or more short theme labels matching the archive where possible |
| `italics` | Optional zero-based indexes of lines in italics, counting blank lines |
| `sequences` | Optional array of collection slugs such as `["after-hours"]` |
| `approval` | `publish on crownofphases.space` after explicit approval |

```sh
npm run add-poem -- ../approved.json
npm run add-poem -- ../approved.json --apply
npm run check
git diff -- content
```

The first command validates without saving. The second updates the local catalog and selected reading sequences using the current Eastern date. Review the exact diff, preview the new page on a phone and check the previous and next links. Only a production release makes the poem live. A website premiere has no Facebook link. The command never posts to a social platform.

## Maintain the published archive

- `content/poems.json` holds public editions in newest-first order. Reconcile each addition against the published manuscript and date. Preserve existing slugs, intentional line breaks and spelling. Check for alternate titles and repeated texts before adding a record.
- Use verified original Facebook links in `facebook` where available. `debut: "archive"` identifies previously released archive entries with no linked post. The optional music credit links a companion performance. Keep proof documents outside this public project.
- `content/collections.json` establishes reading order. A poem can appear in several sequences without duplicating its text. Update both sides of membership together. Title, byline and reading order deserve a separate visual check.
- The stored `hash` is SHA-256 of UTF-8 lines joined by a newline with no trailing newline. Use `digest(lines)` from `catalog.mjs` after review. The build checks the digest, dates, uniqueness, approved fields and collection references.
- `build.mjs` selects the home features and renders the pages. `assets/site.js` adds in-browser controls. Saved poems and reading preferences stay on the device. Share uses the canonical URL without search terms or collection context.

## Production

Vercel builds this repository’s `main` branch and serves only `dist/`. Cloudflare manages DNS. The preferred origin is [crownofphases.space](https://crownofphases.space/). The www hostname redirects to the same path on the preferred origin. After a release, verify the deployed commit, both hostnames, a deep poem link, search, [RSS](https://crownofphases.space/feed.xml) and the [sitemap](https://crownofphases.space/sitemap.xml). For a rollback, revert the release commit and verify the resulting build.

Poetry © Chad T. All rights reserved. Cormorant Garamond is distributed under the [SIL Open Font License](assets/OFL.txt).

## Search and reader quality

Use the [repeatable search and performance audit](SEARCH_AUDIT_PROMPT.md) after a redesign. Every production build runs the release tests and the static crawl in `test/seo.mjs`. This checks links, canonical URLs, breadcrumbs, public identity, title and description uniqueness, poem text, the first-line index, feed and sitemap. The site builds the [first-line index](https://crownofphases.space/first-lines/) from each published manuscript. `search.mjs` assembles the page descriptions and structured data. New poems receive an opening excerpt automatically. Optional descriptions can be added individually after checking the poem.

For ordinary releases, the sitemap at `/sitemap.xml` updates with the build. Preserve the Google verification TXT record in DNS.
