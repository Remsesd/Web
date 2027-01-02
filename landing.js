/* Public landing page: static markup, shared i18n + brand, no dependencies. */
(function () {
  const DN = window.DN;
  const brand = window.DAMNAY_BRAND;
  const t = (key, vars) => DN.t(key, vars);
  const loc = (value) => DN.loc(value);
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function closeMenus(except) {
    $$("[data-lp-menu]").forEach((menu) => {
      if (menu === except) return;
      menu.hidden = true;
      const id = menu.id;
      $$(`[aria-controls="${id}"]`).forEach((btn) => btn.setAttribute("aria-expanded", "false"));
    });
  }

  function toggleMenu(btn) {
    const menu = document.getElementById(btn.getAttribute("aria-controls"));
    if (!menu) return;
    const open = menu.hidden;
    closeMenus(open ? menu : null);
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const first = menu.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    }
  }

  function applyStaticI18n() {
    const lang = DN.i18n.getLang();
    document.documentElement.lang = lang;
    document.title = t("landing.docTitle");
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", t("landing.metaDesc"));
    const ogTitle = $('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute("content", t("landing.docTitle"));
    const ogDesc = $('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute("content", t("landing.metaDesc"));
    const ogLocale = $('meta[property="og:locale"]');
    if (ogLocale) ogLocale.setAttribute("content", lang === "en" ? "en_US" : "vi_VN");

    $$("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    $$("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    $$("[data-i18n-content]").forEach((el) => {
      el.setAttribute("content", t(el.dataset.i18nContent));
    });
    $$("[data-brand-name]").forEach((el) => {
      el.textContent = brand.name;
    });
    $$("[data-brand-founder]").forEach((el) => {
      el.textContent = brand.founder;
    });
    $$("[data-brand-mark]").forEach((el) => {
      el.setAttribute("src", brand.mark);
    });
    $$("[data-set-lang]").forEach((btn) => {
      btn.setAttribute("aria-checked", String(btn.dataset.setLang === lang));
    });
    $$("[data-lp-lang-code]").forEach((el) => {
      el.textContent = lang === "en" ? "EN" : "VI";
    });
  }

  function scrollToHash(hash) {
    if (!hash || hash === "#") return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (hash === "#top") {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    } else {
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    if (!target.hasAttribute("tabindex") && target !== document.body) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    try {
      history.replaceState(null, "", hash);
    } catch (_) {}
  }

  /* Scroll-reveal entrance: sections and cards slide in once as they enter
     the viewport. Pure CSS classes + IntersectionObserver, so there is no
     per-scroll JS work and the page stays free of inline style attributes.
     Skipped entirely for reduced-motion users. */
  function setupReveal() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = $$(".lp-hero__copy, .lp-visual, .lp-group__head, .lp-stack__head, .lp-stack__item, .lp-about__copy, .lp-facts, .lp-contact > div, .lp-cards .lp-card, .lp-group__note");
    if (!targets.length) return;

    const fold = window.innerHeight || document.documentElement.clientHeight || 720;
    const above = [];
    const below = [];
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < fold * 0.94) above.push(el);
      else below.push(el);
    });

    function cssReveal(list) {
      if (!list.length) return;
      list.forEach((el) => el.classList.add("lp-reveal"));
      // Let the hidden state paint once, then transition in. Once the
      // entrance finishes, drop the classes so hover transitions take over.
      window.setTimeout(() => {
        list.forEach((el) => el.classList.add("is-in"));
        window.setTimeout(() => {
          list.forEach((el) => el.classList.remove("lp-reveal", "is-in"));
        }, 1200);
      }, 30);
    }

    cssReveal(above);

    if (!below.length || typeof window.IntersectionObserver !== "function") return;
    below.forEach((el) => el.classList.add("lp-reveal"));
    const io = new window.IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          io.unobserve(el);
          el.classList.add("is-in");
          window.setTimeout(() => {
            el.classList.remove("lp-reveal", "is-in");
          }, 1200);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
    );
    below.forEach((el) => io.observe(el));
  }

  /* Interactive ecosystem preview: a small tab set in the hero. Only the
     selected panel is shown; arrow keys, Home and End move between tabs. */
  function setupPreviewTabs() {
    const root = $(".lp-preview");
    if (!root) return;
    const tabs = $$("[data-lp-tab]", root);
    const panels = $$("[data-lp-panel]", root);
    if (!tabs.length || !panels.length) return;

    function activate(name, focus) {
      tabs.forEach((tab) => {
        const on = tab.dataset.lpTab === name;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus({ preventScroll: true });
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.lpPanel !== name;
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(tab.dataset.lpTab, false));
      tab.addEventListener("keydown", (e) => {
        let next = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next < 0) return;
        e.preventDefault();
        activate(tabs[next].dataset.lpTab, true);
      });
    });
  }

  function boot() {
    applyStaticI18n();
    const year = $("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
    setupPreviewTabs();
    setupReveal();

    document.addEventListener("click", (e) => {
      const menuBtn = e.target.closest(".lp-menu-btn");
      if (menuBtn) {
        e.preventDefault();
        toggleMenu(menuBtn);
        return;
      }
      const langBtn = e.target.closest("[data-set-lang]");
      if (langBtn) {
        DN.i18n.setLang(langBtn.dataset.setLang, true);
        const trigger = $('[aria-controls="lang-menu"]');
        closeMenus(null);
        applyStaticI18n();
        if (trigger) trigger.focus({ preventScroll: true });
        return;
      }
      const anchor = e.target.closest('a[href^="#"]');
      if (anchor) {
        const hash = anchor.getAttribute("href");
        if (hash.length > 1 && document.getElementById(hash.slice(1))) {
          e.preventDefault();
          closeMenus(null);
          scrollToHash(hash);
          return;
        }
      }
      if (!e.target.closest(".lp-menu-wrap")) closeMenus(null);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const openBtn = $('.lp-menu-btn[aria-expanded="true"]');
      if (!openBtn) return;
      e.preventDefault();
      closeMenus(null);
      openBtn.focus({ preventScroll: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
