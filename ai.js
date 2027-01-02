/* Đám Này AI — dedicated full-screen chat workspace (ai.html).
   Local rule-based simulation, localStorage persistence, no network calls.
   Backend-ready: detectRule/ruleReply/scheduleReply are the only seams a real
   adapter needs to replace (see README / docs). CSP-safe: no inline styles or
   scripts, all strings and Markdown escaped before insertion. */
(function () {
  const DN = window.DN;
  const C = DN.content;
  const brand = window.DAMNAY_BRAND || { name: "Đám Này", mark: "logo/mark.svg" };
  const t = (key, vars) => DN.t(key, vars);
  const loc = (value) => DN.loc(value);
  const icon = (name, cls) => DN.icon(name, cls);
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const KEYS = {
    ai: "damnay:ai:v1",
    model: "damnay:ai:model",
    settings: "damnay:ai:settings"
  };
  const MAX_FILES = 3;
  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const SUGGESTIONS = ["ai.suggestion1", "ai.suggestion2", "ai.suggestion3", "ai.suggestion4"];
  const MODELS = [
    { id: "core-sim", name: "Core Sim", default: true, delay: 750, descKey: "ai.model.sim.desc" },
    { id: "core-think", name: "Core Think", delay: 1050, descKey: "ai.model.think.desc" },
    { id: "core-lite", name: "Core Lite", delay: 480, descKey: "ai.model.lite.desc" }
  ];
  const THEMES = ["light", "dark", "system"];
  const VOICES = ["off", "vi-female", "vi-male", "en-female", "en-male"];
  const PROVIDERS = ["deepseek", "openai", "custom"];
  const SETTINGS_TABS = ["general", "api", "profile", "data", "about"];
  const DEFAULT_SETTINGS = {
    theme: "dark",
    voice: "off",
    provider: "deepseek",
    baseUrl: "",
    apiKey: "",
    apiModel: ""
  };

  const state = {
    chats: [],
    activeId: null,
    pending: null,
    pendingFiles: [],
    editing: null,
    model: MODELS[0].id,
    search: "",
    openMenuId: null,
    renameId: null,
    confirmId: null,
    settings: Object.assign({}, DEFAULT_SETTINGS),
    settingsTab: "general",
    settingsKeyVisible: false,
    authMode: "login",
    authPassVisible: false,
    authError: ""
  };

  let settingsReturnFocus = null;
  let authReturnFocus = null;

  /* ----- Small helpers ---------------------------------------------------- */

  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  }

  function normText(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  function fmtBytes(bytes) {
    const n = Number(bytes) || 0;
    const locale = DN.i18n.getLang() === "vi" ? "vi-VN" : "en-US";
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`;
    if (n >= 1024) return `${(n / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} KB`;
    return `${n} B`;
  }

  function readJSON(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return undefined;
      return JSON.parse(raw);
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

  let toastTimer = 0;
  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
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

  /* ----- Persistence ------------------------------------------------------ */

  function normalizeAI(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.conversations)) return [];
    const out = [];
    const seen = new Set();
    for (const c of raw.conversations) {
      if (!c || typeof c !== "object" || typeof c.id !== "string" || !c.id || !Array.isArray(c.messages)) continue;
      if (seen.has(c.id)) continue;
      const messages = [];
      for (const m of c.messages) {
        if (!m || typeof m !== "object") continue;
        if (m.role === "user" && typeof m.text === "string" && m.text.trim()) {
          const msg = { role: "user", text: m.text, at: typeof m.at === "number" ? m.at : Date.now() };
          if (Array.isArray(m.files)) {
            const files = m.files
              .filter((f) => f && typeof f.name === "string" && f.name.trim())
              .slice(0, MAX_FILES)
              .map((f) => ({
                name: f.name.slice(0, 120),
                size: Math.max(0, Number(f.size) || 0),
                type: typeof f.type === "string" ? f.type.slice(0, 80) : ""
              }));
            if (files.length) msg.files = files;
          }
          messages.push(msg);
        } else if (m.role === "assistant") {
          const rule = Object.prototype.hasOwnProperty.call(C.aiReplies, m.rule) ? m.rule : "fallback";
          messages.push({ role: "assistant", rule, at: typeof m.at === "number" ? m.at : Date.now() });
        }
      }
      if (!messages.length) continue;
      seen.add(c.id);
      const conv = {
        id: c.id,
        createdAt: typeof c.createdAt === "number" ? c.createdAt : messages[0].at,
        updatedAt: typeof c.updatedAt === "number" ? c.updatedAt : messages[messages.length - 1].at,
        pinned: Boolean(c.pinned),
        messages
      };
      if (typeof c.title === "string" && c.title.trim()) conv.title = c.title.trim().slice(0, 80);
      out.push(conv);
    }
    return out;
  }

  function loadChats() {
    const raw = readJSON(KEYS.ai);
    if (raw === undefined) return [];
    return normalizeAI(raw);
  }

  function saveChats() {
    writeJSON(KEYS.ai, { conversations: state.chats });
    searchCache = new WeakMap();
  }

  function loadModel() {
    try {
      const saved = localStorage.getItem(KEYS.model);
      if (MODELS.some((m) => m.id === saved)) return saved;
    } catch (_) {}
    return MODELS[0].id;
  }

  function saveModel() {
    try {
      localStorage.setItem(KEYS.model, state.model);
    } catch (_) {}
  }

  function currentModel() {
    return MODELS.find((m) => m.id === state.model) || MODELS[0];
  }

  function activeChat() {
    return state.chats.find((c) => c.id === state.activeId) || null;
  }

  function chatTitle(conv) {
    if (!conv) return t("ai.untitled");
    if (typeof conv.title === "string" && conv.title.trim()) return conv.title.trim();
    const first = conv.messages.find((m) => m.role === "user");
    if (!first) return t("ai.untitled");
    const text = first.text.replace(/\s+/g, " ").trim();
    return text.length > 46 ? text.slice(0, 45).trimEnd() + "…" : text;
  }

  /* ----- Markdown renderer (self-contained, escaped, CSP-safe) ------------ */

  function safeHref(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (raw.startsWith("#/")) return "dashboard.html" + raw;
    if (/^(https?:|mailto:)/i.test(raw)) return raw;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw) && /^[a-z0-9._/~?&=#%+-]+$/i.test(raw)) return raw;
    return "";
  }

  function emph(escaped) {
    return escaped
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^\w*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/(^|[^\w])_([^_\n]+)_(?=[^\w]|$)/g, "$1<em>$2</em>");
  }

  function renderInline(raw) {
    const codeParts = String(raw == null ? "" : raw).split(/(`[^`]+`)/g);
    return codeParts
      .map((part) => {
        if (/^`[^`]+`$/.test(part)) return `<code>${esc(part.slice(1, -1))}</code>`;
        const linkParts = part.split(/(\[[^\]]+\]\([^)\s]+\))/g);
        return linkParts
          .map((piece) => {
            const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(piece);
            if (m) {
              const href = safeHref(m[2]);
              if (!href) return esc(piece);
              const ext = /^https?:\/\//i.test(href);
              return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${emph(esc(m[1]))}</a>`;
            }
            return emph(esc(piece));
          })
          .join("");
      })
      .join("");
  }

  function renderMarkdown(src) {
    const lines = String(src == null ? "" : src).replace(/\r\n?/g, "\n").split("\n");
    const isBlank = (line) => /^\s*$/.test(line);
    let html = "";
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (isBlank(line)) {
        i++;
        continue;
      }
      const fence = /^```\s*([\w+#.-]*)\s*$/.exec(line);
      if (fence) {
        const lang = fence[1] || "code";
        i++;
        const code = [];
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          code.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        html +=
          '<div class="md-code">' +
            '<div class="md-code__head">' +
              `<span class="md-code__lang">${esc(lang)}</span>` +
              `<button class="md-code__copy" type="button" data-code-copy aria-label="${esc(t("ai.copyCode"))}" title="${esc(t("ai.copyCode"))}">${icon("copy", "icon icon--sm")}<span>${esc(t("ai.copyCode"))}</span></button>` +
            "</div>" +
            `<pre><code>${esc(code.join("\n"))}</code></pre>` +
          "</div>";
        continue;
      }
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) {
        const level = Math.min(6, heading[1].length);
        html += `<h${level}>${renderInline(heading[2])}</h${level}>`;
        i++;
        continue;
      }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
        html += "<hr>";
        i++;
        continue;
      }
      if (/^\s*>/.test(line)) {
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ""));
          i++;
        }
        html += `<blockquote><p>${renderInline(buf.join(" "))}</p></blockquote>`;
        continue;
      }
      if (
        line.includes("|") &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])
      ) {
        const splitRow = (row) =>
          row
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());
        const head = splitRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && !isBlank(lines[i])) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        html +=
          '<div class="md-table-wrap"><table><thead><tr>' +
          head.map((cell) => `<th>${renderInline(cell)}</th>`).join("") +
          "</tr></thead><tbody>" +
          rows
            .map(
              (row) =>
                "<tr>" +
                head.map((_, idx) => `<td>${renderInline(row[idx] || "")}</td>`).join("") +
                "</tr>"
            )
            .join("") +
          "</tbody></table></div>";
        continue;
      }
      const ul = /^\s*[-*+]\s+(.+)$/.exec(line);
      const ol = /^\s*\d+[.)]\s+(.+)$/.exec(line);
      if (ul || ol) {
        const ordered = Boolean(ol);
        let items = "";
        while (i < lines.length) {
          const m = ordered ? /^\s*\d+[.)]\s+(.+)$/.exec(lines[i]) : /^\s*[-*+]\s+(.+)$/.exec(lines[i]);
          if (!m) break;
          items += `<li>${renderInline(m[1])}</li>`;
          i++;
        }
        html += ordered ? `<ol>${items}</ol>` : `<ul>${items}</ul>`;
        continue;
      }
      const para = [line];
      i++;
      while (
        i < lines.length &&
        !isBlank(lines[i]) &&
        !/^(```|#{1,6}\s|\s*>|\s*[-*+]\s+|\s*\d+[.)]\s+)/.test(lines[i]) &&
        !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i])
      ) {
        if (
          lines[i].includes("|") &&
          i + 1 < lines.length &&
          /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])
        ) {
          break;
        }
        para.push(lines[i]);
        i++;
      }
      html += `<p>${para.map(renderInline).join("<br>")}</p>`;
    }
    return html;
  }

  /* ----- Rules & backend-ready seams -------------------------------------- */

  function detectRule(text) {
    const normalized = normText(text);
    for (const rule of C.aiRules) {
      if (rule.re.test(normalized)) return rule.id;
    }
    return "fallback";
  }

  function ruleReply(rule) {
    const key = Object.prototype.hasOwnProperty.call(C.aiReplies, rule) ? rule : "fallback";
    return loc(C.aiReplies[key]);
  }

  function ruleLinks(rule) {
    return (C.aiRuleLinks[rule] || []).map((link) => ({
      href: safeHref(link.href),
      label: t(link.labelKey)
    }));
  }

  /* ----- Attachment helpers ----------------------------------------------- */

  const TEXT_EXT = /\.(txt|md|markdown|json|csv|log|js|mjs|cjs|ts|css|html?|xml|ya?ml|svg)$/i;

  function fileAllowed(file) {
    const type = String((file && file.type) || "").toLowerCase();
    if (type.startsWith("text/") || type.startsWith("image/")) return true;
    if (type === "application/json" || type === "application/xml") return true;
    return TEXT_EXT.test(String((file && file.name) || ""));
  }

  function fileSize(file) {
    return Math.max(0, Number(file && file.size) || 0);
  }

  function addPendingFile(file) {
    if (!file) return;
    if (state.pendingFiles.length >= MAX_FILES) {
      showToast(t("ai.attachMax"));
      return;
    }
    if (!fileAllowed(file)) {
      showToast(t("ai.attachUnsupported"));
      return;
    }
    if (fileSize(file) > MAX_FILE_BYTES) {
      showToast(t("ai.attachTooBig"));
      return;
    }
    const name = String(file.name || "file").slice(0, 120);
    state.pendingFiles.push({ name, size: fileSize(file), type: String(file.type || "").slice(0, 80) });
    showToast(t("ai.attachAdded", { name }));
  }

  /* ----- Rendering -------------------------------------------------------- */

  function renderEmptyHtml() {
    return (
      '<div class="ai-empty">' +
        `<div class="ai-empty__icon">${icon("ai")}</div>` +
        `<p class="ai-empty__eyebrow">${esc(t("ai.emptyEyebrow"))}</p>` +
        `<h2>${esc(t("ai.emptyTitle"))}</h2>` +
        `<p class="ai-empty__body">${esc(t("ai.emptyBody"))}</p>` +
        `<div class="ai-suggestions" role="group" aria-label="${esc(t("ai.suggestionsLabel"))}">` +
          SUGGESTIONS.map(
            (key, idx) =>
              '<button class="suggestion" type="button" data-suggest="' + (idx + 1) + '">' +
                `<span class="suggestion__num">0${idx + 1}</span>` +
                `<span class="suggestion__text">${esc(t(key))}</span>` +
                icon("arrow", "icon icon--sm") +
              "</button>"
          ).join("") +
        "</div>" +
        '<p class="ai-empty__foot"><span>NO API</span><span>LOCALSTORAGE</span><span>MARKDOWN</span></p>' +
      "</div>"
    );
  }

  function renderUserMessage(msg, index, conv) {
    const isEditing = Boolean(state.editing && state.editing.convId === conv.id && state.editing.index === index);
    let inner = "";
    if (isEditing) {
      inner =
        '<form class="msg__edit" data-edit-form>' +
          `<label for="ai-edit-input-${index}">${esc(t("ai.editLabel"))}</label>` +
          `<textarea id="ai-edit-input-${index}" maxlength="1000">${esc(msg.text)}</textarea>` +
          '<div class="msg__edit-actions">' +
            `<button class="ai-mini-btn" type="button" data-msg-act="edit-cancel">${esc(t("ai.editCancel"))}</button>` +
            `<button class="ai-mini-btn ai-mini-btn--primary" type="submit">${esc(t("ai.editSend"))}</button>` +
          "</div>" +
        "</form>";
    } else {
      inner =
        `<div class="msg__bubble">${esc(msg.text)}</div>` +
        (msg.files && msg.files.length
          ? '<div class="msg__files">' +
            msg.files
              .map((f) => `<span class="msg__file">${icon("file", "icon icon--sm")}<span>${esc(f.name)}</span></span>`)
              .join("") +
            "</div>"
          : "") +
        `<p class="msg__meta">${esc(t("ai.you"))}</p>` +
        '<div class="msg__tools">' +
          `<button class="msg__act" type="button" data-msg-act="edit" data-msg-index="${index}" aria-label="${esc(t("ai.edit"))}" title="${esc(t("ai.edit"))}">${icon("edit", "icon icon--sm")}<span>${esc(t("ai.edit"))}</span></button>` +
        "</div>";
    }
    return `<div class="msg msg--user" data-msg-index="${index}"><div class="msg__main">${inner}</div></div>`;
  }

  function renderBotMessage(msg, index, showRegen) {
    const rule = Object.prototype.hasOwnProperty.call(C.aiReplies, msg.rule) ? msg.rule : "fallback";
    const links = ruleLinks(rule);
    return (
      `<div class="msg msg--bot" data-msg-index="${index}">` +
        `<span class="msg__avatar" aria-hidden="true"><img src="${esc(brand.mark)}" alt="" width="22" height="22"></span>` +
        '<div class="msg__main">' +
          `<p class="msg__meta">${esc(t("ai.bot"))}</p>` +
          `<div class="msg__bubble">${renderMarkdown(ruleReply(rule))}</div>` +
          (links.length
            ? '<div class="msg__links">' +
              links
                .map((link) => `<a class="msg__link" href="${esc(link.href)}">${esc(link.label)}${icon("arrow", "icon icon--sm")}</a>`)
                .join("") +
              "</div>"
            : "") +
          '<div class="msg__tools">' +
            `<button class="msg__copy" type="button" data-copy-rule="${esc(rule)}" aria-label="${esc(t("ai.copy"))}" title="${esc(t("ai.copy"))}">${icon("copy", "icon icon--sm")}<span>${esc(t("ai.copy"))}</span></button>` +
            (showRegen
              ? `<button class="msg__act" type="button" data-msg-act="regenerate" aria-label="${esc(t("ai.regenerate"))}" title="${esc(t("ai.regenerate"))}">${icon("refresh", "icon icon--sm")}<span>${esc(t("ai.regenerate"))}</span></button>`
              : "") +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function typingHtml() {
    return (
      '<div class="msg msg--bot msg--typing">' +
        `<span class="msg__avatar" aria-hidden="true"><img src="${esc(brand.mark)}" alt="" width="22" height="22"></span>` +
        '<div class="msg__main">' +
          `<p class="msg__meta">${esc(t("ai.bot"))}</p>` +
          `<div class="msg__bubble"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr-only">${esc(t("ai.typing"))}</span></div>` +
        "</div>" +
      "</div>"
    );
  }

  function renderThreadHtml(conv) {
    const pending = Boolean(state.pending && state.pending.convId === conv.id);
    const messages = conv.messages;
    const lastIndex = messages.length - 1;
    let html = '<div class="ai-thread">';
    messages.forEach((msg, index) => {
      if (msg.role === "user") html += renderUserMessage(msg, index, conv);
      else html += renderBotMessage(msg, index, !pending && index === lastIndex);
    });
    if (pending) {
      html += typingHtml();
    } else if (messages[lastIndex] && messages[lastIndex].role === "user") {
      html +=
        '<div class="ai-retry">' +
          `<button class="ai-mini-btn" type="button" data-msg-act="regenerate">${icon("refresh", "icon icon--sm")}<span>${esc(t("ai.regenerate"))}</span></button>` +
        "</div>";
    }
    html += "</div>";
    return html;
  }

  function renderConvItem(conv) {
    const active = conv.id === state.activeId;
    const pending = Boolean(state.pending && state.pending.convId === conv.id);
    const menuOpen = state.openMenuId === conv.id;
    const renaming = state.renameId === conv.id;
    const confirming = state.confirmId === conv.id;
    let html =
      `<div class="ai-conv-item${active ? " is-active" : ""}${conv.pinned ? " is-pinned" : ""}${menuOpen ? " is-menu-open" : ""}" data-conv-item="${esc(conv.id)}">`;
    if (renaming) {
      html +=
        '<form class="ai-conv__rename" data-rename-form>' +
          `<label for="ai-rename-${esc(conv.id)}">${esc(t("ai.renameLabel"))}</label>` +
          `<input id="ai-rename-${esc(conv.id)}" type="text" maxlength="80" autocomplete="off" value="${esc(chatTitle(conv))}">` +
          '<div class="ai-confirm__actions">' +
            `<button class="ai-mini-btn ai-mini-btn--primary" type="submit">${esc(t("ai.renameSave"))}</button>` +
            `<button class="ai-mini-btn" type="button" data-conv-act="rename-cancel">${esc(t("ai.renameCancel"))}</button>` +
          "</div>" +
        "</form>";
    } else {
      html +=
        `<button class="ai-conv" type="button" data-chat-id="${esc(conv.id)}"${active ? ' aria-current="true"' : ""}>` +
          `<span class="ai-conv__icon" aria-hidden="true">${icon(conv.pinned ? "pin" : "comment", "icon icon--sm")}</span>` +
          '<span class="ai-conv__body">' +
            `<span class="ai-conv__title">${esc(chatTitle(conv))}</span>` +
            `<span class="ai-conv__meta">${esc(pending ? t("ai.typing") : t("ai.messageCount", { n: conv.messages.length }))}</span>` +
          "</span>" +
        "</button>" +
        `<button class="ai-conv__menu-btn" type="button" data-conv-menu="${esc(conv.id)}" aria-haspopup="menu" aria-expanded="${menuOpen ? "true" : "false"}" aria-label="${esc(t("ai.convActions"))}">${icon("dots", "icon icon--sm")}</button>`;
      if (menuOpen) {
        html +=
          '<div class="ai-conv__menu" role="menu">' +
            `<button type="button" role="menuitem" data-conv-act="pin">${icon("pin", "icon icon--sm")}<span>${esc(t(conv.pinned ? "ai.unpin" : "ai.pin"))}</span></button>` +
            `<button type="button" role="menuitem" data-conv-act="rename">${icon("edit", "icon icon--sm")}<span>${esc(t("ai.rename"))}</span></button>` +
            `<button type="button" role="menuitem" data-conv-act="export">${icon("download", "icon icon--sm")}<span>${esc(t("ai.export"))}</span></button>` +
            `<button type="button" role="menuitem" class="is-danger" data-conv-act="delete">${icon("trash", "icon icon--sm")}<span>${esc(t("ai.delete"))}</span></button>` +
          "</div>";
      }
      if (confirming) {
        html +=
          `<div class="ai-confirm" role="alertdialog" aria-label="${esc(t("ai.deleteConfirm"))}">` +
            `<p>${esc(t("ai.deleteConfirm"))}</p>` +
            '<div class="ai-confirm__actions">' +
              `<button class="ai-mini-btn ai-mini-btn--danger" type="button" data-conv-act="delete-yes">${esc(t("ai.deleteYes"))}</button>` +
              `<button class="ai-mini-btn" type="button" data-conv-act="delete-no">${esc(t("ai.deleteNo"))}</button>` +
            "</div>" +
          "</div>";
      }
    }
    html += "</div>";
    return html;
  }

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function bucketFor(ts) {
    const today = startOfDay(Date.now());
    const value = typeof ts === "number" ? ts : Date.now();
    if (value >= today) return "today";
    if (value >= today - 6 * 86400000) return "week";
    return "older";
  }

  let searchCache = new WeakMap();

  function convHaystack(conv) {
    let hay = searchCache.get(conv);
    if (hay !== undefined) return hay;
    const body = conv.messages
      .map((m) => (m.role === "user" ? m.text : ruleReply(m.rule)))
      .join(" ");
    hay = normText(`${chatTitle(conv)} ${body}`);
    searchCache.set(conv, hay);
    return hay;
  }

  function matchesSearch(conv, normalizedQuery) {
    if (!normalizedQuery) return true;
    return convHaystack(conv).includes(normalizedQuery);
  }

  function renderHistoryHtml() {
    const query = normText(state.search.trim());
    const filtered = state.chats.filter((conv) => matchesSearch(conv, query));
    if (!filtered.length) {
      return `<p class="ai-history__empty ai-list__empty">${esc(query ? t("ai.historyNoMatch") : t("ai.noConversations"))}</p>`;
    }
    const byRecent = (a, b) => b.updatedAt - a.updatedAt;
    const pinned = filtered.filter((c) => c.pinned).sort(byRecent);
    const rest = filtered.filter((c) => !c.pinned).sort(byRecent);
    const groups = [];
    if (pinned.length) groups.push({ label: t("ai.historyPinned"), items: pinned });
    const today = [];
    const week = [];
    const older = [];
    for (const conv of rest) {
      const bucket = bucketFor(conv.updatedAt);
      (bucket === "today" ? today : bucket === "week" ? week : older).push(conv);
    }
    if (today.length) groups.push({ label: t("ai.historyToday"), items: today });
    if (week.length) groups.push({ label: t("ai.historyWeek"), items: week });
    if (older.length) groups.push({ label: t("ai.historyOlder"), items: older });
    return groups
      .map(
        (group) =>
          '<section class="ai-history__group">' +
            `<h3 class="ai-history__label">${esc(group.label)}</h3>` +
            group.items.map(renderConvItem).join("") +
          "</section>"
      )
      .join("");
  }

  function renderModelMenuHtml() {
    return MODELS.map((model) => {
      const active = model.id === state.model;
      return (
        `<button class="ai-model-option${active ? " is-active" : ""}" type="button" role="option" aria-selected="${active ? "true" : "false"}" data-model-id="${esc(model.id)}">` +
          '<span class="ai-model-option__radio" aria-hidden="true"></span>' +
          '<span class="ai-model-option__body">' +
            `<span class="ai-model-option__name">${esc(model.name)}${model.default ? `<span class="ai-model-option__badge">${esc(t("ai.model.default"))}</span>` : ""}</span>` +
            `<span class="ai-model-option__desc">${esc(t(model.descKey))}</span>` +
          "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderAttachmentsHtml() {
    if (!state.pendingFiles.length) return "";
    return state.pendingFiles
      .map(
        (file, index) =>
          '<span class="ai-attachment">' +
            icon("file", "icon icon--sm") +
            `<span class="ai-attachment__name">${esc(file.name)}</span>` +
            `<span class="ai-attachment__size">${esc(fmtBytes(file.size))}</span>` +
            `<button class="ai-attachment__remove" type="button" data-remove-file="${index}" aria-label="${esc(t("ai.removeFile", { name: file.name }))}">${icon("close", "icon icon--sm")}</button>` +
          "</span>"
      )
      .join("");
  }

  /* ----- Refresh ---------------------------------------------------------- */

  function syncSendState() {
    const input = $("#ai-input");
    const send = $("#ai-send");
    if (!input || !send) return;
    send.disabled = Boolean(state.pending) || !input.value.trim();
  }

  function refreshTitle() {
    const el = $("#ai-chat-title");
    if (!el) return;
    const conv = activeChat();
    el.textContent = conv ? chatTitle(conv) : t("ai.untitled");
  }

  function refreshHistory() {
    const el = $("#ai-history");
    if (!el) return;
    el.innerHTML = renderHistoryHtml();
    if (state.renameId) {
      const input = $("[data-rename-form] input", el);
      if (input) {
        input.focus({ preventScroll: true });
        try {
          input.select();
        } catch (_) {}
      }
    }
  }

  function refreshMessages(scroll) {
    const wrap = $("#ai-messages");
    if (!wrap) return;
    const conv = activeChat();
    wrap.setAttribute("aria-busy", String(Boolean(state.pending)));
    if (!conv || !conv.messages.length) {
      wrap.innerHTML = renderEmptyHtml();
    } else {
      wrap.innerHTML = renderThreadHtml(conv);
      if (state.editing) {
        const editArea = $("[data-edit-form] textarea", wrap);
        if (editArea) editArea.focus({ preventScroll: true });
      }
    }
    if (scroll) wrap.scrollTop = wrap.scrollHeight;
  }

  function refreshComposer() {
    const input = $("#ai-input");
    const send = $("#ai-send");
    const stopBtn = $('[data-ai="stop"]');
    const pending = Boolean(state.pending);
    if (send) send.hidden = pending;
    if (stopBtn) stopBtn.hidden = !pending;
    const attachBtn = $('[data-ai="attach"]');
    if (attachBtn) attachBtn.disabled = pending;
    const att = $("#ai-attachments");
    if (att) {
      const html = renderAttachmentsHtml();
      att.innerHTML = html;
      att.hidden = !html;
    }
    const modelName = $("#ai-model-name");
    if (modelName) modelName.textContent = currentModel().name;
    const modelMenu = $("#ai-model-menu");
    if (modelMenu) modelMenu.innerHTML = renderModelMenuHtml();
    if (input && send) send.disabled = pending || !input.value.trim();
  }

  function refreshAll(scroll) {
    refreshTitle();
    refreshHistory();
    refreshMessages(scroll);
    refreshComposer();
    updateUsage();
  }

  /* ----- Language --------------------------------------------------------- */

  function applyStaticI18n() {
    const lang = DN.i18n.getLang();
    document.documentElement.lang = lang;
    document.title = t("ai.docTitle");
    $$("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    $$("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    $$("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    $$("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.dataset.i18nTitle));
    });
    $$("[data-i18n-content]").forEach((el) => {
      el.setAttribute("content", t(el.dataset.i18nContent));
    });
    $$(".lang-switch button[data-lang]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });
    $$("[data-brand-name]").forEach((el) => {
      el.textContent = brand.name;
    });
    $$("[data-brand-mark]").forEach((el) => {
      el.setAttribute("src", brand.mark);
    });
    syncCollapseUi();
    updateAccountUi();
    refreshSettingsUi();
    renderProfileSettings();
    refreshAuthModal();
  }

  function switchLang(lang) {
    if (lang !== "vi" && lang !== "en") return;
    if (DN.i18n.getLang() === lang) return;
    DN.i18n.setLang(lang, true);
    searchCache = new WeakMap();
    state.openMenuId = null;
    state.confirmId = null;
    applyStaticI18n();
    refreshAll(false);
  }

  /* ----- Conversation mutations ------------------------------------------- */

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

  function scheduleReply(conv, rule) {
    const delay = currentModel().delay;
    const timer = setTimeout(() => {
      if (!state.pending || state.pending.convId !== conv.id) return;
      state.pending = null;
      const target = state.chats.find((c) => c.id === conv.id);
      if (target) {
        target.messages.push({ role: "assistant", rule, at: Date.now() });
        target.updatedAt = Date.now();
        saveChats();
      }
      if (state.activeId === conv.id) refreshAll(true);
      else {
        refreshHistory();
        refreshComposer();
      }
    }, delay);
    state.pending = { convId: conv.id, rule, timer };
  }

  function createConversation(now) {
    const id = "chat-" + now.toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    const conv = { id, createdAt: now, updatedAt: now, pinned: false, messages: [] };
    state.chats.unshift(conv);
    state.activeId = conv.id;
    return conv;
  }

  function sendMessage(rawText) {
    const text = String(rawText == null ? "" : rawText).trim();
    if (!text || state.pending) return;
    const input = $("#ai-input");
    const now = Date.now();
    let conv = activeChat();
    if (!conv) conv = createConversation(now);
    const msg = { role: "user", text: text.slice(0, 1000), at: now };
    if (state.pendingFiles.length) {
      msg.files = state.pendingFiles.map((f) => ({ name: f.name, size: f.size, type: f.type }));
    }
    conv.messages.push(msg);
    conv.updatedAt = now;
    state.pendingFiles = [];
    state.editing = null;
    state.openMenuId = null;
    state.renameId = null;
    state.confirmId = null;
    saveChats();
    scheduleReply(conv, detectRule(text));
    if (input) input.value = "";
    refreshAll(true);
    if (input) input.focus({ preventScroll: true });
  }

  function openConversation(id) {
    if (!state.chats.some((c) => c.id === id)) return;
    if (state.pending && state.pending.convId !== id) finishPendingNow();
    state.activeId = id;
    state.editing = null;
    state.openMenuId = null;
    state.renameId = null;
    state.confirmId = null;
    state.pendingFiles = [];
    const input = $("#ai-input");
    if (input) input.value = "";
    closeMobileList();
    refreshAll(true);
    if (input) input.focus({ preventScroll: true });
  }

  function newConversation() {
    finishPendingNow();
    state.activeId = null;
    state.editing = null;
    state.openMenuId = null;
    state.renameId = null;
    state.confirmId = null;
    state.pendingFiles = [];
    const input = $("#ai-input");
    if (input) input.value = "";
    closeMobileList();
    refreshAll(false);
    if (input) input.focus({ preventScroll: true });
  }

  function deleteConversation(id) {
    const index = state.chats.findIndex((c) => c.id === id);
    if (index < 0) return;
    if (state.pending && state.pending.convId === id) cancelPending();
    state.chats.splice(index, 1);
    if (state.activeId === id) {
      const next = state.chats.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0];
      state.activeId = next ? next.id : null;
      state.editing = null;
    }
    if (state.renameId === id) state.renameId = null;
    if (state.confirmId === id) state.confirmId = null;
    if (state.openMenuId === id) state.openMenuId = null;
    saveChats();
    refreshAll(false);
    showToast(t("ai.deleted"));
  }

  function togglePin(id) {
    const conv = state.chats.find((c) => c.id === id);
    if (!conv) return;
    conv.pinned = !conv.pinned;
    state.openMenuId = null;
    state.renameId = null;
    saveChats();
    refreshHistory();
    showToast(t(conv.pinned ? "ai.pinned" : "ai.unpinned"));
  }

  function exportConversation(conv) {
    if (!conv || !conv.messages.length) {
      showToast(t("ai.exportEmpty"));
      return;
    }
    const lines = [`# ${chatTitle(conv)}`, ""];
    const locale = DN.i18n.getLang() === "vi" ? "vi-VN" : "en-US";
    lines.push(`_${brand.name} AI · ${new Date(conv.createdAt || Date.now()).toLocaleString(locale)}_`, "");
    for (const msg of conv.messages) {
      if (msg.role === "user") {
        lines.push(`## ${t("ai.you")}`, "", msg.text, "");
        if (msg.files && msg.files.length) {
          lines.push(...msg.files.map((f) => `- \`${f.name}\``), "");
        }
      } else {
        const rule = Object.prototype.hasOwnProperty.call(C.aiReplies, msg.rule) ? msg.rule : "fallback";
        lines.push(`## ${t("ai.bot")}`, "", loc(C.aiReplies[rule]), "");
      }
    }
    const content = lines.join("\n");
    try {
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const filename =
        normText(chatTitle(conv) || "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 40)
          .replace(/-+$/g, "") || "damnay-ai";
      const link = document.createElement("a");
      link.href = url;
      link.download = filename + ".md";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(t("ai.exported"));
    } catch (_) {
      showToast(t("ai.exportFail"));
    }
  }

  function regenerateLast() {
    const conv = activeChat();
    if (!conv || state.pending || !conv.messages.length) return;
    const last = conv.messages[conv.messages.length - 1];
    let lastUser = null;
    if (last.role === "assistant") {
      conv.messages.pop();
      for (let i = conv.messages.length - 1; i >= 0; i--) {
        if (conv.messages[i].role === "user") {
          lastUser = conv.messages[i];
          break;
        }
      }
    } else if (last.role === "user") {
      lastUser = last;
    }
    if (!lastUser) {
      refreshAll(false);
      return;
    }
    state.editing = null;
    conv.updatedAt = Date.now();
    saveChats();
    scheduleReply(conv, detectRule(lastUser.text));
    refreshAll(true);
  }

  function commitEdit(text) {
    const conv = activeChat();
    if (!conv || !state.editing || state.editing.convId !== conv.id) return;
    const index = state.editing.index;
    const msg = conv.messages[index];
    const value = String(text || "").trim();
    if (!msg || msg.role !== "user" || !value) return;
    cancelPending();
    msg.text = value.slice(0, 1000);
    msg.at = Date.now();
    conv.messages = conv.messages.slice(0, index + 1);
    conv.updatedAt = Date.now();
    state.editing = null;
    saveChats();
    scheduleReply(conv, detectRule(value));
    refreshAll(true);
  }

  /* ----- Mobile drawer & menus -------------------------------------------- */

  function closeMobileList() {
    const layout = $("#ai-layout");
    if (!layout) return;
    layout.classList.remove("is-list-open");
    const toggle = $(".ai-history-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function toggleMobileList() {
    const layout = $("#ai-layout");
    if (!layout) return;
    const open = !layout.classList.contains("is-list-open");
    layout.classList.toggle("is-list-open", open);
    const toggle = $(".ai-history-toggle");
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
    if (open) {
      closeToolsMenu();
      closeModelMenu();
      const search = $("#ai-history-search");
      if (search) search.focus({ preventScroll: true });
    }
  }

  function closeToolsMenu() {
    const menu = $("#ai-tools-menu");
    const btn = $('[data-ai="tools-toggle"]');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function closeModelMenu() {
    const menu = $("#ai-model-menu");
    const btn = $('[data-ai="model-toggle"]');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function toggleToolsMenu() {
    const menu = $("#ai-tools-menu");
    const btn = $('[data-ai="tools-toggle"]');
    if (!menu || !btn) return;
    closeModelMenu();
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }

  function toggleModelMenu() {
    const menu = $("#ai-model-menu");
    const btn = $('[data-ai="model-toggle"]');
    if (!menu || !btn) return;
    closeToolsMenu();
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }

  function setModel(id) {
    if (!MODELS.some((m) => m.id === id)) return;
    state.model = id;
    saveModel();
    closeModelMenu();
    refreshComposer();
    showToast(t("ai.model.switched", { name: currentModel().name }));
  }

  /* ----- Settings, theme & local account ---------------------------------- */

  function loadSettings() {
    const raw = readJSON(KEYS.settings);
    const out = Object.assign({}, DEFAULT_SETTINGS);
    if (raw && typeof raw === "object") {
      if (THEMES.includes(raw.theme)) out.theme = raw.theme;
      if (VOICES.includes(raw.voice)) out.voice = raw.voice;
      if (PROVIDERS.includes(raw.provider)) out.provider = raw.provider;
      if (typeof raw.baseUrl === "string") out.baseUrl = raw.baseUrl.slice(0, 240);
      if (typeof raw.apiKey === "string") out.apiKey = raw.apiKey.slice(0, 240);
      if (typeof raw.apiModel === "string") out.apiModel = raw.apiModel.slice(0, 80);
    }
    return out;
  }

  function saveSettings() {
    writeJSON(KEYS.settings, state.settings);
  }

  function applyTheme() {
    const theme = THEMES.includes(state.settings.theme) ? state.settings.theme : "dark";
    document.documentElement.setAttribute("data-ai-theme", theme);
  }

  function storageBytes() {
    let bytes = 0;
    try {
      [KEYS.ai, KEYS.settings].forEach((key) => {
        const raw = localStorage.getItem(key);
        if (raw) bytes += raw.length * 2;
      });
    } catch (_) {}
    return bytes;
  }

  function updateUsage() {
    let messages = 0;
    let files = 0;
    state.chats.forEach((conv) => {
      const list = conv.messages || [];
      messages += list.length;
      list.forEach((msg) => {
        if (msg.files && msg.files.length) files += msg.files.length;
      });
    });
    const locale = DN.i18n.getLang() === "vi" ? "vi-VN" : "en-US";
    const set = (id, value) => {
      const el = $("#" + id);
      if (el) el.textContent = value;
    };
    set("ai-usage-conversations", state.chats.length.toLocaleString(locale));
    set("ai-usage-messages", messages.toLocaleString(locale));
    set("ai-usage-files", files.toLocaleString(locale));
    set("ai-usage-storage", fmtBytes(storageBytes()));
  }

  function updateKeyToggle() {
    const input = $("#ai-set-api-key");
    const btn = $("#ai-set-key-toggle");
    if (input) input.type = state.settingsKeyVisible ? "text" : "password";
    if (btn) {
      btn.innerHTML = icon(state.settingsKeyVisible ? "eyeOff" : "eye");
      const label = t(state.settingsKeyVisible ? "ai.settings.hideKey" : "ai.settings.showKey");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function updateAuthPassToggle() {
    const input = $("#ai-auth-password");
    const btn = $("#ai-auth-pass-toggle");
    if (input) input.type = state.authPassVisible ? "text" : "password";
    if (btn) {
      btn.innerHTML = icon(state.authPassVisible ? "eyeOff" : "eye");
      const label = t(state.authPassVisible ? "auth.hidePassword" : "auth.showPassword");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }

  function refreshSettingsUi() {
    $$("[data-set-theme]").forEach((card) => {
      const active = card.dataset.setTheme === state.settings.theme;
      card.classList.toggle("is-active", active);
      card.setAttribute("aria-pressed", String(active));
    });
    const voice = $("#ai-set-voice");
    if (voice) voice.value = state.settings.voice;
    const provider = $("#ai-set-provider");
    if (provider) provider.value = state.settings.provider;
    const baseUrl = $("#ai-set-base-url");
    if (baseUrl) baseUrl.value = state.settings.baseUrl;
    const model = $("#ai-set-model");
    if (model) model.value = state.settings.apiModel;
    const apiKey = $("#ai-set-api-key");
    if (apiKey) apiKey.value = state.settings.apiKey;
    updateKeyToggle();
    updateAuthPassToggle();
    updateUsage();
  }

  function setSettingsTab(tab) {
    if (!SETTINGS_TABS.includes(tab)) tab = "general";
    state.settingsTab = tab;
    $$("[data-set-tab]").forEach((btn) => {
      const active = btn.dataset.setTab === tab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      btn.setAttribute("tabindex", active ? "0" : "-1");
    });
    $$("[data-set-pane]").forEach((pane) => {
      pane.hidden = pane.dataset.setPane !== tab;
    });
    if (tab === "api") updateUsage();
    if (tab === "profile") renderProfileSettings();
  }

  function openSettings(tab) {
    const modal = $("#ai-settings-modal");
    if (!modal) return;
    const opener = document.activeElement;
    settingsReturnFocus =
      opener && typeof opener.focus === "function" && opener.offsetParent !== null
        ? opener
        : $('[data-ai="open-settings"]');
    closeToolsMenu();
    closeModelMenu();
    state.settingsKeyVisible = false;
    const confirm = $("#ai-clear-confirm");
    if (confirm) confirm.hidden = true;
    refreshSettingsUi();
    applyTheme();
    setSettingsTab(SETTINGS_TABS.includes(tab) ? tab : (state.settingsTab || "general"));
    renderProfileSettings();
    modal.hidden = false;
    const activeTab = $(`[data-set-tab="${state.settingsTab}"]`);
    if (activeTab) activeTab.focus({ preventScroll: true });
  }

  function closeSettings(restoreFocus) {
    const modal = $("#ai-settings-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.settingsKeyVisible = false;
    const confirm = $("#ai-clear-confirm");
    if (confirm) confirm.hidden = true;
    if (restoreFocus !== false && settingsReturnFocus && typeof settingsReturnFocus.focus === "function") {
      settingsReturnFocus.focus({ preventScroll: true });
    }
    settingsReturnFocus = null;
  }

  function updateAccountUi() {
    const btn = $("#ai-account-btn");
    const account = DN.auth && DN.auth.getAccount ? DN.auth.getAccount() : null;
    if (btn) {
      btn.classList.toggle("is-signed-in", !!account);
      const avatar = $("#ai-account-avatar");
      if (avatar) avatar.innerHTML = account ? esc(account.initial) : icon("user", "icon icon--sm");
      const label = $("#ai-account-label");
      if (label) label.textContent = account ? account.name : t("ai.account.guestHint");
      const aria = account
        ? t("ai.account.signedInLabel", { name: account.name })
        : t("ai.account.loginLabel");
      btn.setAttribute("aria-label", aria);
      btn.setAttribute("title", aria);
    }
  }

  function renderProfileSettings() {
    const host = $("#ai-settings-profile");
    if (!host) return;
    const account = DN.auth && DN.auth.getAccount ? DN.auth.getAccount() : null;
    if (account) {
      host.innerHTML =
        '<div class="ai-account-card">' +
          `<span class="ai-avatar ai-avatar--lg" aria-hidden="true">${esc(account.initial)}</span>` +
          '<div class="ai-account-card__body">' +
            `<span class="ai-account-card__name">${esc(account.name)}</span>` +
            `<span class="ai-account-card__email">${esc(account.email)}</span>` +
            `<p class="ai-set-hint">${esc(t("ai.settings.profileSignedIn"))}</p>` +
          "</div>" +
        "</div>" +
        '<div class="ai-account-actions">' +
          `<button class="ai-btn ai-btn--danger-outline" type="button" data-ai="account-logout">${icon("logout", "icon icon--sm")}<span>${esc(t("ai.settings.logout"))}</span></button>` +
        "</div>";
    } else {
      host.innerHTML =
        '<div class="ai-account-card">' +
          `<span class="ai-avatar ai-avatar--lg" aria-hidden="true">${icon("user", "icon icon--sm")}</span>` +
          '<div class="ai-account-card__body">' +
            `<span class="ai-account-card__name">${esc(t("ai.account.guest"))}</span>` +
            `<span class="ai-account-card__email">${esc(t("ai.account.guestHint"))}</span>` +
            `<p class="ai-set-hint">${esc(t("ai.settings.profileSignedOut"))}</p>` +
          "</div>" +
        "</div>" +
        '<div class="ai-account-actions">' +
          `<button class="ai-btn ai-btn--primary" type="button" data-ai="open-auth">${esc(t("ai.settings.login"))}</button>` +
        "</div>";
    }
  }

  function setAuthError(key) {
    state.authError = key || "";
    const error = $("#ai-auth-error");
    if (error) {
      error.hidden = !key;
      error.textContent = key ? t(key) : "";
    }
  }

  function refreshAuthModal() {
    const modal = $("#ai-auth-modal");
    if (!modal) return;
    const account = DN.auth && DN.auth.getAccount ? DN.auth.getAccount() : null;
    const tabs = $(".ai-auth-tabs", modal);
    const sub = $("#ai-auth-sub", modal);
    const form = $("#ai-auth-form", modal);
    const signed = $("#ai-auth-signed", modal);
    const title = $("#ai-auth-title", modal);
    if (account) {
      if (tabs) tabs.hidden = true;
      if (sub) sub.hidden = true;
      if (form) form.hidden = true;
      if (signed) signed.hidden = false;
      if (title) title.textContent = t("ai.account.title");
      const avatar = $("#ai-auth-signed-avatar", modal);
      if (avatar) avatar.textContent = account.initial;
      const name = $("#ai-auth-signed-name", modal);
      if (name) name.textContent = account.name;
      const email = $("#ai-auth-signed-email", modal);
      if (email) email.textContent = account.email;
      return;
    }
    if (tabs) tabs.hidden = false;
    if (sub) sub.hidden = false;
    if (form) form.hidden = false;
    if (signed) signed.hidden = true;
    const register = state.authMode === "register";
    if (title) title.textContent = t(register ? "auth.registerTitle" : "auth.loginTitle");
    if (sub) sub.textContent = t(register ? "auth.registerSub" : "auth.loginSub");
    const nameField = $("#ai-auth-name-field", modal);
    if (nameField) nameField.hidden = !register;
    const submit = $("#ai-auth-submit", modal);
    if (submit) submit.textContent = t(register ? "auth.submitRegister" : "auth.submitLogin");
    const pass = $("#ai-auth-password", modal);
    if (pass) pass.setAttribute("autocomplete", register ? "new-password" : "current-password");
    $$(".ai-auth-tab", modal).forEach((tab) => {
      const active = tab.dataset.authMode === state.authMode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    setAuthError(state.authError);
    updateAuthPassToggle();
  }

  function setAuthMode(mode) {
    if (mode !== "login" && mode !== "register") return;
    state.authMode = mode;
    state.authError = "";
    ["#ai-auth-name", "#ai-auth-email", "#ai-auth-password"].forEach((sel) => {
      const el = $(sel);
      if (el) el.removeAttribute("aria-invalid");
    });
    refreshAuthModal();
    const next = $(mode === "register" ? "#ai-auth-name" : "#ai-auth-email");
    if (next) next.focus({ preventScroll: true });
  }

  function openAuth() {
    const modal = $("#ai-auth-modal");
    if (!modal) return;
    const current = document.activeElement;
    authReturnFocus =
      current && typeof current.focus === "function" && current.offsetParent !== null
        ? current
        : $("#ai-account-btn");
    closeToolsMenu();
    closeModelMenu();
    state.authError = "";
    state.authPassVisible = false;
    state.authMode = "login";
    ["#ai-auth-name", "#ai-auth-email", "#ai-auth-password"].forEach((sel) => {
      const el = $(sel);
      if (el) el.removeAttribute("aria-invalid");
    });
    refreshAuthModal();
    modal.hidden = false;
    const account = DN.auth && DN.auth.getAccount ? DN.auth.getAccount() : null;
    if (account) {
      const logout = $('[data-ai="account-logout"]', modal);
      if (logout) logout.focus({ preventScroll: true });
    } else {
      const email = $("#ai-auth-email", modal);
      if (email) {
        email.focus({ preventScroll: true });
        try {
          email.select();
        } catch (_) {}
      }
    }
  }

  function closeAuth(restoreFocus) {
    const modal = $("#ai-auth-modal");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.authError = "";
    state.authPassVisible = false;
    const error = $("#ai-auth-error", modal);
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    ["#ai-auth-name", "#ai-auth-email", "#ai-auth-password"].forEach((sel) => {
      const el = $(sel, modal);
      if (el) el.removeAttribute("aria-invalid");
    });
    const pass = $("#ai-auth-password", modal);
    if (pass) pass.type = "password";
    if (restoreFocus !== false && authReturnFocus && typeof authReturnFocus.focus === "function") {
      authReturnFocus.focus({ preventScroll: true });
    }
    authReturnFocus = null;
  }

  function submitAuthForm() {
    const auth = DN.auth;
    if (!auth) return;
    const nameEl = $("#ai-auth-name");
    const emailEl = $("#ai-auth-email");
    const passEl = $("#ai-auth-password");
    const name = nameEl ? nameEl.value : "";
    const email = emailEl ? emailEl.value : "";
    const password = passEl ? passEl.value : "";
    const mode = state.authMode === "register" ? "register" : "login";
    const result = mode === "register"
      ? auth.register(name, email, password)
      : auth.login(email, password);
    if (!result || !result.ok) {
      const code = result && result.error ? result.error : "email";
      const key = "auth.err" + code.charAt(0).toUpperCase() + code.slice(1);
      setAuthError(key);
      const targets = { name: nameEl, email: emailEl, password: passEl, exists: emailEl, missing: emailEl, wrong: passEl };
      const target = targets[code] || emailEl;
      [nameEl, emailEl, passEl].forEach((el) => {
        if (el) el.removeAttribute("aria-invalid");
      });
      if (target) {
        target.setAttribute("aria-invalid", "true");
        target.focus({ preventScroll: true });
      }
      return;
    }
    if (passEl) passEl.value = "";
    if (nameEl) nameEl.value = "";
    state.authError = "";
    closeAuth(true);
    updateAccountUi();
    renderProfileSettings();
    updateUsage();
    showToast(t(mode === "register" ? "auth.registerDone" : "auth.loginDone"));
  }

  function logoutAccount() {
    if (!(DN.auth && DN.auth.getAccount && DN.auth.getAccount())) return;
    state.authMode = "login";
    state.authError = "";
    state.authPassVisible = false;
    DN.auth.logout();
    updateAccountUi();
    renderProfileSettings();
    const modal = $("#ai-auth-modal");
    if (modal && !modal.hidden) {
      refreshAuthModal();
      const email = $("#ai-auth-email", modal);
      if (email) email.focus({ preventScroll: true });
    }
    showToast(t("auth.logoutDone"));
  }

  function trapTab(e, root) {
    const nodes = $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      root
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (!nodes.length) {
      e.preventDefault();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first || !root.contains(active)) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      }
    } else if (active === last || !root.contains(active)) {
      e.preventDefault();
      first.focus({ preventScroll: true });
    }
  }

  function exportAllData() {
    try {
      const payload = {
        app: "damnay-ai",
        version: 1,
        exportedAt: new Date().toISOString(),
        model: state.model,
        settings: Object.assign({}, state.settings, { apiKey: "" }),
        conversations: state.chats
      };
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "damnay-ai-data.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(t("ai.settings.exported"));
    } catch (_) {
      showToast(t("ai.settings.exportFail"));
    }
  }

  function clearAllHistory() {
    if (state.pending) cancelPending();
    state.chats = [];
    state.activeId = null;
    state.editing = null;
    state.openMenuId = null;
    state.renameId = null;
    state.confirmId = null;
    state.pendingFiles = [];
    writeJSON(KEYS.ai, { conversations: [] });
    const confirm = $("#ai-clear-confirm");
    if (confirm) confirm.hidden = true;
    refreshAll(true);
    updateUsage();
    showToast(t("ai.settings.cleared"));
    const ask = $('[data-ai="clear-ask"]');
    if (ask) ask.focus({ preventScroll: true });
  }

  function resetSettings() {
    state.settings = Object.assign({}, DEFAULT_SETTINGS);
    state.settingsKeyVisible = false;
    saveSettings();
    applyTheme();
    refreshSettingsUi();
    const confirm = $("#ai-clear-confirm");
    if (confirm) confirm.hidden = true;
    showToast(t("ai.settings.resetDone"));
  }

  /* ----- Topbar pill & sidebar collapse ----------------------------------- */

  function syncCollapseUi() {
    const layout = $("#ai-layout");
    const btn = $('[data-ai="collapse-list"]');
    if (!layout || !btn) return;
    const collapsed = layout.classList.contains("is-list-collapsed");
    const key = collapsed ? "ai.showHistory" : "ai.hideHistory";
    btn.setAttribute("aria-expanded", String(!collapsed));
    btn.setAttribute("aria-label", t(key));
    btn.setAttribute("title", t(key));
  }

  function toggleListCollapsed() {
    const layout = $("#ai-layout");
    if (!layout) return;
    layout.classList.toggle("is-list-collapsed");
    syncCollapseUi();
  }

  function focusHistorySearch() {
    const layout = $("#ai-layout");
    if (layout) {
      layout.classList.remove("is-list-collapsed");
      if (window.innerWidth <= 900) {
        layout.classList.add("is-list-open");
        const toggle = $(".ai-history-toggle");
        if (toggle) toggle.setAttribute("aria-expanded", "true");
      }
    }
    syncCollapseUi();
    closeToolsMenu();
    closeModelMenu();
    const search = $("#ai-history-search");
    if (search) {
      search.focus({ preventScroll: true });
      try {
        search.select();
      } catch (_) {}
    }
  }

  /* ----- Events ----------------------------------------------------------- */

  function onDocumentClick(e) {
    const target = e.target;

    const langBtn = target.closest(".lang-switch [data-lang]");
    if (langBtn) {
      switchLang(langBtn.dataset.lang);
      return;
    }

    const settingsTabBtn = target.closest("[data-set-tab]");
    if (settingsTabBtn) {
      setSettingsTab(settingsTabBtn.dataset.setTab);
      settingsTabBtn.focus({ preventScroll: true });
      return;
    }

    const themeCard = target.closest("[data-set-theme]");
    if (themeCard) {
      const theme = themeCard.dataset.setTheme;
      if (!THEMES.includes(theme)) return;
      state.settings.theme = theme;
      saveSettings();
      applyTheme();
      refreshSettingsUi();
      return;
    }

    const authTab = target.closest("[data-auth-mode]");
    if (authTab) {
      setAuthMode(authTab.dataset.authMode);
      return;
    }

    const removeFile = target.closest("[data-remove-file]");
    if (removeFile) {
      const idx = Number(removeFile.dataset.removeFile);
      if (Number.isInteger(idx) && idx >= 0 && idx < state.pendingFiles.length) {
        state.pendingFiles.splice(idx, 1);
        refreshComposer();
      }
      return;
    }

    const suggest = target.closest("[data-suggest]");
    if (suggest) {
      sendMessage(t("ai.suggestion" + suggest.dataset.suggest));
      return;
    }

    const copyRule = target.closest("[data-copy-rule]");
    if (copyRule) {
      const rule = copyRule.dataset.copyRule;
      copyText(ruleReply(rule)).then((ok) => showToast(t(ok ? "ai.copied" : "ai.copyFail")));
      return;
    }

    const copyCode = target.closest("[data-code-copy]");
    if (copyCode) {
      const block = copyCode.closest(".md-code");
      const code = block ? $("pre code", block) : null;
      const text = code ? code.textContent : "";
      copyText(text).then((ok) => showToast(t(ok ? "ai.copiedCode" : "ai.copyFail")));
      return;
    }

    const msgAct = target.closest("[data-msg-act]");
    if (msgAct) {
      const act = msgAct.dataset.msgAct;
      if (act === "regenerate") {
        regenerateLast();
        return;
      }
      if (act === "edit") {
        const conv = activeChat();
        const index = Number(msgAct.dataset.msgIndex);
        if (!conv || !Number.isInteger(index) || !conv.messages[index]) return;
        cancelPending();
        state.editing = { convId: conv.id, index };
        state.openMenuId = null;
        refreshAll(false);
        return;
      }
      if (act === "edit-cancel") {
        state.editing = null;
        refreshAll(false);
        return;
      }
    }

    const convMenuBtn = target.closest("[data-conv-menu]");
    if (convMenuBtn) {
      const id = convMenuBtn.dataset.convMenu;
      state.openMenuId = state.openMenuId === id ? null : id;
      state.renameId = null;
      state.confirmId = null;
      refreshHistory();
      return;
    }

    const convAct = target.closest("[data-conv-act]");
    if (convAct) {
      const item = convAct.closest("[data-conv-item]");
      const id = item ? item.dataset.convItem : null;
      if (!id) return;
      const act = convAct.dataset.convAct;
      if (act === "pin") return togglePin(id);
      if (act === "rename") {
        state.openMenuId = null;
        state.confirmId = null;
        state.renameId = id;
        refreshHistory();
        return;
      }
      if (act === "rename-cancel") {
        state.renameId = null;
        refreshHistory();
        return;
      }
      if (act === "export") {
        const conv = state.chats.find((c) => c.id === id);
        state.openMenuId = null;
        refreshHistory();
        exportConversation(conv);
        return;
      }
      if (act === "delete") {
        state.openMenuId = null;
        state.renameId = null;
        state.confirmId = id;
        refreshHistory();
        return;
      }
      if (act === "delete-no") {
        state.confirmId = null;
        refreshHistory();
        return;
      }
      if (act === "delete-yes") return deleteConversation(id);
      return;
    }

    const convBtn = target.closest("[data-chat-id]");
    if (convBtn) {
      openConversation(convBtn.dataset.chatId);
      return;
    }

    const modelOption = target.closest("[data-model-id]");
    if (modelOption) {
      setModel(modelOption.dataset.modelId);
      return;
    }

    const action = target.closest("[data-ai]");
    if (action) {
      const what = action.dataset.ai;
      if (what === "new") return newConversation();
      if (what === "new-top") return newConversation();
      if (what === "toggle-list") return toggleMobileList();
      if (what === "close-list") return closeMobileList();
      if (what === "collapse-list") return toggleListCollapsed();
      if (what === "focus-search") return focusHistorySearch();
      if (what === "open-settings") return openSettings();
      if (what === "close-settings") return closeSettings(true);
      if (what === "toggle-key") {
        state.settingsKeyVisible = !state.settingsKeyVisible;
        updateKeyToggle();
        return;
      }
      if (what === "export-all") return exportAllData();
      if (what === "clear-ask") {
        const box = $("#ai-clear-confirm");
        if (box) {
          box.hidden = false;
          const yes = $('[data-ai="clear-yes"]');
          if (yes) yes.focus({ preventScroll: true });
        }
        return;
      }
      if (what === "clear-no") {
        const box = $("#ai-clear-confirm");
        if (box) box.hidden = true;
        const ask = $('[data-ai="clear-ask"]');
        if (ask) ask.focus({ preventScroll: true });
        return;
      }
      if (what === "clear-yes") return clearAllHistory();
      if (what === "reset-settings") return resetSettings();
      if (what === "open-auth") {
        const settingsModal = $("#ai-settings-modal");
        if (settingsModal && !settingsModal.hidden) closeSettings(false);
        return openAuth();
      }
      if (what === "close-auth") return closeAuth(true);
      if (what === "toggle-auth-pass") {
        state.authPassVisible = !state.authPassVisible;
        updateAuthPassToggle();
        const pass = $("#ai-auth-password");
        if (pass) pass.focus({ preventScroll: true });
        return;
      }
      if (what === "account-logout") return logoutAccount();
      if (what === "stop") {
        if (!state.pending) return;
        cancelPending();
        showToast(t("ai.stopped"));
        refreshAll(false);
        const input = $("#ai-input");
        if (input) input.focus({ preventScroll: true });
        return;
      }
      if (what === "attach") {
        if (state.pending) return;
        const fileInput = $("#ai-file");
        if (fileInput) fileInput.click();
        return;
      }
      if (what === "tools-toggle") return toggleToolsMenu();
      if (what === "model-toggle") return toggleModelMenu();
      if (what === "ideas") {
        closeToolsMenu();
        const input = $("#ai-input");
        if (!input) return;
        const candidates = SUGGESTIONS.map((key) => t(key));
        const current = normText(input.value.trim());
        const pick = candidates.find((text) => normText(text) !== current) || candidates[0];
        input.value = pick;
        syncSendState();
        input.focus({ preventScroll: true });
        return;
      }
      if (what === "export") {
        closeToolsMenu();
        exportConversation(activeChat());
        return;
      }
    }

    // Close any open popovers / sidebar conversation menu when clicking outside.
    if (!target.closest(".ai-model")) closeModelMenu();
    if (!target.closest(".ai-tools-wrap")) closeToolsMenu();
    if (state.openMenuId) {
      const item = target.closest(".ai-conv-item");
      if (!item || item.dataset.convItem !== state.openMenuId) {
        state.openMenuId = null;
        refreshHistory();
      }
    }
  }

  function onDocumentSubmit(e) {
    const form = e.target;
    if (!form || !form.matches) return;
    if (form.id === "ai-form") {
      e.preventDefault();
      const input = $("#ai-input");
      if (input) sendMessage(input.value);
      return;
    }
    if (form.id === "ai-auth-form") {
      e.preventDefault();
      submitAuthForm();
      return;
    }
    if (form.matches("[data-rename-form]")) {
      e.preventDefault();
      const item = form.closest("[data-conv-item]");
      const id = item ? item.dataset.convItem : null;
      const input = $("input", form);
      const value = input ? input.value.trim() : "";
      state.renameId = null;
      const conv = state.chats.find((c) => c.id === id);
      if (conv && value) {
        conv.title = value.slice(0, 80);
        saveChats();
        refreshTitle();
        refreshMessages(false);
        showToast(t("ai.renamed"));
      }
      refreshHistory();
      return;
    }
    if (form.matches("[data-edit-form]")) {
      e.preventDefault();
      const area = $("textarea", form);
      commitEdit(area ? area.value : "");
    }
  }

  function bindSettingField(sel, field, eventName) {
    const el = $(sel);
    if (!el) return;
    el.addEventListener(eventName || "input", () => {
      state.settings[field] = el.value;
      saveSettings();
    });
  }

  function bindEvents() {
    document.addEventListener("click", onDocumentClick);
    document.addEventListener("submit", onDocumentSubmit);

    const input = $("#ai-input");
    if (input) {
      input.addEventListener("input", syncSendState);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
          e.preventDefault();
          if (!state.pending) sendMessage(input.value);
        }
      });
    }

    const search = $("#ai-history-search");
    if (search) {
      search.addEventListener("input", () => {
        state.search = search.value;
        state.openMenuId = null;
        refreshHistory();
      });
    }

    bindSettingField("#ai-set-voice", "voice", "change");
    bindSettingField("#ai-set-provider", "provider", "change");
    bindSettingField("#ai-set-base-url", "baseUrl", "input");
    bindSettingField("#ai-set-api-key", "apiKey", "input");
    bindSettingField("#ai-set-model", "apiModel", "input");

    if (DN.auth && typeof DN.auth.subscribe === "function") {
      DN.auth.subscribe(() => {
        updateAccountUi();
        renderProfileSettings();
        refreshAuthModal();
        updateUsage();
      });
    }

    const fileInput = $("#ai-file");
    if (fileInput) {
      fileInput.addEventListener("change", () => {
        const files = Array.from(fileInput.files || []);
        files.forEach((file) => addPendingFile(file));
        try {
          fileInput.value = "";
        } catch (_) {}
        refreshComposer();
      });
    }

    document.addEventListener("keydown", (e) => {
      const authModal = $("#ai-auth-modal");
      if (authModal && !authModal.hidden) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeAuth(true);
        } else if (e.key === "Tab") {
          trapTab(e, authModal);
        }
        return;
      }
      const settingsModal = $("#ai-settings-modal");
      if (settingsModal && !settingsModal.hidden) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeSettings(true);
        } else if (e.key === "Tab") {
          trapTab(e, settingsModal);
        }
        return;
      }
      if (e.key === "Escape") {
        const modelMenu = $("#ai-model-menu");
        const toolsMenu = $("#ai-tools-menu");
        if (modelMenu && !modelMenu.hidden) {
          closeModelMenu();
          const btn = $('[data-ai="model-toggle"]');
          if (btn) btn.focus({ preventScroll: true });
          return;
        }
        if (toolsMenu && !toolsMenu.hidden) {
          closeToolsMenu();
          const btn = $('[data-ai="tools-toggle"]');
          if (btn) btn.focus({ preventScroll: true });
          return;
        }
        if (state.openMenuId || state.renameId || state.confirmId) {
          state.openMenuId = null;
          state.renameId = null;
          state.confirmId = null;
          refreshHistory();
          return;
        }
        if (state.editing) {
          state.editing = null;
          refreshAll(false);
          return;
        }
        const layout = $("#ai-layout");
        if (layout && layout.classList.contains("is-list-open")) {
          closeMobileList();
          const toggle = $(".ai-history-toggle");
          if (toggle) toggle.focus({ preventScroll: true });
        }
      }
    });
  }

  function boot() {
    state.chats = loadChats();
    state.model = loadModel();
    state.settings = loadSettings();
    applyTheme();
    const latest = state.chats.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0];
    state.activeId = latest ? latest.id : null;
    applyStaticI18n();
    bindEvents();
    refreshAll(true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
