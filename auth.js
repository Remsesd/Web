/* Đám Này local account prototype (no backend, no network, no real auth).
   Accounts and the active session live in localStorage on this device only.
   Shared by dashboard.html (app.js) and ai.html (ai.js). */
(function () {
  if (window.DN && window.DN.auth) return;
  window.DN = window.DN || {};

  const KEY = "damnay:auth:v1";
  const MAX_NAME = 40;
  const MAX_EMAIL = 120;
  const listeners = new Set();

  function hashPass(password) {
    // Lightweight local-only digest so the raw password is not stored verbatim.
    // This is a UI prototype, not a security boundary.
    const input = "damnay-local:" + String(password || "");
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
      const code = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ code, 2246822519) >>> 0;
    }
    return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  function normEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function validEmail(email) {
    return email.length >= 3 && email.length <= MAX_EMAIL && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function initialOf(name) {
    const words = String(name || "")
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return "?";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  function load() {
    const empty = { accounts: [], active: null };
    let raw;
    try {
      raw = localStorage.getItem(KEY);
    } catch (_) {
      return empty;
    }
    if (!raw) return empty;
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (_) {
      return empty;
    }
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.accounts)) return empty;
    const accounts = [];
    const seen = new Set();
    for (const item of parsed.accounts) {
      if (!item || typeof item !== "object") continue;
      const email = normEmail(item.email);
      const name = String(item.name || "").trim().slice(0, MAX_NAME);
      const passHash = String(item.passHash || "");
      if (!validEmail(email) || !name || !passHash || seen.has(email)) continue;
      seen.add(email);
      accounts.push({
        id: String(item.id || "acc-" + email),
        name,
        email,
        passHash,
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now()
      });
    }
    let active = parsed.active ? normEmail(parsed.active) : null;
    if (active && !accounts.some((a) => a.email === active)) active = null;
    return { accounts, active };
  }

  let db = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ accounts: db.accounts, active: db.active }));
    } catch (_) {
      /* Storage unavailable: the session still works in memory for this visit. */
    }
  }

  function publicAccount(account) {
    if (!account) return null;
    return {
      id: account.id,
      name: account.name,
      email: account.email,
      initial: initialOf(account.name),
      createdAt: account.createdAt
    };
  }

  function emit() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch (_) {}
    });
  }

  function activeRecord() {
    if (!db.active) return null;
    return db.accounts.find((a) => a.email === db.active) || null;
  }

  const auth = {
    KEY,
    initial(name) {
      return initialOf(name);
    },
    getAccount() {
      return publicAccount(activeRecord());
    },
    accounts() {
      return db.accounts.map(publicAccount);
    },
    subscribe(fn) {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    register(rawName, rawEmail, rawPassword) {
      const name = String(rawName || "").trim().slice(0, MAX_NAME);
      const email = normEmail(rawEmail);
      const password = String(rawPassword || "");
      if (!name) return { ok: false, error: "name" };
      if (!validEmail(email)) return { ok: false, error: "email" };
      if (password.length < 6) return { ok: false, error: "password" };
      if (db.accounts.some((a) => a.email === email)) return { ok: false, error: "exists" };
      const record = {
        id: "acc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6),
        name,
        email,
        passHash: hashPass(password),
        createdAt: Date.now()
      };
      db.accounts.push(record);
      db.active = email;
      save();
      emit();
      return { ok: true, account: publicAccount(record) };
    },
    login(rawEmail, rawPassword) {
      const email = normEmail(rawEmail);
      if (!validEmail(email)) return { ok: false, error: "email" };
      const record = db.accounts.find((a) => a.email === email);
      if (!record) return { ok: false, error: "missing" };
      if (record.passHash !== hashPass(rawPassword)) return { ok: false, error: "wrong" };
      db.active = email;
      save();
      emit();
      return { ok: true, account: publicAccount(record) };
    },
    logout() {
      if (!db.active) return;
      db.active = null;
      save();
      emit();
    }
  };

  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    db = load();
    emit();
  });

  window.DN.auth = auth;
})();
