(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const root = document.documentElement;
  root.classList.add("js");
  let timer;
  function note(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove("show"), 2500);
  }
  const toggle = $("#nav-toggle");
  function menu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $("#menu").classList.toggle("open", open);
  }
  toggle.addEventListener("click", (event) => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    menu(open);
    if (open && event.detail === 0) $("#menu a").focus();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && $("#menu").classList.contains("open")) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (ev) => {
    if (!toggle.contains(ev.target)) menu(false);
  });
  document.addEventListener("focusin", (ev) => {
    if (!ev.target.closest(".top")) menu(false);
  });
  matchMedia("(max-width: 940px)").addEventListener?.("change", () =>
    menu(false),
  );
  const savedKey = "crown.saved.v1";
  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
  function stored() {
    try {
      const items = JSON.parse(storage.get(savedKey));
      return new Set(Array.isArray(items) ? items : []);
    } catch {
      return new Set();
    }
  }
  let saves = stored();
  function updateSaves(container = document) {
    for (const btn of $$("[data-save]", container)) {
      const enabled = saves.has(btn.dataset.save);
      btn.setAttribute("aria-pressed", String(enabled));
      btn.title = enabled ? "Remove from saved" : "Save poem";
      if ($("span", btn))
        $("span", btn).textContent = enabled ? "Saved" : "Save";
    }
    $(".top .saved").classList.toggle("has-saved", saves.size > 0);
  }
  let onChange = () => {};
  document.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-save]");
    if (!btn) return;
    const id = btn.dataset.save;
    const willSave = !saves.has(id);
    if (willSave) saves.add(id);
    else saves.delete(id);
    if (!storage.set(savedKey, JSON.stringify([...saves]))) {
      note("Storage is unavailable. Changes last only on this page.");
    } else note(willSave ? "Saved on this device" : "Removed from saved poems");
    updateSaves();
    onChange();
  });
  function refresh() {
    saves = stored();
    updateSaves();
    onChange();
  }
  window.addEventListener("storage", (ev) => {
    if (ev.key == null || ev.key === savedKey) refresh();
  });
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) refresh();
  });
  updateSaves();
  const leaves = $$(".leaf");
  let featured = 0;
  function slide(delta) {
    featured = (featured + delta + leaves.length) % leaves.length;
    leaves.forEach((leaf, n) => {
      leaf.hidden = n !== featured;
    });
    $("#current").textContent = String(featured + 1).padStart(2, "0");
  }
  $$("[data-slide]").forEach((btn) =>
    btn.addEventListener("click", () => slide(Number(btn.dataset.slide))),
  );
  $(".feature")?.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    const focus = ev.target.closest(".leaf");
    ev.preventDefault();
    slide(ev.key === "ArrowLeft" ? -1 : 1);
    if (focus) leaves[featured].focus();
  });
  let catalog;
  const data = () =>
    (catalog ??= fetch("/assets/index.json", { cache: "no-cache" }).then(
      (v) => {
        if (!v.ok) throw Error();
        return v.json();
      },
    ));
  const view = $('[data-library="all"], [data-library="saved"]');
  const reader = $("[data-poem]");
  const saved = view?.dataset.library === "saved";
  const form = $("#filters");
  const filters = ["q", "collection", "theme", "sort"];
  function context() {
    // Keep campaign parameters and unrelated URL data out of poem links.
    const search = new URLSearchParams(location.search);
    const params = new URLSearchParams();
    for (const name of [...filters, "show", "from"]) {
      if (search.get(name)) params.set(name, search.get(name));
    }
    return params;
  }
  function archiveContext() {
    const query = context();
    query.delete("from");
    if (saved || query.size) query.set("from", saved ? "saved" : "archive");
    return query;
  }
  // The anchor stays canonical for crawling, copying, and opening in another tab.
  // Carry the active reading order only when continuing in the same tab.
  document.addEventListener("click", (ev) => {
    if (
      ev.defaultPrevented ||
      ev.button !== 0 ||
      ev.metaKey ||
      ev.ctrlKey ||
      ev.altKey ||
      ev.shiftKey
    )
      return;
    const link = ev.target.closest("a[data-collection], #results .card a");
    if (!link || !link.pathname.startsWith("/poetry/")) return;
    const params = link.dataset.collection
      ? new URLSearchParams({ collection: link.dataset.collection })
      : archiveContext();
    if (!params.size) return;
    ev.preventDefault();
    location.assign(link.pathname + "?" + params.toString());
  });
  const normalize = (s) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['’‘]/g, "")
      .toLocaleLowerCase("en")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  const searchText = new WeakMap();
  function searchable(poem) {
    if (!searchText.has(poem)) {
      searchText.set(
        poem,
        normalize(poem.title + " " + poem.text + " " + poem.themes.join(" ")),
      );
    }
    return searchText.get(poem);
  }
  const openings = new WeakMap();
  function excerpt(card, poem, query) {
    const paragraph = $("p", card);
    if (openings.has(paragraph)) {
      paragraph.replaceChildren(...openings.get(paragraph));
      openings.delete(paragraph);
    }
    if (query.length < 3 || normalize(poem.title).includes(query)) return;
    // Locate the matching words in the original text, preserving spelling,
    // punctuation and curly apostrophes even for an accent-insensitive query.
    const words = [
      ...poem.text.matchAll(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’‘]*/gu),
    ];
    const normalized = words.map((word) => normalize(word[0])).join(" ");
    const offset = normalized.indexOf(query);
    if (offset < 0) return;
    const first = normalized.slice(0, offset).split(" ").length - 1;
    const last = first + query.split(" ").length - 1;
    if (!words[first] || !words[last]) return;
    const start = first > 6 ? words[first - 6].index : 0;
    const end = words[last + 7]?.index;
    const mark = document.createElement("mark");
    mark.textContent = poem.text.slice(
      words[first].index,
      words[last].index + words[last][0].length,
    );
    openings.set(paragraph, [...paragraph.childNodes]);
    paragraph.replaceChildren(
      (start ? "… " : "") + poem.text.slice(start, words[first].index),
      mark,
      poem.text
        .slice(words[last].index + words[last][0].length, end)
        .trimEnd() + (end ? " …" : ""),
    );
  }
  function filter(index, params, onlySaved) {
    const q = normalize(params.get("q") || ""),
      theme = params.get("theme"),
      c = params.get("collection");
    const members = index.sequences[c];
    let rows = index.poems.filter(
      (p) =>
        (!onlySaved || saves.has(p.slug)) &&
        (!c || (Array.isArray(members) && members.includes(p.slug))) &&
        (!theme || p.themes.includes(theme)) &&
        (!q || searchable(p).includes(q)),
    );
    if (params.get("sort") === "title")
      rows.sort((a, b) => a.title.localeCompare(b.title, "en"));
    if (params.get("sort") === "oldest") rows.reverse();
    return rows;
  }
  function poemURL(p, params) {
    const q = params.toString();
    return "/poetry/" + p.slug + "/" + (q ? "?" + q : "");
  }
  let currentRows;
  if (view) {
    const results = $("#results"),
      cards = new Map(
        $$("[data-id]", results).map((node) => [node.dataset.id, node]),
      );
    const more = $("#more"),
      clear = $("#clear"),
      info = $(".result-info");
    $(".random", info).hidden = true;
    const params = () => {
      const out = new URLSearchParams();
      for (const k of filters) {
        const v = form.elements.namedItem(k).value.trim();
        if (v) out.set(k, v);
      }
      return out;
    };
    const resetFromURL = () => {
      const url = new URLSearchParams(location.search);
      for (const k of filters) {
        const field = form.elements.namedItem(k);
        field.value = url.get(k) || "";
        if (field.selectedIndex === -1) field.selectedIndex = 0;
      }
    };
    resetFromURL();
    let draw,
      loading = false;
    function showSavedState(empty) {
      if (!saved) return;
      form.hidden = empty;
      info.hidden = empty;
      $("#no-saves").hidden = !empty;
    }
    function fallback() {
      form.hidden = info.hidden = more.hidden = true;
      $("#empty").hidden = true;
      // The HTML contains the complete index. Offer every matching card even
      // when the search request fails or a cached index predates a release.
      draw = () => {
        const visible = [...cards.values()].filter(
          (node) => !saved || saves.has(node.dataset.id),
        );
        results.replaceChildren(...visible);
        results.classList.add("ready");
        updateSaves(results);
        if (saved) $("#no-saves").hidden = visible.length > 0;
      };
      draw();
      note("Search is unavailable. You can still browse the poems.");
    }
    function start() {
      if (draw) {
        draw();
        return;
      }
      if (loading) return;
      if (saved && !saves.size) {
        results.replaceChildren();
        results.classList.add("ready");
        showSavedState(true);
        return;
      }
      loading = true;
      data()
        .then((index) => {
          if (
            index.poems.length !== cards.size ||
            index.poems.some((p) => !cards.has(p.slug))
          ) {
            fallback();
            return;
          }
          draw = () => {
            const query = params();
            currentRows = filter(index, query, saved);
            const n = currentRows.length;
            const limit = Math.max(
              18,
              Number(new URLSearchParams(location.search).get("show")) || 18,
            );
            clear.hidden = !filters.some((k) => query.has(k));
            $("#count").textContent = n + (n === 1 ? " poem" : " poems");
            $(".random").hidden = !n;
            const noSaves =
              saved && !index.poems.some((p) => saves.has(p.slug));
            $("#empty").hidden = !!n || noSaves;
            showSavedState(noSaves);
            more.hidden = n <= limit;
            const term = normalize(query.get("q") || "");
            const visible = currentRows.slice(0, limit).map((p) => {
              const card = cards.get(p.slug);
              excerpt(card, p, term);
              return card;
            });
            const focused = results.contains(document.activeElement)
              ? document.activeElement
              : null;
            const i = focused
              ? Array.from(results.children).indexOf(focused.closest(".card"))
              : -1;
            results.replaceChildren(...visible);
            updateSaves(results);
            if (focused)
              (focused.isConnected
                ? focused
                : visible[Math.min(i, n - 1)]?.querySelector("button") ||
                  (noSaves ? $("#no-saves a") : $("#find"))
              ).focus({ preventScroll: true });
            results.classList.add("ready");
          };
          function apply(event, show = 18) {
            event?.preventDefault();
            const query = params();
            if (show > 18) query.set("show", show);
            const url = location.pathname + (query.size ? "?" + query : "");
            history.replaceState(null, "", url);
            draw();
          }
          form.addEventListener("submit", apply);
          form.addEventListener("input", apply);
          clear.addEventListener("click", () => {
            form.reset();
            apply();
            $("#find").focus();
          });
          more.addEventListener("click", () => {
            const old = results.childElementCount;
            apply(null, old + 18);
            results.children[old]
              ?.querySelector("a")
              ?.focus({ preventScroll: true });
          });
          draw();
          if (location.hash === "#find") $("#find").focus();
        })
        .catch(fallback);
    }
    onChange = () => {
      resetFromURL();
      start();
    };
    addEventListener("popstate", onChange);
    start();
  }
  $(".random")?.addEventListener("click", async (ev) => {
    ev.preventDefault();
    try {
      const rows = currentRows || (await data()).poems;
      const context = view ? archiveContext() : new URLSearchParams();
      if (rows.length)
        location.assign(
          poemURL(rows[Math.floor(Math.random() * rows.length)], context),
        );
    } catch {
      location.assign("/poetry/");
    }
  });
  if (reader) {
    const p = context();
    const key = reader.dataset.poem;
    if (p.has("collection") || p.has("from")) {
      const target = p.get("collection");
      const groupLink =
        !p.has("from") &&
        target &&
        $$(".details a").find(
          (link) => link.pathname === "/collections/" + target + "/",
        );
      if (groupLink) {
        $("#return").href = groupLink.href;
        $("#return").dataset.collection = target;
        $("#return").lastChild.textContent = " " + groupLink.textContent;
      }
      data()
        .then((index) => {
          const fromArchive =
            p.get("from") === "archive" || p.get("from") === "saved";
          let rows, back, label;
          if (fromArchive) {
            const held = p.get("from") === "saved";
            rows = filter(index, p, held);
            const q = new URLSearchParams(p);
            q.delete("from");
            back = (held ? "/saved/" : "/poetry/") + (q.size ? "?" + q : "");
            label = held ? "Saved poems" : "Back to poems";
          } else {
            if (!groupLink || !Array.isArray(index.sequences[target])) return;
            rows = index.sequences[target].map((s) =>
              index.poems.find((v) => v.slug === s),
            );
          }
          const n = rows.findIndex((v) => v.slug === key);
          if (fromArchive) {
            $("#return").href = back;
            $("#return").lastChild.textContent = " " + label;
          }
          if (n < 0) return;
          const nav = $("#turns");
          nav.replaceChildren();
          for (const [rel, pos] of [
            ["prev", n - 1],
            ["next", n + 1],
          ]) {
            if (!rows[pos]) continue;
            const a = document.createElement("a"),
              span = document.createElement("span"),
              title = document.createElement("b");
            a.rel = rel;
            a.href = poemURL(rows[pos], p);
            title.textContent = rows[pos].title;
            span.textContent =
              rel === "prev" ? "← Previous poem" : "Next poem →";
            span.append(title);
            a.append(span);
            nav.append(a);
          }
        })
        .catch(() => {});
    }
    let size = Math.max(
      0,
      Math.min(4, Number(storage.get("crown.type") ?? 1) || 0),
    );
    let plain = storage.get("crown.plain") === "true";
    function render() {
      reader.dataset.size = String(size);
      reader.classList.toggle("plain", plain);
      $("#smaller").disabled = size === 0;
      $("#larger").disabled = size === 4;
      $("#plain").setAttribute("aria-pressed", String(plain));
    }
    render();
    for (const id of ["smaller", "larger", "plain"]) {
      $("#" + id).addEventListener("click", () => {
        if (id === "plain") plain = !plain;
        else size += id === "smaller" ? -1 : 1;
        storage.set("crown.type", String(size));
        storage.set("crown.plain", String(plain));
        render();
      });
    }
    $("#share").addEventListener("click", async () => {
      const url = $('link[rel="canonical"]').href;
      try {
        if (navigator.share) {
          await navigator.share({ title: $("h1").textContent, url });
          return;
        }
      } catch (error) {
        if (error.name === "AbortError") return;
      }
      try {
        await navigator.clipboard.writeText(url);
        note("Poem link copied");
      } catch {
        window.prompt("Copy this poem link", url);
      }
    });
  }
})();
