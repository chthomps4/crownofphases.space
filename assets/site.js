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
  function updateSaves() {
    for (const btn of $$("[data-save]")) {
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
  window.addEventListener("storage", refresh);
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
    (catalog ??= fetch("/assets/index.json").then((v) => {
      if (!v.ok) throw Error();
      return v.json();
    }));
  const view = $("[data-library]");
  const reader = $("[data-poem]");
  const saved = view?.dataset.library === "saved";
  const form = $("#filters");
  const normalize = (s) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['’‘]/g, "")
      .toLocaleLowerCase("en")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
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
        (!q ||
          normalize(p.title + " " + p.text + " " + p.themes.join(" ")).includes(
            q,
          )),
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
      keys = ["q", "collection", "theme", "sort"];
    const params = () => {
      const out = new URLSearchParams();
      for (const k of keys) {
        const v = form.elements.namedItem(k).value.trim();
        if (v) out.set(k, v);
      }
      return out;
    };
    const resetFromURL = () => {
      const url = new URLSearchParams(location.search);
      for (const k of keys) {
        const field = form.elements.namedItem(k);
        field.value = url.get(k) || "";
        if (field.selectedIndex === -1) field.selectedIndex = 0;
      }
    };
    resetFromURL();
    data()
      .then((index) => {
        function draw() {
          const query = params();
          currentRows = filter(index, query, saved);
          const n = currentRows.length;
          const limit = Math.max(
            18,
            Number(new URLSearchParams(location.search).get("show")) || 18,
          );
          if (limit > 18) query.set("show", String(limit));
          clear.hidden = !keys.some((k) => query.has(k));
          $("#count").textContent = n + (n === 1 ? " poem" : " poems");
          $(".random").hidden = !n;
          const noSaves = saved && !index.poems.some((p) => saves.has(p.slug));
          $("#empty").hidden = !!n || noSaves;
          if (saved) $("#no-saves").hidden = !noSaves;
          more.hidden = n <= limit;
          query.set("from", saved ? "saved" : "archive");
          const visible = currentRows.slice(0, limit).map((p) => {
            const node = cards.get(p.slug);
            $("h3 a", node).href = poemURL(p, query);
            return node;
          });
          const focused = results.contains(document.activeElement)
            ? document.activeElement
            : null;
          const i = focused
            ? Array.from(results.children).indexOf(focused.closest(".card"))
            : -1;
          results.replaceChildren(...visible);
          if (focused)
            (focused.isConnected
              ? focused
              : visible[Math.min(i, n - 1)]?.querySelector("button") ||
                $("#find")
            ).focus({ preventScroll: true });
          results.classList.add("ready");
        }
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
        onChange = () => {
          resetFromURL();
          draw();
        };
        addEventListener("popstate", onChange);
        draw();
        if (location.hash === "#find") $("#find").focus();
      })
      .catch(() => {
        form.hidden = true;
        note("Search is unavailable. Reload to try again.");
        if (saved) results.textContent = "Reload to see saved poems.";
      });
  }
  $(".random")?.addEventListener("click", async (ev) => {
    ev.preventDefault();
    try {
      const rows = currentRows || (await data()).poems;
      const context = new URLSearchParams(view ? location.search : "");
      if (view) context.set("from", saved ? "saved" : "archive");
      if (rows.length)
        location.assign(
          poemURL(rows[Math.floor(Math.random() * rows.length)], context),
        );
    } catch {
      location.assign("/poetry/");
    }
  });
  if (reader) {
    const p = new URLSearchParams(location.search);
    const key = reader.dataset.poem;
    if (p.has("collection") || p.has("from")) {
      data()
        .then((index) => {
          const fromArchive =
            p.get("from") === "archive" || p.get("from") === "saved";
          const target = p.get("collection");
          let rows, back, label;
          if (fromArchive) {
            const held = p.get("from") === "saved";
            rows = filter(index, p, held);
            const q = new URLSearchParams(p);
            q.delete("from");
            back = (held ? "/saved/" : "/poetry/") + (q.size ? "?" + q : "");
            label = held ? "Saved poems" : "Back to poems";
          } else {
            if (!Array.isArray(index.sequences[target])) return;
            rows = index.sequences[target].map((s) =>
              index.poems.find((v) => v.slug === s),
            );
            label = $$(".details a").find(
              (a) => a.pathname === "/collections/" + target + "/",
            )?.textContent;
            if (!label) return;
            back = "/collections/" + target + "/";
          }
          const n = rows.findIndex((v) => v.slug === key);
          $("#return").href = back;
          $("#return").lastChild.textContent = " " + label;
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
