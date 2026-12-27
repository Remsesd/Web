/* Đám Này prototype — hash-routed frontend, localStorage data, no backend. */
(function () {
  const DN = window.DN;
  const t = (key, vars) => DN.t(key, vars);
  const loc = (value) => DN.loc(value);
  const C = DN.content;
  const brand = window.DAMNAY_BRAND;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const ICONS = {
    home: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.3"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.3"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.3"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.3"/>',
    games: '<path d="M7 8h10a4 4 0 0 1 3.8 5.2l-1 4a2.4 2.4 0 0 1-4.2 1L14 16h-4l-1.6 2.2a2.4 2.4 0 0 1-4.2-1l-1-4A4 4 0 0 1 7 8Z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r=".8" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13.5" r=".8" fill="currentColor" stroke="none"/>',
    ai: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><ellipse cx="12" cy="12" rx="10.5" ry="4" transform="rotate(-35 12 12)"/>',
    community: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.2a3 3 0 0 1 0 5.6"/><path d="M17 14a5 5 0 0 1 3.5 5"/>',
    projects: '<path d="M12 3 21 8l-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
    updates: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    external: '<path d="M8 16 16 8M9 8h7v7"/>',
    play: '<path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" stroke="none"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    send: '<path d="M4 12 20 4l-5.5 16-2.8-6.7L4 12Z"/>',
    copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    bookmark: '<path d="M6.5 4.5h11v15l-5.5-3.6-5.5 3.6v-15Z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7.8a4 4 0 0 1 7 2.6C19 15.6 12 20 12 20Z"/>',
    comment: '<path d="M20 15a2 2 0 0 1-2 2H8l-4 3V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".9" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    file: '<path d="M7 3h7l4 4v14H7V3Z"/><path d="M14 3v4h4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    reset: '<path d="M4 4v5h5"/><path d="M4.5 9a8 8 0 1 1 1.8 8.4"/>',
    memes: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4 4 3 3-2 4 3"/>',
    audio: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>'
  };

  function icon(name, cls) {
    return (
      `<svg class="${cls || "icon"}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" ` +
      `stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg>`
    );
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function normText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function fmtBytes(bytes) {
    const n = Number(bytes) || 0;
    const locale = DN.i18n.getLang() === "vi" ? "vi-VN" : "en-US";
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`;
    if (n >= 1024) return `${(n / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} KB`;
    return `${n} B`;
  }

  const KEYS = {
    community: "damnay:community:v1",
    ai: "damnay:ai:v1",
    game: "damnay:game:v1"
  };

  function readJSON(key, validate) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return undefined;
      const data = JSON.parse(raw);
      return validate && !validate(data) ? undefined : data;
    } catch (_) {
      return undefined;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      /* Storage can be unavailable; this visit still works in memory. */
    }
  }

  function removeKey(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  const state = {
    posts: [],
    chats: [],
    activeChatId: null,
    gameBest: null,
    pending: null,
    route: null,
    routeAbort: null,
    routeCleanup: []
  };

  /* ----- Data loading & validation --------------------------------------- */

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function seedPosts() {
    return clone(C.seedCommunityPosts);
  }

  const POST_CATS = ["discussion", "question", "showcase", "feedback"];

  function validText(value) {
    if (typeof value === "string") {
      const s = value.trim();
      return s ? value : null;
    }
    if (value && typeof value === "object") {
      const vi = typeof value.vi === "string" ? value.vi.trim() : "";
      const en = typeof value.en === "string" ? value.en.trim() : "";
      if (vi && en) return { vi: value.vi, en: value.en };
    }
    return null;
  }

  function normalizeCommunity(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.posts)) return null;
    const posts = [];
    for (const p of raw.posts) {
      if (!p || typeof p !== "object") continue;
      const title = validText(p.title);
      const body = validText(p.body);
      if (typeof p.id !== "string" || !p.id || !title || !body) continue;
      const comments = [];
      if (Array.isArray(p.comments)) {
        for (const c of p.comments) {
          if (!c || typeof c !== "object" || typeof c.id !== "string" || !c.id) continue;
          const text = validText(c.text);
          if (!text) continue;
          comments.push({
            id: c.id,
            authorRole: c.authorRole === "you" ? "you" : "sample",
            createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
            text
          });
        }
      }
      posts.push({
        id: p.id,
        seed: Boolean(p.seed),
        authorRole: p.authorRole === "you" ? "you" : "sample",
        category: POST_CATS.includes(p.category) ? p.category : "discussion",
        createdAt: typeof p.createdAt === "string" ? p.createdAt : new Date().toISOString(),
        title,
        body,
        likes: Math.max(0, Number(p.likes) || 0),
        liked: Boolean(p.liked),
        bookmarked: Boolean(p.bookmarked),
        comments
      });
    }
    return posts.length ? posts : null;
  }

  function loadCommunity() {
    const raw = readJSON(KEYS.community);
    const posts = raw === undefined ? null : normalizeCommunity(raw);
    if (posts) return posts;
    const seeds = seedPosts();
    writeJSON(KEYS.community, { posts: seeds });
    return seeds;
  }

  function saveCommunity() {
    writeJSON(KEYS.community, { posts: state.posts });
  }

  function normalizeAI(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.conversations)) return { conversations: [] };
    const conversations = [];
    for (const c of raw.conversations) {
      if (!c || typeof c !== "object" || typeof c.id !== "string" || !c.id || !Array.isArray(c.messages)) continue;
      const messages = [];
      for (const m of c.messages) {
        if (!m || typeof m !== "object") continue;
        if (m.role === "user" && typeof m.text === "string" && m.text.trim()) {
          messages.push({ role: "user", text: m.text, at: typeof m.at === "number" ? m.at : Date.now() });
        } else if (m.role === "assistant") {
          const rule = Object.prototype.hasOwnProperty.call(C.aiReplies, m.rule) ? m.rule : "fallback";
          messages.push({ role: "assistant", rule, at: typeof m.at === "number" ? m.at : Date.now() });
        }
      }
      if (!messages.length) continue;
      conversations.push({
        id: c.id,
        createdAt: typeof c.createdAt === "number" ? c.createdAt : Date.now(),
        updatedAt: typeof c.updatedAt === "number" ? c.updatedAt : Date.now(),
        messages
      });
    }
    return { conversations };
  }

  function loadAI() {
    const raw = readJSON(KEYS.ai);
    if (raw === undefined) return { conversations: [] };
    const valid = normalizeAI(raw);
    if (Array.isArray(raw.conversations) && raw.conversations.length && !valid.conversations.length) {
      writeJSON(KEYS.ai, valid);
    }
    return valid;
  }

  function saveChats() {
    writeJSON(KEYS.ai, { conversations: state.chats });
  }

  function loadGameBest() {
    const raw = readJSON(KEYS.game);
    if (!raw || typeof raw !== "object") return null;
    const moves = Number(raw.moves);
    if (!Number.isFinite(moves) || moves < 8) return null;
    return { moves: Math.round(moves), time: Math.max(0, Math.round(Number(raw.time) || 0)) };
  }

  /* ----- Shared display helpers ------------------------------------------ */

  function pill(status, extra) {
    const key = "status." + status;
    return `<span class="pill pill--${status}${extra ? " " + extra : ""}"><span class="pill__dot" aria-hidden="true"></span>${t(key)}</span>`;
  }

  function authorName(role) {
    return role === "you" ? t("community.you") : t("community.sampleAuthor");
  }

  function postExcerpt(post) {
    const body = loc(post.body).replace(/\s+/g, " ").trim();
    return body.length > 180 ? body.slice(0, 177).trimEnd() + "…" : body;
  }

  function resetBoxHtml() {
    return (
      '<div class="reset-box" data-reset-box>' +
        `<button class="btn btn--outline btn--sm btn--danger" type="button" data-reset="ask">${t("profile.reset")}</button>` +
        '<div class="reset-box__confirm" hidden>' +
          `<span class="reset-box__question">${t("profile.resetConfirm")}</span>` +
          `<button class="btn btn--danger btn--sm" type="button" data-reset="confirm">${t("profile.resetYes")}</button>` +
          `<button class="btn btn--ghost btn--sm" type="button" data-reset="cancel">${t("profile.resetNo")}</button>` +
        "</div>" +
      "</div>"
    );
  }

  /* ----- Chrome: catalog drawer + contextual area tabs ------------------- */

  function activeAreaId() {
    if (state.route && state.route.area) return state.route.area;
    const seg = state.route && state.route.segments;
    const id = seg && seg[0];
    return C.areas.some((a) => a.id === id) ? id : null;
  }

  function curHash() {
    const h = location.hash || "#/";
    if (!h.startsWith("#/")) return "#/";
    return h === "#/" ? h : h.replace(/\/+$/, "");
  }

  function isSubActive(href) {
    return curHash() === href;
  }

  function catalogLinks() {
    const community = C.areas.find((a) => a.id === "community");
    const subLink = (href, iconName) => {
      const sub = community.subs.find((s) => s.href === href);
      return sub ? { href, labelKey: sub.labelKey, icon: iconName } : null;
    };
    const dev = [{ href: "#/", labelKey: "areas.overview", icon: "home" }].concat(
      C.areas.filter((a) => a.id !== "community").map((a) => ({ href: a.href, labelKey: a.labelKey, icon: a.icon, area: a.id }))
    );
    const comm = [
      subLink("#/community", "community"),
      subLink("#/memes", "memes"),
      subLink("#/audio", "audio"),
      subLink("#/video", "video"),
      subLink("#/community/saved", "bookmark")
    ].filter(Boolean);
    return { dev, comm };
  }

  function activeCatalogHref(groups) {
    const hash = curHash();
    const all = groups.dev.concat(groups.comm);
    if (state.route && state.route.name === "home") return "#/";
    if (all.some((l) => l.href === hash)) return hash;
    const area = C.areas.find((a) => a.id === activeAreaId());
    if (area && all.some((l) => l.href === area.href)) return area.href;
    return null;
  }

  function catalogGroupHtml(labelKey, links, activeHref) {
    return (
      '<div class="catalog-group">' +
        `<p class="catalog-label">${t(labelKey)}</p>` +
        '<ul class="catalog-list" role="list">' +
        links
          .map((link) => {
            const active = link.href === activeHref;
            return (
              `<li><a class="catalog-link catalog-link--${link.area || "home"}${active ? " is-active" : ""}" href="${link.href}"${active ? ' aria-current="page"' : ""}>` +
                `${icon(link.icon)}<span>${t(link.labelKey)}</span>` +
              "</a></li>"
            );
          })
          .join("") +
        "</ul>" +
      "</div>"
    );
  }

  function renderNav(route) {
    const groups = catalogLinks();
    const activeHref = activeCatalogHref(groups);
    const catalogNav = $("#catalog-nav");
    if (catalogNav) {
      catalogNav.innerHTML =
        catalogGroupHtml("catalog.dev", groups.dev, activeHref) +
        catalogGroupHtml("catalog.community", groups.comm, activeHref);
    }

    const aboutLink = $("#catalog-about");
    if (aboutLink) {
      const onAbout = route.path === "/about";
      aboutLink.classList.toggle("is-active", onAbout);
      if (onAbout) aboutLink.setAttribute("aria-current", "page");
      else aboutLink.removeAttribute("aria-current");
    }

    const activeArea = C.areas.find((a) => a.id === activeAreaId());
    const tabs = $("#area-tabs");
    if (tabs) {
      if (!activeArea) {
        tabs.hidden = true;
        tabs.innerHTML = "";
      } else {
        const anyActive = activeArea.subs.some((s) => isSubActive(s.href));
        tabs.hidden = false;
        tabs.innerHTML =
          '<div class="area-tabs__inner">' +
          activeArea.subs
            .map((sub, i) => {
              const active = isSubActive(sub.href) || (!anyActive && i === 0);
              return `<a class="area-tab area-tab--${activeArea.id}${active ? " is-active" : ""}" href="${sub.href}"${active ? ' aria-current="page"' : ""}>${t(sub.labelKey)}</a>`;
            })
            .join("") +
          "</div>";
      }
    }

    const ctx = $("#topbar-context");
    if (ctx) {
      let label = t("areas.overview");
      if (activeArea) label = t(activeArea.labelKey);
      else if (route.path === "/about") label = t("nav.about");
      else if (route.name === "notfound") label = t("notfound.title");
      ctx.innerHTML = `<span class="topbar__crumb">${esc(brand.name)}</span><span class="topbar__sep" aria-hidden="true">/</span><span class="topbar__where">${esc(label)}</span>`;
    }
  }

  /* Catalog drawer */
  const catalogLayer = $("#catalog-layer");
  const catalogToggle = $("#catalog-toggle");
  const catalogDrawer = $("#catalog-drawer");

  function openCatalog() {
    if (!catalogLayer) return;
    closeSearch(false);
    setProfileOpen(false);
    catalogLayer.hidden = false;
    catalogToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("is-catalog-open");
    const closeBtn = $("#catalog-close", catalogDrawer);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closeCatalog(restoreFocus) {
    if (!catalogLayer || catalogLayer.hidden) return;
    catalogLayer.hidden = true;
    catalogToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("is-catalog-open");
    if (restoreFocus !== false) catalogToggle.focus({ preventScroll: true });
  }

  /* ----- Profile popover ------------------------------------------------- */

  const profileTrigger = $("#profile-trigger");
  const profilePop = $("#profile-pop");

  function profilePopupHtml() {
    return (
      '<div class="profile-card">' +
        `<div class="profile-card__head"><span class="avatar" aria-hidden="true">NC</span><div><p class="profile-card__name">${esc(brand.founder)}</p><p class="profile-card__role">${t("profile.role")}</p></div></div>` +
        `<p class="profile-card__note">${t("profile.note")}</p>` +
        '<div class="profile-links">' +
          `<a class="profile-link" href="#/about">${icon("info")}<span>${t("profile.about")}</span></a>` +
          `<a class="profile-link" href="${esc(brand.links.discord)}" target="_blank" rel="noopener noreferrer">${icon("community")}<span>${t("profile.discord")}</span>${icon("external", "icon icon--sm")}</a>` +
          `<a class="profile-link" href="${esc(brand.links.github)}" target="_blank" rel="noopener noreferrer">${icon("projects")}<span>${t("profile.github")}</span>${icon("external", "icon icon--sm")}</a>` +
        "</div>" +
        `<div class="profile-card__reset">${resetBoxHtml()}</div>` +
      "</div>"
    );
  }

  function renderProfilePopover() {
    profilePop.innerHTML = profilePopupHtml();
  }

  function setProfileOpen(open, focusInside) {
    profilePop.hidden = !open;
    profileTrigger.setAttribute("aria-expanded", String(open));
    profileTrigger.classList.toggle("is-open", open);
    if (open && focusInside) {
      const first = profilePop.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    }
  }

  /* ----- Toast ----------------------------------------------------------- */

  let toastTimer = 0;
  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  function copyText(text) {
    const fallback = () => {
      try {
        const ta = document.createElement("textarea");
        ta.className = "clip-helper";
        ta.value = text;
        ta.setAttribute("readonly", "");
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        return ok;
      } catch (_) {
        return false;
      }
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        return navigator.clipboard.writeText(text).then(() => true).catch(() => fallback());
      } catch (_) {
        return Promise.resolve(fallback());
      }
    }
    return Promise.resolve(fallback());
  }

  /* ----- Global search --------------------------------------------------- */

  const searchLayer = $("#search-layer");
  const searchInput = $("#search-input");
  const searchResults = $("#search-results");
  let searchReturnFocus = null;

  function buildSearchEntries() {
    const entries = [];
    C.areas.forEach((area) => {
      entries.push({
        title: t(area.labelKey),
        desc: t(area.descKey),
        href: area.href,
        group: t("nav.areas")
      });
    });
    C.games.forEach((game) => {
      entries.push({
        title: loc(game.title),
        desc: loc(game.summary),
        href: "#/games/" + game.id,
        group: t("areas.games")
      });
    });
    entries.push({
      title: t("ai.toolsTitle"),
      desc: t("ai.toolsLead"),
      href: "#/ai/tools",
      group: t("areas.ai")
    });
    C.projects.forEach((project) => {
      entries.push({
        title: loc(project.title),
        desc: loc(project.summary),
        href: "#/projects/" + project.id,
        group: t("areas.projects")
      });
    });
    C.updates.forEach((update) => {
      entries.push({
        title: loc(update.title),
        desc: loc(update.summary),
        href: "#/updates/" + update.id,
        group: t("areas.updates")
      });
    });
    state.posts.forEach((post) => {
      entries.push({
        title: loc(post.title),
        desc: postExcerpt(post),
        href: "#/community/post/" + post.id,
        group: t("areas.community")
      });
    });
    [["memes", "meme"], ["audio", "audio"], ["video", "video"]].forEach(([slug, kind]) => {
      entries.push({
        title: t("media." + kind + ".title"),
        desc: t("media." + kind + ".lead"),
        href: "#/" + slug,
        group: t("areas.community")
      });
    });
    entries.push({
      title: t("about.title"),
      desc: t("about.lead"),
      href: "#/about",
      group: t("about.title")
    });
    return entries;
  }

  function renderSearchResults(query) {
    const entries = buildSearchEntries();
    const tokens = normText(query).split(/\s+/).filter(Boolean);
    let matches = entries;
    if (tokens.length) {
      const scored = [];
      entries.forEach((entry) => {
        const hay = normText(`${entry.title} ${entry.desc} ${entry.group}`);
        const title = normText(entry.title);
        if (!tokens.every((token) => hay.includes(token))) return;
        scored.push({ entry, rank: tokens.every((token) => title.includes(token)) ? 0 : 1 });
      });
      scored.sort((a, b) => a.rank - b.rank);
      matches = scored.map((s) => s.entry);
    } else {
      matches = entries.slice(0, 10);
    }
    if (!matches.length) {
      searchResults.innerHTML =
        '<div class="empty-state empty-state--compact">' +
          `<div class="empty-state__icon">${icon("search")}</div>` +
          `<h3>${t("search.emptyTitle")}</h3><p>${t("search.emptyBody")}</p>` +
        "</div>";
      return;
    }
    const groups = [];
    matches.slice(0, 24).forEach((entry) => {
      let g = groups.find((x) => x.name === entry.group);
      if (!g) {
        g = { name: entry.group, items: [] };
        groups.push(g);
      }
      g.items.push(entry);
    });
    searchResults.innerHTML =
      `<p class="search-count" role="status">${t(query && query.trim() ? "search.count" : "search.suggested", { n: matches.length })}</p>` +
      groups
        .map(
          (g) =>
            `<div class="search-group"><p class="search-group__label">${esc(g.name)}</p>` +
            g.items
              .map(
                (item) =>
                  `<a class="search-result" href="${esc(item.href)}">` +
                    `<span class="search-result__body"><strong>${esc(item.title)}</strong><span>${esc(item.desc)}</span></span>` +
                    icon("arrow", "icon icon--sm") +
                  "</a>"
              )
              .join("") +
            "</div>"
        )
        .join("") +
      `<p class="search-hint">${t("search.hint")}</p>`;
  }

  function openSearch() {
    setProfileOpen(false);
    closeCatalog(false);
    searchReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    searchLayer.hidden = false;
    document.body.classList.add("is-search-open");
    searchInput.value = "";
    renderSearchResults("");
    searchInput.focus({ preventScroll: true });
  }

  function closeSearch(restoreFocus) {
    if (searchLayer.hidden) return;
    searchLayer.hidden = true;
    document.body.classList.remove("is-search-open");
    if (restoreFocus !== false && searchReturnFocus && document.contains(searchReturnFocus)) {
      searchReturnFocus.focus({ preventScroll: true });
    }
    searchReturnFocus = null;
  }

  /* ----- Language & static bindings -------------------------------------- */

  function applyStaticI18n() {
    const lang = DN.i18n.getLang();
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    $$("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    $$("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    $$("[data-brand-name]").forEach((el) => {
      el.textContent = brand.name;
    });
    $$("[data-brand-stage]").forEach((el) => {
      el.textContent = loc(brand.stage);
    });
    $$("[data-brand-mark]").forEach((el) => {
      el.setAttribute("src", brand.mark);
    });
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", `${brand.name} — ${loc(brand.tagline)}. ${loc(brand.description)}`);
    $$(".lang-switch button").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });
    if (profileTrigger) profileTrigger.setAttribute("aria-label", t("profile.open"));
    if (!profilePop.hidden) renderProfilePopover();
    if (!searchLayer.hidden) renderSearchResults(searchInput.value);
  }

  function setLanguage(lang) {
    if (lang !== "en" && lang !== "vi") return;
    if (lang === DN.i18n.getLang()) return;
    const scrollY = window.scrollY;
    DN.i18n.setLang(lang, true);
    applyStaticI18n();
    renderProfilePopover();
    renderRoute({ preserveScroll: true, focus: false });
    // restore scroll after synchronous re-render
    window.scrollTo(0, scrollY);
  }

  /* ----- Home ------------------------------------------------------------ */

  function renderHome() {
    const featuredGame = C.games.find((g) => g.featured) || C.games[0];
    return (
      '<div class="view-home">' +
        '<section class="hero" aria-labelledby="home-title">' +
          '<div class="hero__copy">' +
            `<p class="stage-pill">${icon("ai", "icon icon--sm")}<span>${esc(loc(brand.stage))}</span></p>` +
            `<h1 id="home-title">${t("home.title")}</h1>` +
            `<p class="hero__lead">${t("home.lead")}</p>` +
            '<div class="hero__actions">' +
              `<a class="btn btn--primary" href="#/games/${featuredGame.id}">${icon("play")}<span>${t("home.cta.play")}</span></a>` +
              `<a class="btn btn--outline" href="#/projects"><span>${t("home.cta.projects")}</span>${icon("arrow")}</a>` +
            "</div>" +
          "</div>" +
          '<aside class="snapshot" aria-labelledby="snapshot-title">' +
            '<div class="snapshot__head">' +
              `<h2 id="snapshot-title">${t("home.snapshot.title")}</h2>` +
              `<p>${t("home.snapshot.note")}</p>` +
            "</div>" +
            '<ul class="snapshot__list" role="list">' +
              C.areas
                .map(
                  (area) =>
                    `<li><a class="snapshot__row snapshot__row--${area.id}" href="${area.href}">` +
                      `<span class="snapshot__icon">${icon(area.icon)}</span>` +
                      `<span class="snapshot__text"><strong>${t(area.labelKey)}</strong><span>${t(area.snapKey)}</span></span>` +
                      icon("arrow", "icon icon--sm snapshot__arrow") +
                    "</a></li>"
                )
                .join("") +
            "</ul>" +
          "</aside>" +
        "</section>" +

        '<section class="home-section" aria-labelledby="featured-title">' +
          '<div class="section-head">' +
            `<h2 id="featured-title">${t("home.featured.title")}</h2>` +
            `<p>${t("home.featured.lead")}</p>` +
          "</div>" +
          '<div class="feature-grid">' +

            '<article class="module module--games" aria-labelledby="mod-games-title">' +
              `<div class="module__head"><span class="area-tag area-tag--games">${icon("games", "icon icon--sm")}${t("areas.games")}</span><span class="module__badges">${pill("playable")}${pill("prototype")}</span></div>` +
              '<div class="module__body module__body--split">' +
                `<div class="module__art">${DN.game.previewTiles()}</div>` +
                '<div class="module__copy">' +
                  `<h3 id="mod-games-title">${esc(loc(featuredGame.title))}</h3>` +
                  `<p>${t("home.games.note")}</p>` +
                  '<div class="module__actions">' +
                    `<a class="btn btn--primary btn--sm" href="#/games/${featuredGame.id}">${icon("play")}${t("home.games.cta")}</a>` +
                    `<a class="text-link" href="#/games">${t("home.games.secondary")}${icon("arrow", "icon icon--sm")}</a>` +
                  "</div>" +
                "</div>" +
              "</div>" +
            "</article>" +

            '<article class="module module--ai" aria-labelledby="mod-ai-title">' +
              `<div class="module__head"><span class="area-tag area-tag--ai">${icon("ai", "icon icon--sm")}${t("areas.ai")}</span>${pill("simulated")}</div>` +
              '<div class="module__body">' +
                '<div class="chat-preview" aria-hidden="true">' +
                  `<p class="chat-preview__user">${t("home.ai.sampleUser")}</p>` +
                  `<p class="chat-preview__bot">${t("home.ai.sampleBot")}</p>` +
                "</div>" +
                `<h3 id="mod-ai-title" class="sr-only">${t("areas.ai")}</h3>` +
                `<p class="module__note">${t("home.ai.note")}</p>` +
                `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/ai">${t("home.ai.cta")}${icon("arrow", "icon icon--sm")}</a></div>` +
              "</div>" +
            "</article>" +

            '<article class="module module--community" aria-labelledby="mod-community-title">' +
              `<div class="module__head"><span class="area-tag area-tag--community">${icon("community", "icon icon--sm")}${t("areas.community")}</span><span class="pill pill--local"><span class="pill__dot"></span>${t("status.local")}</span></div>` +
              '<div class="module__body">' +
                `<h3 id="mod-community-title" class="sr-only">${t("areas.community")}</h3>` +
                '<ul class="mini-posts" role="list">' +
                state.posts
                  .slice(0, 2)
                  .map(
                    (post) =>
                      `<li><a class="mini-post" href="#/community/post/${esc(post.id)}">` +
                        `<span class="mini-post__meta">${t("community.cat." + post.category)} · ${esc(authorName(post.authorRole))}</span>` +
                        `<span class="mini-post__title">${esc(loc(post.title))}</span>` +
                        `<span class="mini-post__count">${icon("comment", "icon icon--sm")}${post.comments.length}</span>` +
                      "</a></li>"
                  )
                  .join("") +
                "</ul>" +
                '<ul class="mini-media" role="list">' +
                [["memes", "meme", "memes"], ["audio", "audio", "audio"], ["video", "video", "video"]]
                  .map(([slug, kind, iconName]) => {
                    const seedCount = (DN.media && DN.media.seeds ? DN.media.seeds : []).filter((s) => s.kind === kind).length;
                    return (
                      `<li><a class="mini-media__row" href="#/${slug}">` +
                        `${icon(iconName, "icon icon--sm")}<span>${t("media." + kind + ".title")}</span>` +
                        `<span class="mini-media__count" data-media-count="${kind}">${seedCount}</span>` +
                        icon("arrow", "icon icon--sm") +
                      "</a></li>"
                    );
                  })
                  .join("") +
                "</ul>" +
                `<p class="module__note">${t("home.community.note")}</p>` +
                `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/community">${t("home.community.cta")}${icon("arrow", "icon icon--sm")}</a></div>` +
              "</div>" +
            "</article>" +

            '<article class="module module--projects" aria-labelledby="mod-projects-title">' +
              `<div class="module__head"><span class="area-tag area-tag--projects">${icon("projects", "icon icon--sm")}${t("areas.projects")}</span></div>` +
              '<div class="module__body">' +
                `<h3 id="mod-projects-title" class="sr-only">${t("areas.projects")}</h3>` +
                '<ul class="project-mini" role="list">' +
                C.projects
                  .map(
                    (p) =>
                      `<li><a class="project-mini__row" href="#/projects/${p.id}">` +
                        `<span class="project-mini__main"><strong>${esc(loc(p.title))}</strong><span>${esc(loc(p.summary))}</span></span>` +
                        pill(p.status) +
                      "</a></li>"
                  )
                  .join("") +
                "</ul>" +
                `<p class="module__note">${t("home.projects.note")}</p>` +
                `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/projects">${t("home.projects.cta")}${icon("arrow", "icon icon--sm")}</a></div>` +
              "</div>" +
            "</article>" +

            '<article class="module module--updates" aria-labelledby="mod-updates-title">' +
              `<div class="module__head"><span class="area-tag area-tag--updates">${icon("updates", "icon icon--sm")}${t("areas.updates")}</span><span class="pill pill--sample"><span class="pill__dot"></span>${t("updates.sampleBadge")}</span></div>` +
              '<div class="module__body">' +
                `<h3 id="mod-updates-title" class="sr-only">${t("areas.updates")}</h3>` +
                '<ol class="update-mini" role="list">' +
                C.updates
                  .slice(0, 3)
                  .map(
                    (u) =>
                      `<li><a class="update-mini__row" href="#/updates/${u.id}">` +
                        `<span class="update-mini__date">${fmtDate(u.date)}</span>` +
                        `<span class="update-mini__main"><span class="update-mini__cat">${t("updates.cat." + u.category)}</span><strong>${esc(loc(u.title))}</strong></span>` +
                        icon("arrow", "icon icon--sm") +
                      "</a></li>"
                  )
                  .join("") +
                "</ol>" +
                `<p class="module__note">${t("home.updates.note")}</p>` +
                `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/updates">${t("home.updates.cta")}${icon("arrow", "icon icon--sm")}</a></div>` +
              "</div>" +
            "</article>" +

          "</div>" +
        "</section>" +

        '<section class="closing" aria-labelledby="closing-title">' +
          '<div class="closing__copy">' +
            `<h2 id="closing-title">${t("home.closing.title")}</h2>` +
            `<p>${t("home.closing.body")}</p>` +
          "</div>" +
          '<div class="closing__actions">' +
            `<a class="btn btn--primary" href="${esc(brand.links.discord)}" target="_blank" rel="noopener noreferrer">${t("home.closing.discord")}${icon("external")}</a>` +
            `<a class="btn btn--outline" href="${esc(brand.links.github)}" target="_blank" rel="noopener noreferrer">${t("home.closing.github")}${icon("external")}</a>` +
          "</div>" +
        "</section>" +
      "</div>"
    );
  }

  /* ----- Games ----------------------------------------------------------- */

  function gameCategoryLabel(cat) {
    return C.gameCategories[cat] ? loc(C.gameCategories[cat]) : cat;
  }

  function gamesListRow(game) {
    const playable = game.status === "playable";
    return (
      `<article class="game-row${playable ? " game-row--playable" : ""}">` +
        `<div class="game-row__thumb" aria-hidden="true">${icon("games")}</div>` +
        '<div class="game-row__body">' +
          `<div class="badges">${pill(game.status)}<span class="tag">${esc(gameCategoryLabel(game.category))}</span></div>` +
          `<h3><a href="#/games/${game.id}">${esc(loc(game.title))}</a></h3>` +
          `<p>${esc(loc(game.summary))}</p>` +
        "</div>" +
        '<div class="game-row__actions">' +
          (playable
            ? `<a class="btn btn--primary btn--sm" href="#/games/${game.id}">${icon("play")}${t("games.play")}</a>`
            : `<a class="btn btn--outline btn--sm" href="#/games/${game.id}">${t("games.details")}${icon("arrow", "icon icon--sm")}</a>`) +
        "</div>" +
      "</article>"
    );
  }

  function renderGames() {
    const featured = C.games.find((g) => g.featured) || C.games[0];
    return (
      '<div class="view-games">' +
        '<header class="page-head">' +
          '<div><h1>' + t("games.title") + "</h1><p class=\"page-lead\">" + t("games.lead") + "</p></div>" +
          `<div class="page-actions"><a class="btn btn--outline" href="#/games/upload">${icon("upload")}${t("games.upload")}</a></div>` +
        "</header>" +

        `<section class="feature-game" aria-labelledby="feature-game-title">` +
          '<div class="feature-game__copy">' +
            `<div class="badges"><span class="tag tag--accent">${t("games.featured")}</span>${pill(featured.status)}<span class="tag">${esc(loc(featured.genre))}</span></div>` +
            `<h2 id="feature-game-title">${esc(loc(featured.title))}</h2>` +
            `<p class="feature-game__lead">${esc(loc(featured.summary))}</p>` +
            `<p class="feature-game__desc">${esc(loc(featured.description))}</p>` +
            '<div class="module__actions">' +
              `<a class="btn btn--primary" href="#/games/${featured.id}">${icon("play")}${t("games.play")}</a>` +
              `<a class="text-link" href="#/games/upload">${t("games.upload")}${icon("arrow", "icon icon--sm")}</a>` +
            "</div>" +
          "</div>" +
          `<div class="feature-game__art">${DN.game.previewTiles()}<span class="feature-game__art-tag">4×4 · ${esc(loc(featured.genre))}</span></div>` +
        "</section>" +

        '<section class="library" aria-labelledby="games-library-title">' +
          `<h2 id="games-library-title" class="section-title">${t("games.library")}</h2>` +
          '<div class="toolbar">' +
            '<label class="search-field">' +
              icon("search", "icon icon--sm") +
              `<span class="sr-only">${t("games.searchPlaceholder")}</span>` +
              `<input type="search" id="games-search" placeholder="${t("games.searchPlaceholder")}" autocomplete="off">` +
            "</label>" +
            `<label class="select-field"><span class="sr-only">${t("games.filterStatus")}</span><select id="games-status" aria-label="${t("games.filterStatus")}"><option value="all">${t("games.statusAll")}</option><option value="playable">${t("status.playable")}</option><option value="planned">${t("status.planned")}</option><option value="concept">${t("status.concept")}</option></select></label>` +
            `<div class="chip-row" id="games-chips" role="group" aria-label="${t("games.filterCategory")}"></div>` +
          "</div>" +
          `<p class="result-line" id="games-count" role="status"></p>` +
          '<div id="games-list" class="game-list"></div>' +
        "</section>" +
      "</div>"
    );
  }

  function gameDetailMeta(game) {
    return (
      '<dl class="meta-list">' +
        `<div><dt>${t("game.metaGenre")}</dt><dd>${esc(loc(game.genre))}</dd></div>` +
        `<div><dt>${t("game.metaMode")}</dt><dd>${esc(loc(game.meta.mode))}</dd></div>` +
        `<div><dt>${t("game.metaPlatform")}</dt><dd>${esc(loc(game.meta.platform))}</dd></div>` +
        `<div><dt>${t("game.metaLength")}</dt><dd>${esc(loc(game.meta.length))}</dd></div>` +
      "</dl>"
    );
  }

  function renderGameDetail(id) {
    const game = C.games.find((g) => g.id === id);
    if (!game) {
      return notFoundMarkup(t("games.empty.title"), t("games.empty.body"), t("game.back"), "#/games");
    }
    const playable = game.status === "playable";
    const head =
      `<a class="back-link" href="#/games">${icon("arrow", "icon icon--sm back-link__arrow")}${t("game.back")}</a>` +
      '<header class="detail-head">' +
        `<div class="badges">${pill(game.status)}<span class="tag">${esc(gameCategoryLabel(game.category))}</span><span class="tag">${esc(loc(game.genre))}</span></div>` +
        `<h1>${esc(loc(game.title))}</h1>` +
        `<p class="page-lead">${esc(loc(game.description))}</p>` +
      "</header>";

    if (!playable) {
      return (
        '<div class="view-game">' +
          head +
          '<div class="unavailable-panel">' +
            `<div class="unavailable-panel__icon">${icon("lock")}</div>` +
            `<h2>${t("game.unavailableTitle")}</h2><p>${t("game.unavailableBody")}</p>` +
            `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/games">${t("game.back")}</a><a class="btn btn--ghost btn--sm" href="#/games/upload">${t("games.upload")}</a></div>` +
          "</div>" +
          `<section class="info-block info-block--wide"><h2>${t("project.infoTitle")}</h2>${gameDetailMeta(game)}</section>` +
        "</div>"
      );
    }

    return (
      '<div class="view-game">' +
        head +
        '<div class="play-layout">' +
          '<section class="play-panel" aria-label="Signal Pairs">' +
            '<div id="game-mount"></div>' +
          "</section>" +
          '<aside class="play-aside">' +
            `<section class="info-block"><h2>${t("game.controlsTitle")}</h2><p>${t("game.controls")}</p><p class="note">${t("game.keyboardHint")}</p></section>` +
            `<section class="info-block"><h2>${t("game.aboutTitle")}</h2><p>${t("game.aboutBody")}</p>${gameDetailMeta(game)}</section>` +
          "</aside>" +
        "</div>" +
      "</div>"
    );
  }

  function bindGames(signal) {
    const view = $("#view");
    const f = { q: "", cat: "all", status: "all" };
    const search = $("#games-search", view);
    const statusSel = $("#games-status", view);
    const chipsEl = $("#games-chips", view);
    const listEl = $("#games-list", view);
    const countEl = $("#games-count", view);

    const cats = ["all"].concat(Object.keys(C.gameCategories));

    function renderChips() {
      chipsEl.innerHTML = cats
        .map((cat) => {
          const label = cat === "all" ? t("games.all") : gameCategoryLabel(cat);
          const active = f.cat === cat;
          return `<button class="chip${active ? " is-active" : ""}" type="button" data-gcat="${cat}" aria-pressed="${active}">${esc(label)}</button>`;
        })
        .join("");
    }

    function renderList() {
      const tokens = normText(f.q).split(/\s+/).filter(Boolean);
      const rows = C.games.filter((g) => {
        if (f.cat !== "all" && g.category !== f.cat) return false;
        if (f.status !== "all" && g.status !== f.status) return false;
        if (!tokens.length) return true;
        const hay = normText(
          `${loc(g.title)} ${loc(g.summary)} ${loc(g.description)} ${loc(g.genre)} ${gameCategoryLabel(g.category)}`
        );
        return tokens.every((tok) => hay.includes(tok));
      });
      countEl.textContent = t("games.resultCount", { n: rows.length });
      if (!rows.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon("games")}</div>` +
            `<h3>${t("games.empty.title")}</h3><p>${t("games.empty.body")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-gclear>${t("games.clearFilters")}</button>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows.map(gamesListRow).join("");
    }

    function clearFilters() {
      f.q = "";
      f.cat = "all";
      f.status = "all";
      search.value = "";
      statusSel.value = "all";
      renderChips();
      renderList();
      search.focus({ preventScroll: true });
    }

    search.addEventListener(
      "input",
      () => {
        f.q = search.value;
        renderList();
      },
      { signal }
    );
    statusSel.addEventListener(
      "change",
      () => {
        f.status = statusSel.value;
        renderList();
      },
      { signal }
    );
    chipsEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("[data-gcat]");
        if (!btn) return;
        f.cat = btn.dataset.gcat;
        renderChips();
        renderList();
        const again = chipsEl.querySelector(`[data-gcat="${f.cat}"]`);
        if (again) again.focus({ preventScroll: true });
      },
      { signal }
    );
    listEl.addEventListener(
      "click",
      (e) => {
        if (e.target.closest("[data-gclear]")) clearFilters();
      },
      { signal }
    );

    renderChips();
    renderList();
  }

  function bindGameDetail(signal, id) {
    const game = C.games.find((g) => g.id === id);
    if (!game || game.status !== "playable") return;
    const mountEl = $("#game-mount");
    if (!mountEl) return;
    const gameApi = DN.game.mount(mountEl, {
      best: state.gameBest,
      onBest(best) {
        state.gameBest = best;
        writeJSON(KEYS.game, best);
      }
    });
    signal.addEventListener("abort", () => gameApi.destroy());
  }

  /* ----- Game upload (simulated, local only) ----------------------------- */

  function renderUpload() {
    return (
      '<div class="view-upload">' +
        '<a class="back-link" href="#/games">' + icon("arrow", "icon icon--sm back-link__arrow") + t("game.back") + "</a>" +
        `<header class="page-head"><div><h1>${t("upload.title")}</h1><p class="page-lead">${t("upload.lead")}</p></div></header>` +
        `<div class="notice notice--local">${icon("info")}<p>${t("upload.warning")}</p></div>` +
        '<div class="upload-grid">' +
          '<form class="panel upload-form" id="upload-form" novalidate>' +
            '<div class="form-row">' +
              `<span class="field-label">${t("upload.fileLabel")}</span>` +
              '<div class="file-picker">' +
                '<input class="sr-only" id="upload-file" type="file" accept=".html,.htm,.zip,.js">' +
                `<label class="btn btn--outline btn--sm file-picker__btn" for="upload-file">${icon("file")}${t("upload.choose")}</label>` +
                `<span class="file-picker__name" data-file-name>${t("upload.noFile")}</span>` +
                `<button class="btn btn--ghost btn--sm" type="button" data-upload="remove-file" hidden>${t("upload.removeFile")}</button>` +
              "</div>" +
              `<p class="field-hint">${t("upload.fileHint")}</p>` +
              '<dl class="file-meta" data-file-meta hidden></dl>' +
              '<p class="form-error" data-upload-error role="alert" hidden></p>' +
            "</div>" +
            '<div class="form-row">' +
              `<label class="field-label" for="upload-title">${t("upload.titleLabel")}</label>` +
              `<input class="input" id="upload-title" type="text" maxlength="60" autocomplete="off" placeholder="${t("upload.titlePlaceholder")}">` +
            "</div>" +
            '<div class="form-row">' +
              `<label class="field-label" for="upload-desc">${t("upload.descLabel")}</label>` +
              `<textarea class="input" id="upload-desc" rows="3" maxlength="160" placeholder="${t("upload.descPlaceholder")}"></textarea>` +
            "</div>" +
            '<div class="form-row">' +
              `<label class="field-label" for="upload-cat">${t("upload.categoryLabel")}</label>` +
              `<select class="input" id="upload-cat">` +
                `<option value="memory">${esc(loc(C.gameCategories.memory))}</option>` +
                `<option value="community">${esc(loc(C.gameCategories.community))}</option>` +
                `<option value="experimental">${esc(loc(C.gameCategories.experimental))}</option>` +
                `<option value="other">${t("upload.categoryOther")}</option>` +
              "</select>" +
            "</div>" +
            '<div class="form-row">' +
              `<span class="field-label">${t("upload.progress")}</span>` +
              '<div class="progress-row"><progress class="upload-progress" id="upload-progress" max="100" value="0"></progress><span class="progress-pct" data-upload-pct>0%</span></div>' +
              '<p class="upload-step" data-upload-step aria-live="polite"></p>' +
            "</div>" +
            `<div class="form-actions"><button class="btn btn--primary" type="submit" data-upload="start" disabled>${icon("upload")}${t("upload.start")}</button></div>` +
          "</form>" +
          '<aside class="panel upload-preview" data-preview hidden aria-live="polite">' +
            `<div class="upload-preview__head"><h2>${t("upload.previewTitle")}</h2><span class="pill pill--sample"><span class="pill__dot"></span>${t("upload.previewBadge")}</span></div>` +
            '<div class="proposed-card">' +
              `<div class="proposed-card__art" aria-hidden="true">${icon("games")}</div>` +
              '<div class="proposed-card__body"><h3 data-preview-title></h3><p class="proposed-card__meta" data-preview-meta></p><p data-preview-desc></p></div>' +
            "</div>" +
            `<p class="note">${t("upload.previewNote")}</p>` +
            `<p class="upload-success" data-preview-success hidden>${t("upload.success")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-upload="clear">${t("upload.clear")}</button>` +
          "</aside>" +
        "</div>" +
      "</div>"
    );
  }

  function bindUpload(signal) {
    const form = $("#upload-form");
    if (!form) return;
    const fileInput = $("#upload-file");
    const fileName = $("[data-file-name]");
    const removeBtn = $('[data-upload="remove-file"]');
    const metaEl = $("[data-file-meta]");
    const errorEl = $("[data-upload-error]");
    const titleInput = $("#upload-title");
    const descInput = $("#upload-desc");
    const catSelect = $("#upload-cat");
    const progress = $("#upload-progress");
    const pctEl = $("[data-upload-pct]");
    const stepEl = $("[data-upload-step]");
    const startBtn = $('[data-upload="start"]');
    const preview = $("[data-preview]");
    const clearBtn = $('[data-upload="clear"]');

    let file = null;
    let busy = false;
    let timerA = 0;
    let timerB = 0;

    const controls = [fileInput, removeBtn, titleInput, descInput, catSelect, clearBtn];

    function setError(message, field) {
      errorEl.hidden = !message;
      errorEl.textContent = message || "";
      [titleInput, descInput].forEach((el) => el.removeAttribute("aria-invalid"));
      if (field) field.setAttribute("aria-invalid", "true");
    }

    function cleanupTimers() {
      clearTimeout(timerA);
      clearTimeout(timerB);
      timerA = 0;
      timerB = 0;
    }

    function refreshStart() {
      startBtn.disabled = !file || busy;
    }

    function setBusy(value) {
      busy = value;
      controls.forEach((el) => {
        if (el) el.disabled = value;
      });
      refreshStart();
    }

    function syncFileUi() {
      fileName.textContent = file ? file.name : t("upload.noFile");
      removeBtn.hidden = !file;
      metaEl.hidden = !file;
      if (file) {
        metaEl.innerHTML =
          `<div><dt>${t("upload.meta.name")}</dt><dd>${esc(file.name)}</dd></div>` +
          `<div><dt>${t("upload.meta.size")}</dt><dd>${fmtBytes(file.size)}</dd></div>` +
          `<div><dt>${t("upload.meta.modified")}</dt><dd>${fmtDate(file.modified)}</dd></div>`;
      } else {
        metaEl.innerHTML = "";
      }
      refreshStart();
    }

    function resetSimulation() {
      cleanupTimers();
      busy = false;
      controls.forEach((el) => {
        if (el) el.disabled = false;
      });
      progress.value = 0;
      pctEl.textContent = "0%";
      stepEl.textContent = "";
      preview.hidden = true;
      refreshStart();
    }

    function validateFile(f) {
      if (!/\.(html?|zip|js)$/i.test(f.name)) return t("upload.error.type");
      if (f.size === 0) return t("upload.error.empty");
      if (f.size > 25 * 1024 * 1024) return t("upload.error.size");
      return "";
    }

    // shortcut: file handling only keeps name/size/date metadata; a real upload
    // needs storage, scanning and moderation before any publishing flow exists.
    fileInput.addEventListener(
      "change",
      () => {
        if (busy) return;
        setError("");
        resetSimulation();
        const f = fileInput.files && fileInput.files[0];
        if (!f) {
          file = null;
          syncFileUi();
          return;
        }
        const problem = validateFile(f);
        if (problem) {
          file = null;
          fileInput.value = "";
          setError(problem, fileInput);
          syncFileUi();
          return;
        }
        file = { name: f.name, size: f.size, modified: f.lastModified };
        if (!titleInput.value.trim()) {
          titleInput.value = f.name.replace(/\.[^.]+$/, "").slice(0, 60);
        }
        syncFileUi();
      },
      { signal }
    );

    removeBtn.addEventListener(
      "click",
      () => {
        if (busy) return;
        fileInput.value = "";
        file = null;
        setError("");
        resetSimulation();
        syncFileUi();
      },
      { signal }
    );

    clearBtn.addEventListener(
      "click",
      () => {
        if (busy) return;
        form.reset();
        fileInput.value = "";
        file = null;
        setError("");
        resetSimulation();
        syncFileUi();
      },
      { signal }
    );

    form.addEventListener(
      "submit",
      (e) => {
        e.preventDefault();
        if (busy || !file) {
          refreshStart();
          return;
        }
        setError("");
        const title = titleInput.value.trim();
        if (title.length < 1 || title.length > 60) {
          setError(t("upload.titleError"), titleInput);
          titleInput.focus();
          return;
        }
        const desc = descInput.value.trim();
        if (desc.length < 10 || desc.length > 160) {
          setError(t("upload.descError"), descInput);
          descInput.focus();
          return;
        }
        if (!file) return;

        const snapshot = { ...file, title, desc, category: catSelect.value };
        resetSimulation();
        setBusy(true);
        preview.hidden = true;
        progress.value = 0;
        pctEl.textContent = "0%";
        stepEl.textContent = t("upload.step.validating");

        timerA = setTimeout(() => {
          if (signal.aborted) return;
          stepEl.textContent = t("upload.step.uploading");
          let pct = 0;
          timerB = setInterval(() => {
            if (signal.aborted) return;
            pct = Math.min(100, pct + 8);
            progress.value = pct;
            pctEl.textContent = pct + "%";
            if (pct >= 100) {
              clearInterval(timerB);
              timerB = 0;
              stepEl.textContent = t("upload.step.done");
              setBusy(false);
              const catLabel =
                snapshot.category === "other"
                  ? t("upload.categoryOther")
                  : gameCategoryLabel(snapshot.category);
              $("[data-preview-title]", preview).textContent = snapshot.title;
              $("[data-preview-desc]", preview).textContent = snapshot.desc;
              $("[data-preview-meta]", preview).textContent =
                `${snapshot.name} · ${fmtBytes(snapshot.size)} · ${catLabel}`;
              $("[data-preview-success]", preview).hidden = false;
              preview.hidden = false;
            }
          }, 90);
        }, 320);
      },
      { signal }
    );

    signal.addEventListener("abort", cleanupTimers);
    syncFileUi();
  }

  /* ----- AI (local simulated chat) --------------------------------------- */

  function activeChat() {
    return state.chats.find((c) => c.id === state.activeChatId) || null;
  }

  function chatTitle(conv) {
    const first = conv && conv.messages.find((m) => m.role === "user");
    if (!first) return t("ai.untitled");
    const text = first.text.replace(/\s+/g, " ").trim();
    return text.length > 46 ? text.slice(0, 45).trimEnd() + "…" : text;
  }

  function aiListHtml() {
    const items = state.chats
      .map((conv) => {
        const active = conv.id === state.activeChatId;
        const pending = state.pending && state.pending.convId === conv.id;
        return (
          `<li><button class="ai-conv${active ? " is-active" : ""}" type="button" data-chat-id="${esc(conv.id)}"${active ? ' aria-current="true"' : ""}>` +
            `<span class="ai-conv__title">${esc(chatTitle(conv))}</span>` +
            `<span class="ai-conv__meta">${esc(pending ? t("ai.typing") : t("ai.messageCount", { n: conv.messages.length }))}</span>` +
          "</button></li>"
        );
      })
      .join("");
    return (
      '<div class="ai-list__head">' +
        `<span class="ai-list__label">${t("ai.conversations")}</span>` +
        `<button class="icon-btn ai-list__close" type="button" data-ai="close-list" aria-label="${t("ai.closeHistory")}">${icon("close")}</button>` +
      "</div>" +
      (items ? `<ul class="ai-convs" role="list">${items}</ul>` : `<p class="ai-list__empty">${t("ai.noConversations")}</p>`)
    );
  }

  function aiMessageHtml(msg) {
    if (msg.role === "user") {
      return (
        '<div class="msg msg--user">' +
          `<div class="msg__bubble">${esc(msg.text)}</div>` +
          `<p class="msg__meta">${t("ai.you")}</p>` +
        "</div>"
      );
    }
    const rule = Object.prototype.hasOwnProperty.call(C.aiReplies, msg.rule) ? msg.rule : "fallback";
    const links = C.aiRuleLinks[rule] || [];
    return (
      '<div class="msg msg--bot">' +
        `<span class="msg__avatar" aria-hidden="true"><img src="${esc(brand.mark)}" alt="" width="22" height="22"></span>` +
        '<div class="msg__main">' +
          `<p class="msg__meta">${t("ai.bot")}</p>` +
          `<div class="msg__bubble">${esc(loc(C.aiReplies[rule]))}</div>` +
          (links.length
            ? '<div class="msg__links">' +
              links
                .map((link) => `<a class="msg__link" href="${esc(link.href)}">${esc(t(link.labelKey))}${icon("arrow", "icon icon--sm")}</a>`)
                .join("") +
              "</div>"
            : "") +
          '<div class="msg__tools">' +
            `<button class="msg__copy" type="button" data-copy-rule="${esc(rule)}" title="${t("ai.copy")}" aria-label="${t("ai.copy")}">${icon("copy", "icon icon--sm")}<span>${t("ai.copy")}</span></button>` +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function aiMessagesHtml() {
    const conv = activeChat();
    const pending = state.pending && conv && state.pending.convId === conv.id;
    if (!conv || !conv.messages.length) {
      return (
        '<div class="ai-empty">' +
          `<div class="ai-empty__icon">${icon("ai")}</div>` +
          `<h2>${t("ai.emptyTitle")}</h2>` +
          `<p>${t("ai.emptyBody")}</p>` +
          `<div class="ai-suggestions" role="group" aria-label="${t("ai.suggestionsLabel")}">` +
            [1, 2, 3]
              .map((n) => `<button class="suggestion" type="button" data-suggest="${n}">${esc(t("ai.suggestion" + n))}</button>`)
              .join("") +
          "</div>" +
        "</div>"
      );
    }
    return (
      '<div class="ai-thread">' +
      conv.messages.map(aiMessageHtml).join("") +
      (pending
        ? '<div class="msg msg--bot msg--typing">' +
          `<span class="msg__avatar" aria-hidden="true"><img src="${esc(brand.mark)}" alt="" width="22" height="22"></span>` +
          '<div class="msg__main">' +
            `<p class="msg__meta">${t("ai.bot")}</p>` +
            `<div class="msg__bubble"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr-only">${t("ai.typing")}</span></div>` +
          "</div>" +
        "</div>"
        : "") +
      "</div>"
    );
  }

  function refreshAIChat(scroll) {
    const chatWrap = $("#ai-messages");
    if (!chatWrap) return;
    const conv = activeChat();
    const titleEl = $("#ai-chat-title");
    if (titleEl) titleEl.textContent = conv ? chatTitle(conv) : t("ai.untitled");
    const listEl = $("#ai-list");
    if (listEl) listEl.innerHTML = aiListHtml();
    chatWrap.setAttribute("aria-busy", String(Boolean(state.pending)));
    chatWrap.innerHTML = aiMessagesHtml();
    updateAIComposer();
    if (scroll) chatWrap.scrollTop = chatWrap.scrollHeight;
  }

  function updateAIComposer() {
    const input = $("#ai-input");
    const send = $("#ai-send");
    if (!input || !send) return;
    send.disabled = Boolean(state.pending) || !input.value.trim();
  }

  function detectRule(text) {
    const normalized = normText(text);
    for (const rule of C.aiRules) {
      if (rule.re.test(normalized)) return rule.id;
    }
    return "fallback";
  }

  function finishPendingNow() {
    if (!state.pending) return;
    const p = state.pending;
    clearTimeout(p.timer);
    state.pending = null;
    const target = state.chats.find((c) => c.id === p.convId);
    if (target) {
      target.messages.push({ role: "assistant", rule: p.rule, at: Date.now() });
      target.updatedAt = Date.now();
      saveChats();
    }
  }

  function cancelPending() {
    if (!state.pending) return;
    clearTimeout(state.pending.timer);
    state.pending = null;
  }

  function scheduleAIReply(conv, rule) {
    const timer = setTimeout(() => {
      if (!state.pending || state.pending.convId !== conv.id) return;
      state.pending = null;
      const target = state.chats.find((c) => c.id === conv.id);
      if (target) {
        target.messages.push({ role: "assistant", rule, at: Date.now() });
        target.updatedAt = Date.now();
        saveChats();
      }
      if (state.route && state.route.name === "ai" && $("#ai-messages")) {
        refreshAIChat(true);
      }
    }, 750);
    state.pending = { convId: conv.id, rule, timer };
  }

  function sendChatMessage(raw) {
    const input = $("#ai-input");
    const text = String(raw || "").trim();
    if (!text || state.pending) return;
    let conv = activeChat();
    const now = Date.now();
    if (!conv) {
      conv = {
        id: "chat-" + now.toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        createdAt: now,
        updatedAt: now,
        messages: []
      };
      state.chats.unshift(conv);
      state.activeChatId = conv.id;
    }
    conv.messages.push({ role: "user", text: text.slice(0, 1000), at: now });
    conv.updatedAt = now;
    saveChats();
    scheduleAIReply(conv, detectRule(text));
    if (input) input.value = "";
    refreshAIChat(true);
    if (input) input.focus({ preventScroll: true });
  }

  function renderAI() {
    return (
      '<div class="view-ai">' +
        '<header class="page-head">' +
          `<div><h1>${t("ai.title")}</h1><p class="page-lead">${t("ai.lead")}</p></div>` +
          `<div class="page-actions"><a class="btn btn--outline" href="#/ai/tools">${t("sub.ai.tools")}${icon("arrow")}</a></div>` +
        "</header>" +
        `<div class="notice notice--sim">${icon("info")}<p>${t("ai.banner")}</p></div>` +
        '<div class="ai-layout" id="ai-layout">' +
          `<aside class="ai-list" id="ai-list" aria-label="${t("ai.conversations")}"></aside>` +
          '<button class="ai-backdrop" type="button" data-ai="close-list" tabindex="-1" aria-hidden="true"></button>' +
          '<section class="ai-chat" aria-label="' + t("ai.title") + '">' +
            '<header class="ai-chat__head">' +
              `<button class="btn btn--ghost btn--sm ai-history-toggle" type="button" data-ai="toggle-list" aria-expanded="false" aria-controls="ai-list">${icon("community", "icon icon--sm")}${t("ai.history")}</button>` +
              `<h2 class="ai-chat__title" id="ai-chat-title">${t("ai.untitled")}</h2>` +
              `<button class="btn btn--outline btn--sm" type="button" data-ai="new">${icon("plus", "icon icon--sm")}${t("ai.newChat")}</button>` +
            "</header>" +
            `<div class="ai-messages" id="ai-messages" role="log" aria-live="polite" aria-label="${t("ai.conversations")}"></div>` +
            '<form class="ai-composer" id="ai-form" novalidate>' +
              `<label class="sr-only" for="ai-input">${t("ai.inputLabel")}</label>` +
              `<textarea id="ai-input" rows="2" maxlength="1000" placeholder="${t("ai.placeholder")}" aria-label="${t("ai.inputLabel")}"></textarea>` +
              `<button class="btn btn--primary ai-send" id="ai-send" type="submit" disabled>${icon("send")}<span>${t("ai.send")}</span></button>` +
              `<p class="ai-composer__hint">${t("ai.enterHint")}</p>` +
            "</form>" +
          "</section>" +
        "</div>" +
      "</div>"
    );
  }

  function bindAI(signal) {
    const view = $("#view");
    const layout = $("#ai-layout", view);
    const input = $("#ai-input", view);
    if (!layout || !input) return;

    function closeMobileList() {
      layout.classList.remove("is-list-open");
      const toggle = $(".ai-history-toggle", view);
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }

    function newConversation() {
      finishPendingNow();
      state.activeChatId = null;
      input.value = "";
      closeMobileList();
      refreshAIChat(false);
      input.focus({ preventScroll: true });
    }

    refreshAIChat(true);

    view.addEventListener(
      "submit",
      (e) => {
        if (e.target.id !== "ai-form") return;
        e.preventDefault();
        sendChatMessage(input.value);
      },
      { signal }
    );

    input.addEventListener("input", updateAIComposer, { signal });
    input.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          sendChatMessage(input.value);
        }
      },
      { signal }
    );

    view.addEventListener(
      "click",
      (e) => {
        const action = e.target.closest("[data-ai]");
        if (action) {
          const what = action.dataset.ai;
          if (what === "new") return newConversation();
          if (what === "toggle-list") {
            const open = !layout.classList.contains("is-list-open");
            layout.classList.toggle("is-list-open", open);
            action.setAttribute("aria-expanded", String(open));
            if (open) {
              const first = layout.querySelector("[data-chat-id]");
              if (first) first.focus({ preventScroll: true });
            }
            return;
          }
          if (what === "close-list") {
            closeMobileList();
            const toggle = $(".ai-history-toggle", view);
            if (toggle) toggle.focus({ preventScroll: true });
            return;
          }
        }
        const convBtn = e.target.closest("[data-chat-id]");
        if (convBtn) {
          state.activeChatId = convBtn.dataset.chatId;
          input.value = "";
          closeMobileList();
          refreshAIChat(true);
          input.focus({ preventScroll: true });
          return;
        }
        const suggest = e.target.closest("[data-suggest]");
        if (suggest) {
          const n = suggest.dataset.suggest;
          sendChatMessage(t("ai.suggestion" + n));
          return;
        }
        const copyBtn = e.target.closest("[data-copy-rule]");
        if (copyBtn) {
          const rule = copyBtn.dataset.copyRule;
          const text = loc(C.aiReplies[rule] || C.aiReplies.fallback);
          copyText(text).then((ok) => showToast(t(ok ? "ai.copied" : "ai.copyFail")));
        }
      },
      { signal }
    );
  }

  function renderAITools() {
    return (
      '<div class="view-ai-tools">' +
        `<a class="back-link" href="#/ai">${icon("arrow", "icon icon--sm back-link__arrow")}${t("ai.backToChat")}</a>` +
        `<header class="page-head"><div><h1>${t("ai.toolsTitle")}</h1><p class="page-lead">${t("ai.toolsLead")}</p></div></header>` +
        '<div class="empty-state empty-state--panel">' +
          `<div class="empty-state__icon">${icon("ai")}</div>` +
          `<h2>${t("ai.toolsEmptyTitle")}</h2><p>${t("ai.toolsEmptyBody")}</p>` +
          `<a class="btn btn--outline" href="#/ai">${t("ai.backToChat")}</a>` +
        "</div>" +
      "</div>"
    );
  }

  /* ----- Community ------------------------------------------------------- */

  function postMetaHtml(post) {
    return (
      '<div class="post-card__meta">' +
        `<span class="post-card__cat post-card__cat--${post.category}">${t("community.cat." + post.category)}</span>` +
        `<span>${esc(authorName(post.authorRole))}</span>` +
        `<time datetime="${esc(post.createdAt)}">${fmtDate(post.createdAt)}</time>` +
        (post.seed
          ? `<span class="tag">${t("community.seedBadge")}</span>`
          : `<span class="tag tag--local">${t("community.localBadge")}</span>`) +
      "</div>"
    );
  }

  function postButtonsHtml(post, commentAsLink) {
    const commentCount = `<span data-comment-count>${t("community.commentCount", { n: post.comments.length })}</span>`;
    return (
      '<div class="post-actions">' +
        `<button class="post-action${post.liked ? " is-active" : ""}" type="button" data-act="like" data-id="${esc(post.id)}" aria-pressed="${post.liked}">` +
          `${icon("heart")}<span data-like-text>${t(post.liked ? "community.unlike" : "community.like")}</span><span class="post-action__count" data-like-count>${post.likes}</span>` +
        "</button>" +
        `<button class="post-action${post.bookmarked ? " is-active" : ""}" type="button" data-act="bookmark" data-id="${esc(post.id)}" aria-pressed="${post.bookmarked}">` +
          `${icon("bookmark")}<span data-bookmark-text>${t(post.bookmarked ? "community.unbookmark" : "community.bookmark")}</span>` +
        "</button>" +
        (commentAsLink
          ? `<a class="post-action post-action--link" href="#/community/post/${esc(post.id)}">${icon("comment")}${commentCount}</a>`
          : `<span class="post-action post-action--static">${icon("comment")}${commentCount}</span>`) +
      "</div>"
    );
  }

  function syncPostActions(post) {
    $$(".post-action[data-act]").forEach((btn) => {
      if (btn.dataset.id !== post.id) return;
      if (btn.dataset.act === "like") {
        btn.classList.toggle("is-active", post.liked);
        btn.setAttribute("aria-pressed", String(post.liked));
        const label = $("[data-like-text]", btn);
        if (label) label.textContent = t(post.liked ? "community.unlike" : "community.like");
        const count = $("[data-like-count]", btn);
        if (count) count.textContent = String(post.likes);
      } else if (btn.dataset.act === "bookmark") {
        btn.classList.toggle("is-active", post.bookmarked);
        btn.setAttribute("aria-pressed", String(post.bookmarked));
        const label = $("[data-bookmark-text]", btn);
        if (label) label.textContent = t(post.bookmarked ? "community.unbookmark" : "community.bookmark");
      }
    });
  }

  function applyPostAction(btn) {
    const post = state.posts.find((p) => p.id === btn.dataset.id);
    if (!post) return null;
    const act = btn.dataset.act;
    if (act === "like") {
      post.liked = !post.liked;
      post.likes = Math.max(0, post.likes + (post.liked ? 1 : -1));
      saveCommunity();
      syncPostActions(post);
      return act;
    }
    if (act === "bookmark") {
      post.bookmarked = !post.bookmarked;
      saveCommunity();
      syncPostActions(post);
      return act;
    }
    return null;
  }

  function bindPostActions(root, signal, onChange) {
    root.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest(".post-action[data-act]");
        if (!btn || !root.contains(btn)) return;
        const act = applyPostAction(btn);
        if (act && typeof onChange === "function") onChange(act, btn.dataset.id);
      },
      { signal }
    );
  }

  function sortedPosts() {
    return state.posts.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function postCardHtml(post) {
    return (
      `<article class="post-card" data-post="${esc(post.id)}">` +
        postMetaHtml(post) +
        `<h2 class="post-card__title"><a href="#/community/post/${esc(post.id)}">${esc(loc(post.title))}</a></h2>` +
        `<p class="post-card__excerpt">${esc(postExcerpt(post))}</p>` +
        '<div class="post-card__foot">' +
          postButtonsHtml(post, true) +
          `<a class="text-link post-card__more" href="#/community/post/${esc(post.id)}">${t("community.readMore")}${icon("arrow", "icon icon--sm")}</a>` +
        "</div>" +
      "</article>"
    );
  }

  function renderCommunityFeed() {
    return (
      '<div class="view-community">' +
        '<header class="page-head">' +
          `<div><h1>${t("community.title")}</h1><p class="page-lead">${t("community.lead")}</p></div>` +
          `<div class="page-actions"><a class="btn btn--primary" href="#/community/new">${icon("plus")}${t("sub.community.new")}</a></div>` +
        "</header>" +
        `<div class="notice notice--local">${icon("info")}<p>${t("community.banner")}</p></div>` +
        '<div class="toolbar">' +
          '<label class="search-field">' +
            icon("search", "icon icon--sm") +
            `<span class="sr-only">${t("community.searchPlaceholder")}</span>` +
            `<input type="search" id="community-search" placeholder="${t("community.searchPlaceholder")}" autocomplete="off">` +
          "</label>" +
          `<div class="chip-row" id="community-chips" role="group" aria-label="${t("community.fieldCategory")}"></div>` +
        "</div>" +
        `<p class="result-line" id="community-count" role="status"></p>` +
        '<div id="community-list" class="post-list"></div>' +
      "</div>"
    );
  }

  function bindCommunityFeed(signal) {
    const view = $("#view");
    const f = { q: "", cat: "all" };
    const search = $("#community-search", view);
    const chipsEl = $("#community-chips", view);
    const listEl = $("#community-list", view);
    const countEl = $("#community-count", view);
    const cats = ["all"].concat(POST_CATS);

    function renderChips() {
      chipsEl.innerHTML = cats
        .map((cat) => {
          const label = cat === "all" ? t("community.all") : t("community.cat." + cat);
          const active = f.cat === cat;
          return `<button class="chip${active ? " is-active" : ""}" type="button" data-ccat="${cat}" aria-pressed="${active}">${esc(label)}</button>`;
        })
        .join("");
    }

    function renderList() {
      const tokens = normText(f.q).split(/\s+/).filter(Boolean);
      const rows = sortedPosts().filter((post) => {
        if (f.cat !== "all" && post.category !== f.cat) return false;
        if (!tokens.length) return true;
        const hay = normText(
          `${loc(post.title)} ${loc(post.body)} ${authorName(post.authorRole)} ${t("community.cat." + post.category)}`
        );
        return tokens.every((tok) => hay.includes(tok));
      });
      countEl.textContent = t("community.resultCount", { n: rows.length });
      if (!rows.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon("community")}</div>` +
            `<h3>${t("community.empty.title")}</h3><p>${t("community.empty.body")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-cclear>${t("community.clearFilters")}</button>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows.map(postCardHtml).join("");
    }

    function clearFilters() {
      f.q = "";
      f.cat = "all";
      search.value = "";
      renderChips();
      renderList();
      search.focus({ preventScroll: true });
    }

    search.addEventListener("input", () => { f.q = search.value; renderList(); }, { signal });
    chipsEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("[data-ccat]");
        if (!btn) return;
        f.cat = btn.dataset.ccat;
        renderChips();
        renderList();
        const again = chipsEl.querySelector(`[data-ccat="${f.cat}"]`);
        if (again) again.focus({ preventScroll: true });
      },
      { signal }
    );
    listEl.addEventListener("click", (e) => {
      if (e.target.closest("[data-cclear]")) clearFilters();
    }, { signal });
    bindPostActions(listEl, signal);

    renderChips();
    renderList();
  }

  function renderCommunitySaved() {
    return (
      '<div class="view-community">' +
        `<header class="page-head"><div><h1>${t("community.savedTitle")}</h1><p class="page-lead">${t("community.savedLead")}</p></div>` +
        `<div class="page-actions"><a class="btn btn--outline" href="#/community">${t("community.back")}</a></div></header>` +
        '<div id="saved-list" class="post-list"></div>' +
      "</div>"
    );
  }

  function bindCommunitySaved(signal) {
    const view = $("#view");
    const listEl = $("#saved-list", view);
    function renderSaved() {
      const rows = sortedPosts().filter((p) => p.bookmarked);
      if (!rows.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon("bookmark")}</div>` +
            `<h2>${t("community.savedEmptyTitle")}</h2><p>${t("community.savedEmptyBody")}</p>` +
            `<a class="btn btn--outline btn--sm" href="#/community">${t("community.savedEmptyCta")}</a>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows.map(postCardHtml).join("");
    }
    bindPostActions(listEl, signal, (act) => {
      if (act === "bookmark") renderSaved();
    });
    renderSaved();
  }

  function renderCommunityNew() {
    return (
      '<div class="view-community">' +
        `<a class="back-link" href="#/community">${icon("arrow", "icon icon--sm back-link__arrow")}${t("community.back")}</a>` +
        `<header class="page-head"><div><h1>${t("community.newTitle")}</h1><p class="page-lead">${t("community.newLead")}</p></div></header>` +
        `<form class="panel post-form" id="post-form" novalidate>` +
          '<div class="form-row">' +
            `<label class="field-label" for="post-title">${t("community.fieldTitle")}</label>` +
            `<input class="input" id="post-title" type="text" maxlength="100" autocomplete="off" placeholder="${t("community.fieldTitlePlaceholder")}" aria-describedby="post-title-error">` +
            `<p class="form-error" id="post-title-error" data-error="title" role="alert" hidden></p>` +
          "</div>" +
          '<div class="form-row">' +
            `<label class="field-label" for="post-cat">${t("community.fieldCategory")}</label>` +
            `<select class="input" id="post-cat">` +
              POST_CATS.map((cat) => `<option value="${cat}">${t("community.cat." + cat)}</option>`).join("") +
            "</select>" +
          "</div>" +
          '<div class="form-row">' +
            `<label class="field-label" for="post-body">${t("community.fieldBody")}</label>` +
            `<textarea class="input" id="post-body" rows="7" maxlength="2000" placeholder="${t("community.fieldBodyPlaceholder")}" aria-describedby="post-body-error"></textarea>` +
            `<p class="form-error" id="post-body-error" data-error="body" role="alert" hidden></p>` +
          "</div>" +
          '<div class="form-actions">' +
            `<button class="btn btn--primary" type="submit">${icon("plus")}${t("community.publish")}</button>` +
            `<a class="btn btn--ghost" href="#/community">${t("community.cancel")}</a>` +
          "</div>" +
        "</form>" +
      "</div>"
    );
  }

  function bindCommunityNew(signal) {
    const form = $("#post-form");
    if (!form) return;
    const title = $("#post-title");
    const cat = $("#post-cat");
    const body = $("#post-body");
    const titleErr = $('[data-error="title"]');
    const bodyErr = $('[data-error="body"]');

    function setFieldError(el, errEl, message) {
      errEl.hidden = !message;
      errEl.textContent = message || "";
      if (message) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }

    title.addEventListener("input", () => setFieldError(title, titleErr, ""), { signal });
    body.addEventListener("input", () => setFieldError(body, bodyErr, ""), { signal });

    form.addEventListener(
      "submit",
      (e) => {
        e.preventDefault();
        const tval = title.value.trim();
        const bval = body.value.trim();
        const titleOk = tval.length >= 3 && tval.length <= 100;
        const bodyOk = bval.length >= 10 && bval.length <= 2000;
        setFieldError(title, titleErr, titleOk ? "" : t("community.fieldTitleError"));
        setFieldError(body, bodyErr, bodyOk ? "" : t("community.fieldBodyError"));
        if (!titleOk) {
          title.focus();
          return;
        }
        if (!bodyOk) {
          body.focus();
          return;
        }
        const id = "local-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
        state.posts.unshift({
          id,
          seed: false,
          authorRole: "you",
          category: cat.value,
          createdAt: new Date().toISOString(),
          title: tval,
          body: bval,
          likes: 0,
          liked: false,
          bookmarked: false,
          comments: []
        });
        saveCommunity();
        location.hash = "#/community/post/" + id;
      },
      { signal }
    );
  }

  function commentsHtml(post) {
    if (!post.comments.length) {
      return `<p class="comments-empty">${t("community.noComments")}</p>`;
    }
    return (
      '<ul class="comment-list" role="list">' +
      post.comments
        .map(
          (c) =>
            '<li class="comment">' +
              `<div class="comment__meta"><strong>${esc(authorName(c.authorRole))}</strong><time datetime="${esc(c.createdAt)}">${fmtDate(c.createdAt)}</time></div>` +
              `<p>${esc(loc(c.text))}</p>` +
            "</li>"
        )
        .join("") +
      "</ul>"
    );
  }

  function renderCommunityPost(id) {
    const post = state.posts.find((p) => p.id === id);
    if (!post) {
      return (
        '<div class="view-community">' +
          `<a class="back-link" href="#/community">${icon("arrow", "icon icon--sm back-link__arrow")}${t("community.back")}</a>` +
          `<div class="empty-state empty-state--panel"><div class="empty-state__icon">${icon("community")}</div><h1>${t("community.notFoundTitle")}</h1><p>${t("community.notFoundBody")}</p><a class="btn btn--outline" href="#/community">${t("community.notFoundCta")}</a></div>` +
        "</div>"
      );
    }
    const paragraphs = loc(post.body)
      .split(/\n{2,}|\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => `<p>${esc(p)}</p>`)
      .join("");
    return (
      '<div class="view-community">' +
        `<a class="back-link" href="#/community">${icon("arrow", "icon icon--sm back-link__arrow")}${t("community.back")}</a>` +
        `<article class="post-detail" data-post="${esc(post.id)}">` +
          postMetaHtml(post) +
          `<h1>${esc(loc(post.title))}</h1>` +
          `<div class="post-detail__body">${paragraphs}</div>` +
          postButtonsHtml(post, false) +
        "</article>" +
        '<section class="comments-section" aria-labelledby="comments-title">' +
          `<h2 id="comments-title">${t("community.commentsTitle")}</h2>` +
          `<div id="comments-list" aria-live="polite">${commentsHtml(post)}</div>` +
          `<form class="comment-form" id="comment-form" novalidate>` +
            `<label class="sr-only" for="comment-input">${t("community.commentLabel")}</label>` +
            `<textarea class="input" id="comment-input" rows="3" maxlength="500" placeholder="${t("community.commentPlaceholder")}" aria-label="${t("community.commentLabel")}"></textarea>` +
            '<p class="form-error" data-comment-error role="alert" hidden></p>' +
            `<button class="btn btn--primary btn--sm" type="submit">${icon("comment", "icon icon--sm")}${t("community.commentSubmit")}</button>` +
          "</form>" +
        "</section>" +
      "</div>"
    );
  }

  function bindCommunityPost(signal, id) {
    const view = $("#view");
    const post = state.posts.find((p) => p.id === id);
    if (!post) return;
    bindPostActions(view, signal);

    const form = $("#comment-form", view);
    const input = $("#comment-input", view);
    const errEl = $("[data-comment-error]", view);
    const listEl = $("#comments-list", view);
    if (!form) return;

    function setErr(msg) {
      errEl.hidden = !msg;
      errEl.textContent = msg || "";
      if (msg) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }

    input.addEventListener("input", () => setErr(""), { signal });
    form.addEventListener(
      "submit",
      (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) {
          setErr(t("community.commentError"));
          input.focus();
          return;
        }
        if (text.length > 500) {
          setErr(t("community.commentTooLong"));
          input.focus();
          return;
        }
        post.comments.push({
          id: "comment-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5),
          authorRole: "you",
          createdAt: new Date().toISOString(),
          text
        });
        saveCommunity();
        setErr("");
        input.value = "";
        listEl.innerHTML = commentsHtml(post);
        $$("[data-comment-count]", view).forEach((el) => {
          el.textContent = t("community.commentCount", { n: post.comments.length });
        });
        showToast(t("community.commentAdded"));
        input.focus({ preventScroll: true });
      },
      { signal }
    );
  }

  /* ----- Community media: Meme, Âm thanh, Video kỉ niệm ------------------ */

  const MEDIA_CFG = {
    meme: { icon: "memes", labelKey: "media.memes" },
    audio: { icon: "audio", labelKey: "media.audio" },
    video: { icon: "video", labelKey: "media.video" }
  };

  function mediaActionsHtml(item, title) {
    const liked = Boolean(item.liked);
    return (
      '<div class="media-actions">' +
        `<button class="media-action${liked ? " is-active" : ""}" type="button" data-media-act="like" data-id="${esc(item.id)}" aria-pressed="${liked}" aria-label="${esc(t(liked ? "media.unlikeAria" : "media.likeAria", { title }))}">` +
          `${icon("heart")}<span data-media-like-count>${Number(item.likes) || 0}</span>` +
        "</button>" +
        (!item.seed
          ? `<button class="media-action media-action--danger" type="button" data-media-act="delete" data-id="${esc(item.id)}" aria-label="${esc(t("media.deleteAria", { title }))}">` +
              `${icon("close")}<span>${t("media.remove")}</span>` +
            "</button>"
          : "") +
      "</div>"
    );
  }

  function mediaMetaHtml(item) {
    const author = loc(item.author) || t("media.defaultAuthor");
    return (
      '<p class="media-card__meta">' +
        `<span>${esc(author)}</span><span aria-hidden="true">·</span>` +
        `<time datetime="${esc(item.createdAt || "")}">${fmtDate(item.createdAt)}</time>` +
        (item.seed ? `<span class="tag">${t("media.seedBadge")}</span>` : `<span class="tag tag--local">${t("media.localBadge")}</span>`) +
      "</p>"
    );
  }

  function mediaCardHtml(kind, item, url) {
    const title = loc(item.title);
    const desc = loc(item.description);
    const media =
      kind === "video"
        ? `<video class="media-card__video" controls preload="metadata" src="${esc(url)}" aria-label="${esc(title)}"></video>`
        : `<img class="media-card__img" src="${esc(url)}" alt="${esc(title)}">`;
    return (
      `<article class="media-card media-card--${kind}" data-media-id="${esc(item.id)}">` +
        `<div class="media-card__frame">${media}</div>` +
        '<div class="media-card__body">' +
          `<h2 class="media-card__title">${esc(title)}</h2>` +
          (desc ? `<p class="media-card__desc">${esc(desc)}</p>` : "") +
          mediaMetaHtml(item) +
          mediaActionsHtml(item, title) +
        "</div>" +
      "</article>"
    );
  }

  function audioCardHtml(item, url) {
    const title = loc(item.title);
    const desc = loc(item.description);
    return (
      `<article class="media-audio" data-media-id="${esc(item.id)}">` +
        '<div class="media-audio__icon" aria-hidden="true">' + icon("audio") + "</div>" +
        '<div class="media-audio__body">' +
          `<h2 class="media-card__title">${esc(title)}</h2>` +
          (desc ? `<p class="media-card__desc">${esc(desc)}</p>` : "") +
          `<audio class="media-audio__player" controls preload="metadata" src="${esc(url)}" aria-label="${esc(title)}"></audio>` +
          mediaMetaHtml(item) +
        "</div>" +
        mediaActionsHtml(item, title) +
      "</article>"
    );
  }

  function renderMediaPage(kind) {
    const cfg = MEDIA_CFG[kind];
    const limits = DN.media ? DN.media.limits[kind] : { accept: "" };
    return (
      `<div class="view-media view-media--${kind}" data-kind="${kind}">` +
        '<header class="page-head">' +
          `<div><h1>${t(cfg.labelKey + ".title")}</h1><p class="page-lead">${t(cfg.labelKey + ".lead")}</p></div>` +
          `<div class="page-actions"><button class="btn btn--primary" id="media-add-toggle" type="button" aria-expanded="false" aria-controls="media-form">${icon("plus")}<span>${t(cfg.labelKey + ".add")}</span></button></div>` +
        "</header>" +
        `<div class="notice notice--local">${icon("info")}<p>${t("media.localNotice")}</p></div>` +
        `<div class="notice notice--warn media-unavailable" id="media-unavailable" role="status" hidden>${icon("info")}<p>${t("media.unavailable")}</p></div>` +
        `<form class="panel media-form" id="media-form" novalidate hidden aria-label="${esc(t(cfg.labelKey + ".add"))}">` +
          '<div class="form-row">' +
            `<span class="field-label">${t("media.field.file")}</span>` +
            '<label class="file-picker" for="media-file">' +
              `<input class="file-picker__input" id="media-file" type="file" accept="${esc(limits.accept)}" aria-describedby="media-file-hint media-file-error">` +
              `<span class="file-picker__btn">${icon("upload")}<span>${t("media.chooseFile")}</span></span>` +
              `<span class="file-picker__name" data-file-name>${t("media.noFile")}</span>` +
            "</label>" +
            `<p class="field-hint" id="media-file-hint">${t("media.hint." + kind)}</p>` +
            '<div class="media-preview" data-media-preview hidden></div>' +
            '<p class="form-error" id="media-file-error" data-error="file" role="alert" hidden></p>' +
          "</div>" +
          '<div class="media-form__grid">' +
            '<div class="form-row">' +
              `<label class="field-label" for="media-title">${t("media.field.title")}</label>` +
              `<input class="input" id="media-title" type="text" autocomplete="off" placeholder="${esc(t("media.titlePlaceholder"))}" aria-describedby="media-title-error">` +
              '<p class="form-error" id="media-title-error" data-error="title" role="alert" hidden></p>' +
            "</div>" +
            '<div class="form-row">' +
              `<label class="field-label" for="media-author">${t("media.field.author")}</label>` +
              `<input class="input" id="media-author" type="text" autocomplete="off" placeholder="${esc(t("media.authorPlaceholder"))}" aria-describedby="media-author-error">` +
              '<p class="form-error" id="media-author-error" data-error="author" role="alert" hidden></p>' +
            "</div>" +
          "</div>" +
          '<div class="form-row">' +
            `<label class="field-label" for="media-desc">${t("media.field.desc")}</label>` +
            `<textarea class="input" id="media-desc" rows="2" placeholder="${esc(t("media.descPlaceholder"))}" aria-describedby="media-desc-error"></textarea>` +
            '<p class="form-error" id="media-desc-error" data-error="desc" role="alert" hidden></p>' +
          "</div>" +
          '<p class="form-error" data-error="form" role="alert" hidden></p>' +
          '<div class="form-actions">' +
            `<button class="btn btn--primary" type="submit">${icon("plus")}${t("media.submit")}</button>` +
            `<button class="btn btn--ghost" type="button" id="media-cancel">${t("media.cancel")}</button>` +
          "</div>" +
        "</form>" +
        `<p class="result-line" id="media-count" role="status"></p>` +
        `<div class="media-list media-list--${kind}" id="media-list" aria-live="polite"><p class="media-loading">${t("media.loading")}</p></div>` +
      "</div>"
    );
  }

  function bindMediaPage(signal, kind) {
    const view = $("#view");
    const form = $("#media-form", view);
    const listEl = $("#media-list", view);
    const countEl = $("#media-count", view);
    const addToggle = $("#media-add-toggle", view);
    const unavailable = $("#media-unavailable", view);
    const fileInput = $("#media-file", form);
    const fileName = $("[data-file-name]", form);
    const previewEl = $("[data-media-preview]", form);
    const titleInput = $("#media-title", form);
    const descInput = $("#media-desc", form);
    const authorInput = $("#media-author", form);
    const cancelBtn = $("#media-cancel", form);
    const formError = $('[data-error="form"]', form);
    const fieldMap = {
      file: [fileInput, $('[data-error="file"]', form)],
      title: [titleInput, $('[data-error="title"]', form)],
      desc: [descInput, $('[data-error="desc"]', form)],
      author: [authorInput, $('[data-error="author"]', form)]
    };
    let rows = [];
    let urls = [];
    let previewUrl = null;

    function releaseUrls() {
      urls.forEach((u) => {
        try { URL.revokeObjectURL(u); } catch (_) {}
      });
      urls = [];
    }
    function releasePreview() {
      if (previewUrl) {
        try { URL.revokeObjectURL(previewUrl); } catch (_) {}
        previewUrl = null;
      }
    }
    function cleanup() {
      releaseUrls();
      releasePreview();
    }
    state.routeCleanup.push(cleanup);

    function itemUrl(item) {
      if (item.seed) return item.src;
      const u = URL.createObjectURL(item.blob);
      urls.push(u);
      return u;
    }

    function renderList() {
      releaseUrls();
      countEl.textContent = t("media.count", { n: rows.length });
      if (!rows.length) {
        const cfg = MEDIA_CFG[kind];
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon(cfg.icon)}</div>` +
            `<h2>${t(cfg.labelKey + ".emptyTitle")}</h2><p>${t(cfg.labelKey + ".emptyBody")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-media-add>${t(cfg.labelKey + ".add")}</button>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows
        .map((item) => {
          const url = itemUrl(item);
          return kind === "audio" ? audioCardHtml(item, url) : mediaCardHtml(kind, item, url);
        })
        .join("");
    }

    function clearFormErrors() {
      $$("[data-error]", form).forEach((el) => {
        el.hidden = true;
        el.textContent = "";
      });
      Object.values(fieldMap).forEach(([el]) => el.removeAttribute("aria-invalid"));
    }

    function showFieldError(el, errEl, message) {
      errEl.hidden = !message;
      errEl.textContent = message || "";
      if (message) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }

    function showFormError(message) {
      formError.hidden = !message;
      formError.textContent = message || "";
    }

    function resetForm() {
      form.reset();
      fileInput.value = "";
      fileName.textContent = t("media.noFile");
      previewEl.hidden = true;
      previewEl.innerHTML = "";
      releasePreview();
      clearFormErrors();
    }

    function setFormOpen(open) {
      form.hidden = !open;
      addToggle.setAttribute("aria-expanded", String(open));
      if (open) {
        clearFormErrors();
        titleInput.focus({ preventScroll: true });
      } else {
        resetForm();
      }
    }

    addToggle.addEventListener("click", () => setFormOpen(form.hidden), { signal });
    cancelBtn.addEventListener("click", () => {
      setFormOpen(false);
      addToggle.focus({ preventScroll: true });
    }, { signal });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      fileName.textContent = file ? file.name : t("media.noFile");
      const fileErr = fieldMap.file[1];
      showFieldError(fileInput, fileErr, "");
      releasePreview();
      previewEl.innerHTML = "";
      previewEl.hidden = !file;
      if (!file) return;
      previewUrl = URL.createObjectURL(file);
      if (kind === "meme") {
        previewEl.innerHTML = `<img class="media-preview__media" src="${esc(previewUrl)}" alt="">`;
      } else if (kind === "audio") {
        previewEl.innerHTML = `<audio class="media-preview__audio" controls preload="metadata" src="${esc(previewUrl)}"></audio>`;
      } else {
        previewEl.innerHTML = `<video class="media-preview__media" controls preload="metadata" src="${esc(previewUrl)}"></video>`;
      }
    }, { signal });

    [titleInput, descInput, authorInput].forEach((el) => {
      el.addEventListener("input", () => {
        const key = el === titleInput ? "title" : el === descInput ? "desc" : "author";
        showFieldError(fieldMap[key][0], fieldMap[key][1], "");
      }, { signal });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearFormErrors();
      if (!DN.media) return;
      const file = fileInput.files && fileInput.files[0];
      const values = {
        title: titleInput.value.trim(),
        description: descInput.value.trim(),
        author: authorInput.value.trim()
      };
      const errors = DN.media.validate(kind, file, values);
      let firstInvalid = null;
      Object.keys(errors).forEach((key) => {
        const entry = fieldMap[key];
        if (!entry) return;
        const err = errors[key];
        showFieldError(entry[0], entry[1], t(err.key, err.vars));
        if (!firstInvalid) firstInvalid = entry[0];
      });
      if (firstInvalid) {
        firstInvalid.focus({ preventScroll: true });
        return;
      }
      if (!DN.media.available()) {
        showFormError(t("media.err.save"));
        return;
      }
      DN.media.add(kind, {
        title: values.title,
        description: values.description,
        author: values.author || t("media.defaultAuthor"),
        file
      })
        .then(() => DN.media.list(kind))
        .then((next) => {
          if (signal.aborted) return;
          rows = next;
          renderList();
          setFormOpen(false);
          showToast(t("media.added"));
          addToggle.focus({ preventScroll: true });
        })
        .catch(() => {
          if (signal.aborted) return;
          showFormError(t("media.err.save"));
        });
    }, { signal });

    function fillActions(card, item) {
      const title = loc(item.title);
      const holder = $(".media-actions", card);
      if (!holder) return;
      const wrap = document.createElement("div");
      wrap.innerHTML = mediaActionsHtml(item, title);
      holder.replaceWith(wrap.firstElementChild);
    }

    listEl.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-media-add]");
      if (addBtn) {
        setFormOpen(true);
        return;
      }
      const btn = e.target.closest("[data-media-act]");
      if (!btn) return;
      const act = btn.dataset.mediaAct;
      const id = btn.dataset.id;
      const card = btn.closest("[data-media-id]");
      const item = rows.find((r) => r.id === id);
      if (!item || !card) return;
      if (act === "like") {
        if (!DN.media) return;
        DN.media.toggleLike(id)
          .then((updated) => {
            if (signal.aborted) return;
            const idx = rows.findIndex((r) => r.id === id);
            if (idx >= 0) rows[idx] = updated;
            const title = loc(updated.title);
            const liked = Boolean(updated.liked);
            const likeBtn = $('[data-media-act="like"]', card);
            if (likeBtn) {
              likeBtn.classList.toggle("is-active", liked);
              likeBtn.setAttribute("aria-pressed", String(liked));
              likeBtn.setAttribute("aria-label", t(liked ? "media.unlikeAria" : "media.likeAria", { title }));
              const count = $("[data-media-like-count]", likeBtn);
              if (count) count.textContent = String(Number(updated.likes) || 0);
            }
          })
          .catch(() => showToast(t("media.saveFailed")));
      } else if (act === "delete") {
        const title = loc(item.title);
        const holder = btn.closest(".media-actions");
        if (!holder) return;
        holder.innerHTML =
          '<div class="media-confirm">' +
            `<span class="media-confirm__q">${t("media.confirmDelete")}</span>` +
            `<button class="btn btn--danger btn--sm" type="button" data-media-act="delete-confirm" data-id="${esc(id)}" aria-label="${esc(t("media.confirmDeleteAria", { title }))}">${t("media.remove")}</button>` +
            `<button class="btn btn--ghost btn--sm" type="button" data-media-act="delete-cancel" data-id="${esc(id)}">${t("media.cancel")}</button>` +
          "</div>";
        const confirmBtn = $('[data-media-act="delete-confirm"]', holder);
        if (confirmBtn) confirmBtn.focus({ preventScroll: true });
      } else if (act === "delete-cancel") {
        fillActions(card, item);
        const delBtn = $('[data-media-act="delete"]', card);
        if (delBtn) delBtn.focus({ preventScroll: true });
      } else if (act === "delete-confirm") {
        if (!DN.media) return;
        DN.media.remove(id)
          .then(() => DN.media.list(kind))
          .then((next) => {
            if (signal.aborted) return;
            rows = next;
            renderList();
            showToast(t("media.deleted"));
          })
          .catch(() => showToast(t("media.saveFailed")));
      }
    }, { signal });

    listEl.addEventListener("error", (e) => {
      const img = e.target;
      if (!img || img.tagName !== "IMG" || !img.classList.contains("media-card__img")) return;
      const fallback = document.createElement("span");
      fallback.className = "media-card__fallback";
      fallback.textContent = t("media.imageError");
      img.replaceWith(fallback);
    }, { capture: true, signal });

    if (!DN.media) {
      listEl.innerHTML = "";
      return;
    }
    if (!DN.media.available()) unavailable.hidden = false;
    DN.media.list(kind)
      .then((next) => {
        if (signal.aborted) return;
        rows = next;
        renderList();
      })
      .catch(() => {
        if (signal.aborted) return;
        rows = [];
        renderList();
      });
  }

  function refreshHomeMediaCounts(signal) {
    if (!DN.media) return;
    [["meme", "memes"], ["audio", "audio"], ["video", "video"]].forEach(([kind, slug]) => {
      DN.media.list(kind)
        .then((rows) => {
          if (signal.aborted) return;
          const el = $(`[data-media-count="${kind}"]`);
          if (el) el.textContent = String(rows.length);
        })
        .catch(() => {});
    });
  }

  /* ----- Projects -------------------------------------------------------- */

  function projectCategoryLabel(cat) {
    return C.projectCategories[cat] ? loc(C.projectCategories[cat]) : cat;
  }

  function projectPreview(kind) {
    if (kind === "corevault") {
      return (
        '<div class="pv pv--vault" aria-hidden="true">' +
          '<div class="pv__top"><span class="pv__dot"></span><span class="pv__dot"></span><span class="pv__dot"></span><span class="pv__file">CoreVault</span></div>' +
          '<div class="pv__vault">' +
            '<span class="pv__ring pv__ring--a"></span><span class="pv__ring pv__ring--b"></span><span class="pv__ring pv__ring--c"></span>' +
            `<span class="pv__lock">${icon("lock")}</span>` +
          "</div>" +
          `<p class="pv__caption">${t("project.preview.corevault")}</p>` +
        "</div>"
      );
    }
    if (kind === "website") {
      return (
        '<div class="pv pv--web" aria-hidden="true">' +
          '<div class="pv__browser"><span></span><span></span><span></span><em>damnay</em></div>' +
          '<div class="pv__page">' +
            '<span class="pv__brandbar"></span>' +
            '<span class="pv__headline"></span>' +
            '<span class="pv__line"></span><span class="pv__line pv__line--short"></span>' +
            '<div class="pv__tiles"><i></i><i></i><i></i><i></i><i></i></div>' +
          "</div>" +
          `<p class="pv__caption">${t("project.preview.website")}</p>` +
        "</div>"
      );
    }
    return (
      '<div class="pv pv--platform" aria-hidden="true">' +
        '<div class="pv__nodes">' +
          C.areas
            .map(
              (a, i) =>
                `<span class="pv__node pv__node--${a.id}">${icon(a.icon, "icon icon--sm")}<b>${t(a.labelKey)}</b></span>`
            )
            .join("") +
        "</div>" +
        `<p class="pv__caption">${t("project.preview.platform")}</p>` +
      "</div>"
    );
  }

  function projectRow(project) {
    return (
      `<article class="project-row" data-project-row="${project.id}">` +
        `<a class="project-row__preview" href="#/projects/${project.id}" tabindex="-1" aria-hidden="true">${projectPreview(project.preview)}</a>` +
        '<div class="project-row__body">' +
          `<div class="badges">${pill(project.status)}<span class="tag">${esc(projectCategoryLabel(project.category))}</span>${project.featured ? `<span class="tag tag--accent">${t("projects.featured")}</span>` : ""}</div>` +
          `<h3><a href="#/projects/${project.id}">${esc(loc(project.title))}</a></h3>` +
          `<p>${esc(loc(project.summary))}</p>` +
          `<div class="module__actions"><a class="btn btn--outline btn--sm" href="#/projects/${project.id}">${t("projects.viewDetails")}${icon("arrow", "icon icon--sm")}</a>` +
            (project.link
              ? `<a class="text-link" href="${esc(project.link)}" target="_blank" rel="noopener noreferrer">${esc(project.linkLabel || project.link)}${icon("external", "icon icon--sm")}</a>`
              : "") +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function renderProjects() {
    return (
      '<div class="view-projects">' +
        '<header class="page-head">' +
          `<div><h1>${t("projects.title")}</h1><p class="page-lead">${t("projects.lead")}</p></div>` +
          `<div class="page-actions"><a class="btn btn--outline" href="${esc(brand.links.github)}" target="_blank" rel="noopener noreferrer">${icon("projects")}${t("profile.github")}${icon("external", "icon icon--sm")}</a></div>` +
        "</header>" +
        '<div class="toolbar">' +
          '<label class="search-field">' +
            icon("search", "icon icon--sm") +
            `<span class="sr-only">${t("projects.searchPlaceholder")}</span>` +
            `<input type="search" id="projects-search" placeholder="${t("projects.searchPlaceholder")}" autocomplete="off">` +
          "</label>" +
          `<label class="select-field"><span class="sr-only">${t("projects.filterStatus")}</span><select id="projects-status" aria-label="${t("projects.filterStatus")}"><option value="all">${t("projects.statusAll")}</option><option value="development">${t("status.development")}</option><option value="live">${t("status.live")}</option><option value="concept">${t("status.concept")}</option></select></label>` +
          `<div class="chip-row" id="projects-chips" role="group" aria-label="${t("community.fieldCategory")}"></div>` +
        "</div>" +
        `<p class="result-line" id="projects-count" role="status"></p>` +
        '<div id="projects-list" class="project-list"></div>' +
      "</div>"
    );
  }

  function bindProjects(signal) {
    const view = $("#view");
    const f = { q: "", cat: "all", status: "all" };
    const search = $("#projects-search", view);
    const statusSel = $("#projects-status", view);
    const chipsEl = $("#projects-chips", view);
    const listEl = $("#projects-list", view);
    const countEl = $("#projects-count", view);
    const cats = ["all"].concat(Object.keys(C.projectCategories));

    function renderChips() {
      chipsEl.innerHTML = cats
        .map((cat) => {
          const label = cat === "all" ? t("projects.all") : projectCategoryLabel(cat);
          const active = f.cat === cat;
          return `<button class="chip${active ? " is-active" : ""}" type="button" data-pcat="${cat}" aria-pressed="${active}">${esc(label)}</button>`;
        })
        .join("");
    }

    function renderList() {
      const tokens = normText(f.q).split(/\s+/).filter(Boolean);
      const rows = C.projects.filter((p) => {
        if (f.cat !== "all" && p.category !== f.cat) return false;
        if (f.status !== "all" && p.status !== f.status) return false;
        if (!tokens.length) return true;
        const hay = normText(
          `${loc(p.title)} ${loc(p.summary)} ${loc(p.description)} ${projectCategoryLabel(p.category)} ${t("status." + p.status)} ${loc(p.role)}`
        );
        return tokens.every((tok) => hay.includes(tok));
      });
      countEl.textContent = t("projects.resultCount", { n: rows.length });
      if (!rows.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon("projects")}</div>` +
            `<h3>${t("projects.empty.title")}</h3><p>${t("projects.empty.body")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-pclear>${t("projects.clearFilters")}</button>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows.map(projectRow).join("");
    }

    function clearFilters() {
      f.q = "";
      f.cat = "all";
      f.status = "all";
      search.value = "";
      statusSel.value = "all";
      renderChips();
      renderList();
      search.focus({ preventScroll: true });
    }

    search.addEventListener("input", () => { f.q = search.value; renderList(); }, { signal });
    statusSel.addEventListener("change", () => { f.status = statusSel.value; renderList(); }, { signal });
    chipsEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("[data-pcat]");
        if (!btn) return;
        f.cat = btn.dataset.pcat;
        renderChips();
        renderList();
        const again = chipsEl.querySelector(`[data-pcat="${f.cat}"]`);
        if (again) again.focus({ preventScroll: true });
      },
      { signal }
    );
    listEl.addEventListener("click", (e) => { if (e.target.closest("[data-pclear]")) clearFilters(); }, { signal });

    renderChips();
    renderList();
  }

  function renderProjectDetail(id) {
    const project = C.projects.find((p) => p.id === id);
    if (!project) {
      return notFoundMarkup(t("project.notFoundTitle"), t("project.notFoundBody"), t("project.notFoundCta"), "#/projects");
    }
    const list = (items) => `<ul class="check-list" role="list">${items.map((it) => `<li>${icon("check", "icon icon--sm")}<span>${esc(loc(it))}</span></li>`).join("")}</ul>`;
    return (
      '<div class="view-project">' +
        `<a class="back-link" href="#/projects">${icon("arrow", "icon icon--sm back-link__arrow")}${t("project.back")}</a>` +
        '<header class="detail-head">' +
          `<div class="badges">${pill(project.status)}<span class="tag">${esc(projectCategoryLabel(project.category))}</span>${project.featured ? `<span class="tag tag--accent">${t("projects.featured")}</span>` : ""}</div>` +
          `<h1>${esc(loc(project.title))}</h1>` +
          `<p class="page-lead">${esc(loc(project.summary))}</p>` +
        "</header>" +
        '<div class="project-layout">' +
          '<div class="project-main">' +
            `<figure class="project-figure"><div class="project-figure__frame">${projectPreview(project.preview)}</div><figcaption>${t("project.previewLabel")}</figcaption></figure>` +
            `<section class="info-block"><h2>${t("project.aboutTitle")}</h2><p>${esc(loc(project.description))}</p></section>` +
            `<div class="project-lists">` +
              `<section class="info-block"><h2>${t("project.currentTitle")}</h2>${list(project.current)}</section>` +
              `<section class="info-block"><h2>${t("project.plannedTitle")}</h2>${list(project.planned)}</section>` +
            "</div>" +
          "</div>" +
          '<aside class="project-aside">' +
            '<section class="info-block">' +
              `<h2>${t("project.infoTitle")}</h2>` +
              '<dl class="info-rows">' +
                `<div><dt>${t("project.infoStatus")}</dt><dd>${pill(project.status)}</dd></div>` +
                `<div><dt>${t("project.infoRole")}</dt><dd>${esc(loc(project.role))}</dd></div>` +
                `<div><dt>${t("project.infoPlatform")}</dt><dd>${esc(loc(project.platform))}</dd></div>` +
                `<div><dt>${t("project.infoOwner")}</dt><dd>${esc(project.owner)}</dd></div>` +
                `<div><dt>${t("project.infoLink")}</dt><dd>${
                  project.link
                    ? `<a class="text-link" href="${esc(project.link)}" target="_blank" rel="noopener noreferrer">${esc(project.linkLabel || project.link)}${icon("external", "icon icon--sm")}</a>`
                    : `<span class="muted">${t("project.noLink")}</span>`
                }</dd></div>` +
              "</dl>" +
            "</section>" +
            `<a class="btn btn--outline btn--sm project-aside__updates" href="#/updates">${icon("updates")}${t("project.relatedUpdates")}</a>` +
          "</aside>" +
        "</div>" +
      "</div>"
    );
  }

  /* ----- Updates --------------------------------------------------------- */

  function updateCategoryLabel(cat) {
    return C.updateCategories[cat] ? loc(C.updateCategories[cat]) : cat;
  }

  function renderUpdates(query) {
    const initialCat = query && C.updateCategories[query.cat] ? query.cat : "all";
    return (
      '<div class="view-updates">' +
        '<header class="page-head">' +
          `<div><h1>${t("updates.title")}</h1><p class="page-lead">${t("updates.lead")}</p></div>` +
        "</header>" +
        `<div class="notice notice--sample">${icon("info")}<p>${t("updates.banner")}</p></div>` +
        '<div class="toolbar">' +
          '<label class="search-field">' +
            icon("search", "icon icon--sm") +
            `<span class="sr-only">${t("updates.searchPlaceholder")}</span>` +
            `<input type="search" id="updates-search" placeholder="${t("updates.searchPlaceholder")}" autocomplete="off">` +
          "</label>" +
          `<div class="chip-row" id="updates-chips" role="group" aria-label="${t("community.fieldCategory")}" data-initial="${esc(initialCat)}"></div>` +
        "</div>" +
        `<p class="result-line" id="updates-count" role="status"></p>` +
        '<div id="updates-list" class="timeline"></div>' +
      "</div>"
    );
  }

  function updateItemHtml(u, index) {
    return (
      `<article class="timeline-item" data-update="${u.id}">` +
        '<div class="timeline-item__rail" aria-hidden="true"><span class="timeline-item__dot"></span></div>' +
        '<div class="timeline-item__card">' +
          '<div class="timeline-item__meta">' +
            `<time datetime="${esc(u.date)}">${fmtDate(u.date)}</time>` +
            `<span class="tag tag--cat-${u.category}">${updateCategoryLabel(u.category)}</span>` +
            `<span class="pill pill--sample"><span class="pill__dot"></span>${t("updates.sampleBadge")}</span>` +
          "</div>" +
          `<h2 class="timeline-item__title"><a href="#/updates/${u.id}">${esc(loc(u.title))}</a></h2>` +
          `<p>${esc(loc(u.summary))}</p>` +
          `<a class="text-link" href="#/updates/${u.id}">${t("updates.readMore")}${icon("arrow", "icon icon--sm")}</a>` +
        "</div>" +
      "</article>"
    );
  }

  function bindUpdates(signal) {
    const view = $("#view");
    const f = { q: "", cat: "all" };
    const search = $("#updates-search", view);
    const chipsEl = $("#updates-chips", view);
    const listEl = $("#updates-list", view);
    const countEl = $("#updates-count", view);
    const initial = chipsEl.dataset.initial;
    if (initial && C.updateCategories[initial]) f.cat = initial;
    const cats = ["all"].concat(Object.keys(C.updateCategories));

    function renderChips() {
      chipsEl.innerHTML = cats
        .map((cat) => {
          const label = cat === "all" ? t("updates.all") : t("updates.cat." + cat);
          const active = f.cat === cat;
          return `<button class="chip${active ? " is-active" : ""}" type="button" data-ucat="${cat}" aria-pressed="${active}">${esc(label)}</button>`;
        })
        .join("");
    }

    function renderList() {
      const tokens = normText(f.q).split(/\s+/).filter(Boolean);
      const rows = C.updates
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : -1))
        .filter((u) => {
          if (f.cat !== "all" && u.category !== f.cat) return false;
          if (!tokens.length) return true;
          const hay = normText(`${fmtDate(u.date)} ${u.date} ${loc(u.title)} ${loc(u.summary)} ${updateCategoryLabel(u.category)} ${t("updates.sampleBadge")}`);
          return tokens.every((tok) => hay.includes(tok));
        });
      countEl.textContent = t("updates.resultCount", { n: rows.length });
      if (!rows.length) {
        listEl.innerHTML =
          '<div class="empty-state">' +
            `<div class="empty-state__icon">${icon("updates")}</div>` +
            `<h3>${t("updates.empty.title")}</h3><p>${t("updates.empty.body")}</p>` +
            `<button class="btn btn--outline btn--sm" type="button" data-uclear>${t("updates.clearFilters")}</button>` +
          "</div>";
        return;
      }
      listEl.innerHTML = rows.map(updateItemHtml).join("");
    }

    function clearFilters() {
      f.q = "";
      f.cat = "all";
      search.value = "";
      renderChips();
      renderList();
      if (location.hash.includes("?")) history.replaceState(null, "", "#/updates");
      search.focus({ preventScroll: true });
    }

    search.addEventListener("input", () => { f.q = search.value; renderList(); }, { signal });
    chipsEl.addEventListener(
      "click",
      (e) => {
        const btn = e.target.closest("[data-ucat]");
        if (!btn) return;
        f.cat = btn.dataset.ucat;
        renderChips();
        renderList();
        const again = chipsEl.querySelector(`[data-ucat="${f.cat}"]`);
        if (again) again.focus({ preventScroll: true });
      },
      { signal }
    );
    listEl.addEventListener("click", (e) => { if (e.target.closest("[data-uclear]")) clearFilters(); }, { signal });

    renderChips();
    renderList();
  }

  function renderUpdateDetail(id) {
    const sorted = C.updates.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const index = sorted.findIndex((u) => u.id === id);
    const update = sorted[index];
    if (!update) {
      return notFoundMarkup(t("updates.notFoundTitle"), t("updates.notFoundBody"), t("updates.notFoundCta"), "#/updates");
    }
    const newer = index > 0 ? sorted[index - 1] : null;
    const older = index < sorted.length - 1 ? sorted[index + 1] : null;
    const navLink = (item, dir, key) =>
      item
        ? `<a class="update-nav__link update-nav__link--${dir}" href="#/updates/${item.id}"><span class="update-nav__dir">${dir === "newer" ? "← " : ""}${t(key)}${dir === "older" ? " →" : ""}</span><strong>${esc(loc(item.title))}</strong></a>`
        : "<span></span>";
    return (
      '<div class="view-update">' +
        `<a class="back-link" href="#/updates">${icon("arrow", "icon icon--sm back-link__arrow")}${t("updates.back")}</a>` +
        '<article class="update-detail">' +
          '<header class="update-detail__head">' +
            '<div class="update-detail__meta">' +
              `<time datetime="${esc(update.date)}">${t("updates.sampleDate")}: ${fmtDate(update.date)}</time>` +
              `<span class="tag tag--cat-${update.category}">${updateCategoryLabel(update.category)}</span>` +
              `<span class="pill pill--sample"><span class="pill__dot"></span>${t("updates.sampleBadge")}</span>` +
            "</div>" +
            `<h1>${esc(loc(update.title))}</h1>` +
            `<p class="page-lead">${esc(loc(update.summary))}</p>` +
          "</header>" +
          `<div class="notice notice--sample">${icon("info")}<p>${t("updates.detailNote")}</p></div>` +
          `<div class="update-detail__body">${update.body.map((p) => `<p>${esc(loc(p))}</p>`).join("")}</div>` +
        "</article>" +
        '<nav class="update-nav" aria-label="' + t("updates.title") + '">' +
          navLink(newer, "newer", "updates.newer") +
          navLink(older, "older", "updates.older") +
        "</nav>" +
      "</div>"
    );
  }

  /* ----- About & not found ----------------------------------------------- */

  function renderAbout() {
    return (
      '<div class="view-about">' +
        '<header class="page-head"><div>' +
          `<p class="stage-pill">${icon("ai", "icon icon--sm")}<span>${esc(loc(brand.stage))}</span></p>` +
          `<h1>${t("about.title")}</h1><p class="page-lead">${t("about.lead")}</p>` +
        "</div></header>" +
        '<div class="about-grid">' +
          `<section class="info-block info-block--wide"><h2>${t("about.stageTitle")}</h2><p>${t("about.stageBody")}</p></section>` +
          `<section class="info-block info-block--wide"><h2>${t("about.areasTitle")}</h2>` +
            '<ul class="about-areas" role="list">' +
              C.areas
                .map(
                  (a) =>
                    `<li><a class="about-area about-area--${a.id}" href="${a.href}"><span class="about-area__icon">${icon(a.icon)}</span><span><strong>${t(a.labelKey)}</strong><span>${t(a.descKey)}</span></span>${icon("arrow", "icon icon--sm")}</a></li>`
                )
                .join("") +
            "</ul>" +
          "</section>" +
          `<section class="info-block"><h2>${t("about.ownerTitle")}</h2><p class="about-owner"><strong>${esc(brand.founder)}</strong><span>${t("about.ownerRole")}</span></p><p>${t("about.ownerBody")}</p></section>` +
          `<section class="info-block"><h2>${t("about.linksTitle")}</h2><div class="about-links">` +
            `<a class="text-link" href="${esc(brand.links.discord)}" target="_blank" rel="noopener noreferrer">${icon("community", "icon icon--sm")}${t("about.discord")}${icon("external", "icon icon--sm")}</a>` +
            `<a class="text-link" href="${esc(brand.links.github)}" target="_blank" rel="noopener noreferrer">${icon("projects", "icon icon--sm")}${t("about.github")}${icon("external", "icon icon--sm")}</a>` +
          "</div></section>" +
          `<section class="info-block info-block--wide"><h2>${t("about.dataTitle")}</h2><p>${t("about.dataBody")}</p></section>` +
          `<section class="info-block info-block--wide info-block--reset"><div><h2>${t("about.resetTitle")}</h2><p>${t("about.resetBody")}</p></div>${resetBoxHtml()}</section>` +
        "</div>" +
        `<p class="about-fonts">${t("about.fonts")}</p>` +
      "</div>"
    );
  }

  function notFoundMarkup(title, body, ctaLabel, href) {
    return (
      '<div class="view-notfound">' +
        '<div class="empty-state empty-state--panel">' +
          `<p class="notfound-code" aria-hidden="true">404</p>` +
          `<h1 class="sr-only">${esc(title)}</h1>` +
          `<h2>${esc(title)}</h2><p>${esc(body)}</p>` +
          `<a class="btn btn--primary" href="${esc(href || "#/")}">${esc(ctaLabel || t("notfound.cta"))}</a>` +
        "</div>" +
      "</div>"
    );
  }

  function renderNotFound() {
    return notFoundMarkup(t("notfound.title"), t("notfound.body"), t("notfound.cta"), "#/");
  }

  /* ----- Router ---------------------------------------------------------- */

  function parseRoute() {
    let hash = location.hash || "#/";
    if (!hash.startsWith("#/")) hash = "#/" + hash.replace(/^#/, "");
    const raw = hash.slice(1);
    const qIndex = raw.indexOf("?");
    const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
    const queryPart = qIndex >= 0 ? raw.slice(qIndex + 1) : "";
    const query = {};
    if (queryPart) {
      queryPart.split("&").forEach((pair) => {
        const [k, v] = pair.split("=");
        if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || "");
      });
    }
    const clean = pathPart.replace(/\/+$/, "") || "/";
    const segments = clean.split("/").filter(Boolean).map((s) => {
      try {
        return decodeURIComponent(s);
      } catch (_) {
        return s;
      }
    });
    return { path: clean, segments, query };
  }

  function resolveRoute(route) {
    const s = route.segments;
    if (!s.length) return { name: "home", area: null };
    if (s[0] === "about" && s.length === 1) return { name: "about", area: null };
    if (s[0] === "games") {
      if (s.length === 1) return { name: "games", area: "games" };
      if (s.length === 2 && s[1] === "upload") return { name: "upload", area: "games" };
      if (s.length === 2) return { name: "game", area: "games", param: s[1] };
    }
    if (s[0] === "ai") {
      if (s.length === 1) return { name: "ai", area: "ai" };
      if (s.length === 2 && s[1] === "tools") return { name: "ai-tools", area: "ai" };
    }
    if (s[0] === "community") {
      if (s.length === 1) return { name: "community", area: "community" };
      if (s.length === 2 && s[1] === "saved") return { name: "community-saved", area: "community" };
      if (s.length === 2 && s[1] === "new") return { name: "community-new", area: "community" };
      if (s.length === 3 && s[1] === "post") return { name: "community-post", area: "community", param: s[2] };
    }
    if (s.length === 1 && s[0] === "memes") return { name: "memes", area: "community", kind: "meme" };
    if (s.length === 1 && s[0] === "audio") return { name: "audio", area: "community", kind: "audio" };
    if (s.length === 1 && s[0] === "video") return { name: "video", area: "community", kind: "video" };
    if (s[0] === "projects") {
      if (s.length === 1) return { name: "projects", area: "projects" };
      if (s.length === 2) return { name: "project", area: "projects", param: s[1] };
    }
    if (s[0] === "updates") {
      if (s.length === 1) return { name: "updates", area: "updates" };
      if (s.length === 2) return { name: "update", area: "updates", param: s[1] };
    }
    return { name: "notfound", area: null };
  }

  function cleanupRoute() {
    if (state.routeAbort) state.routeAbort.abort();
    state.routeCleanup.forEach((fn) => {
      try {
        fn();
      } catch (_) {}
    });
    state.routeCleanup = [];
  }

  function focusMain() {
    const main = $("#main");
    if (main) main.focus({ preventScroll: true });
  }

  function renderRoute(opts) {
    const options = opts || {};
    cleanupRoute();
    const parsed = parseRoute();
    const resolved = resolveRoute(parsed);
    state.route = { ...resolved, segments: parsed.segments, query: parsed.query, path: parsed.path };
    const controller = new AbortController();
    state.routeAbort = controller;

    if (resolved.kind) state.route.kind = resolved.kind;

    let html = "";
    switch (resolved.name) {
      case "home": html = renderHome(); break;
      case "about": html = renderAbout(); break;
      case "memes":
      case "audio":
      case "video": html = renderMediaPage(resolved.kind); break;
      case "games": html = renderGames(); break;
      case "game": html = renderGameDetail(resolved.param); break;
      case "upload": html = renderUpload(); break;
      case "ai": html = renderAI(); break;
      case "ai-tools": html = renderAITools(); break;
      case "community": html = renderCommunityFeed(); break;
      case "community-saved": html = renderCommunitySaved(); break;
      case "community-new": html = renderCommunityNew(); break;
      case "community-post": html = renderCommunityPost(resolved.param); break;
      case "projects": html = renderProjects(); break;
      case "project": html = renderProjectDetail(resolved.param); break;
      case "updates": html = renderUpdates(parsed.query); break;
      case "update": html = renderUpdateDetail(resolved.param); break;
      default: html = renderNotFound();
    }

    const view = $("#view");
    view.innerHTML = html;
    const sig = controller.signal;

    switch (resolved.name) {
      case "home": refreshHomeMediaCounts(sig); break;
      case "memes":
      case "audio":
      case "video": bindMediaPage(sig, resolved.kind); break;
      case "games": bindGames(sig); break;
      case "game": bindGameDetail(sig, resolved.param); break;
      case "upload": bindUpload(sig); break;
      case "ai": bindAI(sig); break;
      case "community": bindCommunityFeed(sig); break;
      case "community-saved": bindCommunitySaved(sig); break;
      case "community-new": bindCommunityNew(sig); break;
      case "community-post": bindCommunityPost(sig, resolved.param); break;
      case "projects": bindProjects(sig); break;
      case "updates": bindUpdates(sig); break;
      default: break;
    }

    renderNav(state.route);

    // Default document title per route.
    const titles = {
      home: null,
      about: t("about.title"),
      games: t("games.title"),
      game: resolved.param ? null : t("games.title"),
      upload: t("upload.title"),
      ai: t("ai.title"),
      "ai-tools": t("ai.toolsTitle"),
      community: t("community.title"),
      "community-saved": t("community.savedTitle"),
      "community-new": t("community.newTitle"),
      "community-post": t("community.title"),
      memes: t("media.memes.title"),
      audio: t("media.audio.title"),
      video: t("media.video.title"),
      projects: t("projects.title"),
      project: t("projects.title"),
      updates: t("updates.title"),
      update: t("updates.title"),
      notfound: t("notfound.title")
    };
    let pageTitle = titles[resolved.name];
    if (resolved.name === "game") {
      const g = C.games.find((x) => x.id === resolved.param);
      pageTitle = g ? loc(g.title) : t("games.title");
    } else if (resolved.name === "project") {
      const p = C.projects.find((x) => x.id === resolved.param);
      pageTitle = p ? loc(p.title) : t("projects.title");
    } else if (resolved.name === "update") {
      const u = C.updates.find((x) => x.id === resolved.param);
      pageTitle = u ? loc(u.title) : t("updates.title");
    } else if (resolved.name === "community-post") {
      const p = state.posts.find((x) => x.id === resolved.param);
      pageTitle = p ? loc(p.title) : t("community.title");
    }
    document.title = pageTitle ? `${pageTitle} — ${brand.name}` : `${brand.name} — ${loc(brand.tagline)}`;

    if (!options.preserveScroll) {
      window.scrollTo(0, 0);
    }
    if (options.focus) {
      focusMain();
    }
  }

  /* ----- Reset demo data ------------------------------------------------- */

  function resetDemoData() {
    cancelPending();
    Object.keys(KEYS).forEach((k) => removeKey(KEYS[k]));
    state.posts = loadCommunity();
    state.chats = [];
    state.activeChatId = null;
    state.gameBest = null;
    state.pending = null;
    renderProfilePopover();
    const finish = () => {
      renderRoute({ preserveScroll: true });
      showToast(t("profile.resetDone"));
    };
    if (DN.media && typeof DN.media.reset === "function") {
      DN.media.reset().catch(() => {}).then(finish);
    } else {
      finish();
    }
  }

  function bindResetBoxes() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-reset]");
      if (!btn) return;
      const box = btn.closest("[data-reset-box]");
      if (!box) return;
      const action = btn.dataset.reset;
      const trigger = $("[data-reset=\"ask\"]", box);
      const confirmBox = $(".reset-box__confirm", box);
      if (action === "ask") {
        confirmBox.hidden = false;
        trigger.hidden = true;
        const yes = $("[data-reset=\"confirm\"]", box);
        if (yes) yes.focus({ preventScroll: true });
      } else if (action === "cancel") {
        confirmBox.hidden = true;
        trigger.hidden = false;
        trigger.focus({ preventScroll: true });
      } else if (action === "confirm") {
        confirmBox.hidden = true;
        trigger.hidden = false;
        resetDemoData();
      }
    });
  }

  /* ----- Global bindings ------------------------------------------------- */

  function bindStatic() {
    const skipLink = $(".skip-link");
    if (skipLink) {
      skipLink.addEventListener("click", (e) => {
        e.preventDefault();
        focusMain();
      });
    }

    const langSwitch = $(".lang-switch");
    if (langSwitch) {
      langSwitch.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-lang]");
        if (!btn) return;
        const lang = btn.dataset.lang;
        if (lang === DN.i18n.getLang()) return;
        setLanguage(lang);
        const again = $(`.lang-switch button[data-lang="${lang}"]`);
        if (again) again.focus({ preventScroll: true });
      });
    }

    const searchOpen = $("#search-open");
    if (searchOpen) searchOpen.addEventListener("click", openSearch);
    const searchClose = $("#search-close");
    if (searchClose) searchClose.addEventListener("click", () => closeSearch(true));
    if (searchLayer) {
      searchLayer.addEventListener("mousedown", (e) => {
        if (e.target === searchLayer) closeSearch(true);
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const first = searchResults.querySelector(".search-result");
          if (first) {
            e.preventDefault();
            const href = first.getAttribute("href");
            closeSearch(false);
            if (location.hash === href) renderRoute({ focus: true });
            else location.hash = href;
          }
        } else if (e.key === "ArrowDown") {
          const first = searchResults.querySelector(".search-result");
          if (first) {
            e.preventDefault();
            first.focus({ preventScroll: true });
          }
        }
      });
    }
    if (searchResults) {
      searchResults.addEventListener("keydown", (e) => {
        const links = $$(".search-result", searchResults);
        const idx = links.indexOf(document.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!links.length) return;
          const next = e.key === "ArrowDown" ? Math.min(links.length - 1, idx + 1) : Math.max(0, idx - 1);
          links[next].focus({ preventScroll: true });
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeSearch(true);
        } else if (e.key === "ArrowLeft" && idx === 0) {
          e.preventDefault();
          searchInput.focus({ preventScroll: true });
        }
      });
      searchResults.addEventListener("click", (e) => {
        const link = e.target.closest(".search-result");
        if (link) closeSearch(false);
      });
    }

    document.addEventListener("keydown", (e) => {
      const target = e.target;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (e.key === "Escape") {
        if (!searchLayer.hidden) {
          e.preventDefault();
          closeSearch(true);
          return;
        }
        if (catalogLayer && !catalogLayer.hidden) {
          e.preventDefault();
          closeCatalog(true);
          return;
        }
        if (!profilePop.hidden) {
          e.preventDefault();
          setProfileOpen(false);
          profileTrigger.focus({ preventScroll: true });
          return;
        }
      }
      if (!searchLayer.hidden || (catalogLayer && !catalogLayer.hidden)) {
        const layer = !searchLayer.hidden ? searchLayer : catalogDrawer;
        if (e.key === "Tab") {
          const focusables = $$("a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex=\"-1\"])", layer);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
        return;
      }
      if (typing) return;
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        openSearch();
      }
    });

    if (profileTrigger) {
      profileTrigger.addEventListener("click", () => {
        const open = profilePop.hidden;
        if (open) closeSearch(false);
        setProfileOpen(open, true);
      });
    }
    document.addEventListener("mousedown", (e) => {
      if (profilePop.hidden) return;
      if (profilePop.contains(e.target) || profileTrigger.contains(e.target)) return;
      setProfileOpen(false);
    });
    document.addEventListener("focusin", (e) => {
      if (profilePop.hidden) return;
      if (profilePop.contains(e.target) || profileTrigger.contains(e.target)) return;
      setProfileOpen(false);
    });

    if (catalogToggle) {
      catalogToggle.addEventListener("click", () => {
        if (!catalogLayer) return;
        if (catalogLayer.hidden) openCatalog();
        else closeCatalog(true);
      });
    }
    if (catalogLayer) {
      catalogLayer.addEventListener("click", (e) => {
        if (e.target.closest("[data-catalog-close]")) {
          closeCatalog(true);
          return;
        }
        if (e.target.closest("a[href]")) closeCatalog(false);
      });
    }

    const view = $("#view");
    view.addEventListener("click", (e) => {
      const link = e.target.closest('a[href^="#/"]');
      if (!link) return;
      setProfileOpen(false);
    });

    bindResetBoxes();
  }

  function boot() {
    state.posts = loadCommunity();
    state.chats = loadAI().conversations;
    state.activeChatId = state.chats.length ? state.chats[0].id : null;
    state.gameBest = loadGameBest();

    applyStaticI18n();
    renderProfilePopover();
    bindStatic();

    window.addEventListener("hashchange", () => {
      closeSearch(false);
      closeCatalog(false);
      setProfileOpen(false);
      renderRoute({ focus: true });
    });

    renderRoute({ focus: false });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
