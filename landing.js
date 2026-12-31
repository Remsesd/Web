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
     the viewport. Above-the-fold items use a CSS-only entrance; below-the-fold
     items are driven by GSAP + ScrollTrigger, which only touches inline styles
     once they scroll into view (so the initial page stays free of inline
     style attributes). Skipped entirely for reduced-motion users. */
  function setupReveal() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = $$(".lp-hero__copy, .lp-now, .lp-stats, .lp-ai-show__copy, .lp-ai-show__mock, .lp-group__head, .lp-stack__head, .lp-stack__item, .lp-about__copy, .lp-facts, .lp-contact > div, .lp-cards .lp-card, .lp-group__note");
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

    if (!below.length) return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    const canGsap =
      gsap &&
      ScrollTrigger &&
      typeof gsap.registerPlugin === "function" &&
      typeof gsap.fromTo === "function" &&
      typeof ScrollTrigger.create === "function";
    if (!canGsap) {
      cssReveal(below);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const seen = new Map();
    below.forEach((el) => {
      const parent = el.parentElement;
      const idx = parent ? seen.get(parent) || 0 : 0;
      if (parent) seen.set(parent, idx + 1);
      el.classList.add("lp-gsap-pending");
      ScrollTrigger.create({
        trigger: el,
        start: "top 90%",
        once: true,
        onEnter: () => {
          el.classList.remove("lp-gsap-pending");
          gsap.fromTo(
            el,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.55,
              ease: "power2.out",
              delay: Math.min(idx * 0.055, 0.33),
              onComplete: () => {
                if (typeof gsap.set === "function") gsap.set(el, { clearProps: "opacity,transform" });
                if (!el.getAttribute("style") || !el.getAttribute("style").trim()) el.removeAttribute("style");
              }
            }
          );
        }
      });
    });
  }

  /* 3D tilt on landing cards via vanilla-tilt. Instantiated lazily on the
     first pointerenter and destroyed on pointerleave so the initial page has
     no inline style attributes and reduced-motion/coarse pointers skip it. */
  function setupTilt() {
    if (typeof window.VanillaTilt !== "function") return;
    const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = () => window.matchMedia && window.matchMedia("(hover: none), (pointer: coarse)").matches;
    $$(".lp-card").forEach((card) => {
      let tilt = null;
      card.addEventListener("pointerenter", () => {
        if (tilt || reduced() || coarse()) return;
        try {
          tilt = new window.VanillaTilt(card, {
            max: 5,
            speed: 400,
            glare: false,
            scale: 1.01,
            gyroscope: false
          });
        } catch (_) {
          tilt = null;
        }
      });
      card.addEventListener("pointerleave", () => {
        if (!tilt) return;
        try {
          tilt.destroy();
        } catch (_) {}
        tilt = null;
        card.removeAttribute("style");
      });
    });
  }

  function boot() {
    applyStaticI18n();
    const year = $("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
    setupReveal();
    setupTilt();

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
