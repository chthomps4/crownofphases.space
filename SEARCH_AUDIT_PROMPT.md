# Crown of Phases · Search and reader experience

Audit and improve [Crown of Phases](https://crownofphases.space/) for readers, search engines and answer engines. Work from a fresh checkout of the deployed commit of `chthomps4/crownofphases.space`. Inspect GitHub main, Vercel production and Cloudflare DNS before editing. Record the baseline, apply verified fixes, test them on a phone and desktop, release conditionally and check the live result.

## Keep the literary edition intact

Preserve the public signature Chad T., every released title, line break, emphasis, date, reading order, permalink and companion credit. Preserve the full parchment edges, moonlit engraving and legible type. Keep the site calm and readable without an account. Never expose working drafts, personal biography, analytics records or private materials. Leave other sites, social profiles, author identity, hosting and the separate website premiere workflow untouched unless specifically authorized.

## Establish the baseline

1. Compare all HTML pages, canonical URLs, titles, descriptions, headings, meta robots, status codes, internal references, social previews, image alternatives, JSON-LD, sitemap and RSS to the approved public catalog. Record mismatches, missing entries and duplicate or orphan URLs. Check the actual HTTP response and rendered DOM. Test apex and www, a deep link, missing page and indexed versus private routes. Check the host for additional indexing headers or access restrictions.
2. Run at least three comparable cold Lighthouse tests per device type on the homepage, archive and a poem. Capture version, settings, transfer size, LCP, CLS, TBT and scores. Keep field data separate. Test real reader paths with keyboard and small screens, reduced motion, unavailable scripts, blocked storage, a stale search index and network failure.
3. Review the author, collection and individual poem pages as a reader. Can someone identify the author, remember a line without the title, explore a theme, get back to search results, follow a sequence and share a clean URL?

## Implement and prove

- Improve a page’s accessible text and discoverability using its actual subject. Keep meaning in the HTML. Use connected website, author, profile, breadcrumb, collection and creative work data consistent with the visible page. Make a work easy to attribute without inventing credentials, social handles, locations, ownership claims or reviews.
- Answer useful reader questions in plain language and link to the work that answers them. Preserve artistic ambiguity. Avoid manufactured keyword pages, invisible filler, arbitrary date changes and unsupported promises about AI citations.
- Improve measured bottlenecks first. Use responsive assets, predictable layout, appropriate resource priority and resilient local navigation. Retain a usable HTML fallback. Keep the daily publication process compatible.
- Run `npm run check` with Node 24. Require exact manuscript parity, working links and fragments, no duplicate metadata, accurate structured data and sitemap membership. Retest all affected interactions. Inspect representative pages at 320, 390 and 1440 pixels.
- Check the diff and main head. Use one non-forced conditional GitHub update, read it back and verify the production revision on Vercel. Confirm the deployed pages, live search index, sitemap, feed, robots, cache behavior and redirects. Never force a deployment over newer work.
- Use the correct verified Search Console property. Keep the ownership record intact. Check the current sitemap and inspect key URLs. Request indexing for new or changed priority pages only when needed. Respect quotas. Report submission, discovery, crawl and indexing separately. Avoid duplicate submissions on routine poem additions. Do not create a local business listing without eligibility or promise a Knowledge Panel.

Deliver before and after measurements, evidence of live checks, unresolved issues and the highest-value next decision. Distinguish lab tests from real-user measurements, and changes on the website from decisions only a search engine can make.
