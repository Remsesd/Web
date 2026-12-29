/* Signal Pairs — small local memory game used as the playable prototype. */
window.DN = window.DN || {};

(function () {
  const SYMBOLS = {
    orbit: '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-28 12 12)"/>',
    prism: '<path d="M12 4 21 19H3L12 4Z"/><path d="M12 10v9"/>',
    wave: '<path d="M3 15c3-8 6-8 9 0s6 8 9 0"/>',
    cross: '<path d="M12 4v16M4 12h16"/>',
    diamond: '<path d="M12 3l8 9-8 9-8-9 8-9Z"/><path d="M12 8v8"/>',
    arc: '<path d="M18.5 5.5A9 9 0 1 0 19 19a7 7 0 0 1-.5-13.5Z"/>',
    dots: '<circle cx="7" cy="7" r="2"/><circle cx="17" cy="7" r="2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6l1-7Z"/>'
  };
  const NAMES = Object.keys(SYMBOLS);

  function svg(name) {
    return (
      '<svg class="sp-symbol" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" ' +
      'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      SYMBOLS[name] +
      "</svg>"
    );
  }

  function previewTiles() {
    return (
      '<div class="game-preview" aria-hidden="true">' +
      NAMES.map((name) => `<span class="game-preview__tile" data-symbol="${name}">${svg(name)}</span>`).join("") +
      "</div>"
    );
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function fmtTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = String(Math.floor(total / 60)).padStart(2, "0");
    const s = String(total % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function celebrate() {
    if (typeof window.confetti !== "function") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      window.confetti({
        particleCount: 80,
        spread: 68,
        startVelocity: 38,
        ticks: 140,
        origin: { x: 0.5, y: 0.62 },
        colors: ["#4d9fff", "#62a4ff", "#44bddd", "#8cc6ff", "#d7ecff"],
        disableForReducedMotion: true
      });
    } catch (_) {}
  }

  function mount(container, opts = {}) {
    const t = DN.t;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flipDelay = reduced ? 350 : 750;
    const state = {
      deck: [],
      flipped: [],
      matched: new Set(),
      moves: 0,
      pairs: 0,
      startedAt: 0,
      elapsed: 0,
      timer: null,
      flipTimer: null,
      winTimer: null,
      locked: false,
      won: false,
      best: opts.best || null,
      newBest: false
    };

    const root = document.createElement("div");
    root.className = "sp";
    container.replaceChildren(root);

    function movesText(n) {
      return t("game.movesValue", { n });
    }

    function cardLabel(index, mode) {
      const n = index + 1;
      const name = t("game.symbol." + state.deck[index]);
      if (mode === "up") return t("game.cardUp", { n, name });
      if (mode === "matched") return t("game.cardMatched", { n, name });
      return t("game.card", { n });
    }

    function shell() {
      root.innerHTML =
        '<div class="sp__hud">' +
          '<dl class="sp__stats">' +
            `<div class="sp-stat"><dt>${t("game.moves")}</dt><dd data-sp="moves">0</dd></div>` +
            `<div class="sp-stat"><dt>${t("game.pairs")}</dt><dd data-sp="pairs">0/8</dd></div>` +
            `<div class="sp-stat"><dt>${t("game.time")}</dt><dd data-sp="time">00:00</dd></div>` +
            `<div class="sp-stat"><dt>${t("game.best")}</dt><dd data-sp="best">${state.best ? movesText(state.best.moves) : t("game.bestNone")}</dd></div>` +
          "</dl>" +
          `<button class="btn btn--sm btn--ghost" type="button" data-sp="restart">${t("game.restart")}</button>` +
        "</div>" +
        `<div class="sp__board" role="group" aria-label="${t("game.boardLabel")}"></div>` +
        '<div class="sp__win" hidden role="status"></div>';
      renderBoard();
      updateHud();
    }

    function renderBoard() {
      const board = root.querySelector(".sp__board");
      board.innerHTML = state.deck
        .map(
          (symbol, i) =>
            `<button class="sp-card" type="button" data-index="${i}" data-symbol="${symbol}" aria-label="${cardLabel(i)}">` +
              '<span class="sp-card__back" aria-hidden="true"><span class="sp-card__glyph">?</span></span>' +
              `<span class="sp-card__front" aria-hidden="true">${svg(symbol)}</span>` +
            "</button>"
        )
        .join("");
    }

    function updateHud() {
      const moves = root.querySelector('[data-sp="moves"]');
      const pairs = root.querySelector('[data-sp="pairs"]');
      const time = root.querySelector('[data-sp="time"]');
      const best = root.querySelector('[data-sp="best"]');
      if (moves) moves.textContent = String(state.moves);
      if (pairs) pairs.textContent = `${state.pairs}/8`;
      if (time) time.textContent = fmtTime(state.elapsed);
      if (best) best.textContent = state.best ? movesText(state.best.moves) : t("game.bestNone");
    }

    function stopTimer() {
      if (state.timer) {
        clearInterval(state.timer);
        state.timer = null;
      }
    }

    function startTimer() {
      if (state.timer || state.won) return;
      state.startedAt = Date.now();
      state.timer = setInterval(() => {
        state.elapsed = Date.now() - state.startedAt;
        const time = root.querySelector('[data-sp="time"]');
        if (time) time.textContent = fmtTime(state.elapsed);
      }, 250);
    }

    function setCard(index, mode) {
      const card = root.querySelector(`.sp-card[data-index="${index}"]`);
      if (!card) return;
      card.classList.toggle("is-up", mode === "up" || mode === "matched");
      card.classList.toggle("is-matched", mode === "matched");
      card.setAttribute("aria-label", cardLabel(index, mode));
      card.setAttribute("aria-pressed", String(mode !== "down"));
    }

    function finish() {
      state.won = true;
      stopTimer();
      state.elapsed = state.startedAt ? Date.now() - state.startedAt : 0;
      updateHud();
      if (!state.best || state.moves < state.best.moves) {
        state.best = { moves: state.moves, time: Math.floor(state.elapsed / 1000) };
        state.newBest = true;
        updateHud();
        if (typeof opts.onBest === "function") opts.onBest(state.best);
      }
      const win = root.querySelector(".sp__win");
      state.winTimer = setTimeout(() => {
        if (!root.isConnected) return;
        win.hidden = false;
        win.innerHTML =
          `<h3 class="sp__win-title">${t("game.winTitle")}</h3>` +
          `<p class="sp__win-body">${t("game.winBody", { moves: state.moves, time: fmtTime(state.elapsed) })}</p>` +
          (state.newBest ? `<p class="sp__win-best">${t("game.winNewBest")}</p>` : "") +
          `<button class="btn btn--primary btn--sm" type="button" data-sp="restart">${t("game.restart")}</button>`;
        celebrate();
      }, reduced ? 120 : 420);
    }

    function onFlip(index) {
      if (state.locked || state.won) return;
      if (state.matched.has(index) || state.flipped.includes(index)) return;
      if (!state.startedAt) startTimer();

      state.flipped.push(index);
      setCard(index, "up");

      if (state.flipped.length < 2) return;

      state.moves += 1;
      updateHud();
      const [a, b] = state.flipped;
      if (state.deck[a] === state.deck[b]) {
        state.matched.add(a);
        state.matched.add(b);
        state.pairs += 1;
        state.flipped = [];
        setCard(a, "matched");
        setCard(b, "matched");
        updateHud();
        if (state.pairs === 8) finish();
        return;
      }

      state.locked = true;
      state.flipTimer = setTimeout(() => {
        state.flipTimer = null;
        setCard(a, "down");
        setCard(b, "down");
        state.flipped = [];
        state.locked = false;
      }, flipDelay);
    }

    function restart() {
      stopTimer();
      clearTimeout(state.flipTimer);
      clearTimeout(state.winTimer);
      state.flipTimer = null;
      state.winTimer = null;
      state.deck = shuffle(NAMES.concat(NAMES));
      state.flipped = [];
      state.matched = new Set();
      state.moves = 0;
      state.pairs = 0;
      state.startedAt = 0;
      state.elapsed = 0;
      state.locked = false;
      state.won = false;
      state.newBest = false;
      shell();
    }

    function onClick(event) {
      const restartBtn = event.target.closest('[data-sp="restart"]');
      if (restartBtn) {
        restart();
        return;
      }
      const card = event.target.closest(".sp-card");
      if (card && root.contains(card)) onFlip(Number(card.dataset.index));
    }

    root.addEventListener("click", onClick);
    restart();

    return {
      destroy() {
        stopTimer();
        clearTimeout(state.flipTimer);
        clearTimeout(state.winTimer);
        root.removeEventListener("click", onClick);
        if (root.isConnected) root.remove();
      }
    };
  }

  DN.game = { mount, previewTiles, SYMBOLS, NAMES };
})();
