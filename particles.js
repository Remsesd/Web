/* Cursor trail particles drawn on a fixed background canvas.
   No dependencies, pointer-events none, respects reduced motion + coarse pointers. */
(function () {
  const DN = (window.DN = window.DN || {});
  const canvas = document.getElementById("bg-particles");
  if (!canvas || typeof canvas.getContext !== "function") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  const coarseQuery = window.matchMedia ? window.matchMedia("(hover: none), (pointer: coarse)") : null;
  const TAU = Math.PI * 2;
  const MAX_PARTICLES = 90;
  const COLORS = ["124, 196, 255", "77, 159, 255", "166, 220, 255", "86, 212, 221"];

  let width = 0;
  let height = 0;
  let dpr = 1;
  let particles = [];
  let raf = 0;
  let lastFrame = 0;
  let lastPoint = null;

  function motionAllowed() {
    if (reduceQuery && reduceQuery.matches) return false;
    if (coarseQuery && coarseQuery.matches) return false;
    return true;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearCanvas() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    particles = [];
    lastPoint = null;
    clearCanvas();
  }

  function spawn(x, y, dirX, dirY, speed) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    const spread = (Math.random() - 0.5) * 0.9;
    const cos = Math.cos(spread);
    const sin = Math.sin(spread);
    const vx = (dirX * cos - dirY * sin) * speed + (Math.random() - 0.5) * 14;
    const vy = (dirX * sin + dirY * cos) * speed + (Math.random() - 0.5) * 14;
    particles.push({
      x,
      y,
      vx,
      vy,
      size: 0.9 + Math.random() * 1.7,
      age: 0,
      life: 0.65 + Math.random() * 0.75,
      alpha: 0.55 + Math.random() * 0.4,
      color: COLORS[(Math.random() * COLORS.length) | 0],
    });
  }

  function spawnTrail(x, y, dx, dy) {
    const dist = Math.hypot(dx, dy);
    const len = dist || 1;
    const dirX = dx / len;
    const dirY = dy / len;
    const count = dist > 26 ? 4 : dist > 10 ? 3 : 2;
    const speed = Math.min(42, 12 + dist * 0.7);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 1 : i / (count - 1);
      const jitterX = (Math.random() - 0.5) * 3;
      const jitterY = (Math.random() - 0.5) * 3;
      spawn(x - dx * (1 - t) + jitterX, y - dy * (1 - t) + jitterY, dirX, dirY, speed * (0.7 + Math.random() * 0.6));
    }
  }

  function draw() {
    clearCanvas();
    ctx.globalCompositeOperation = "lighter";

    // Faint links between nearby particles make the trail read as a constellation.
    for (let i = 0; i < particles.length; i++) {
      const a = particles[i];
      const fadeA = Math.max(0, 1 - a.age / a.life);
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 6400) continue;
        const fadeB = Math.max(0, 1 - b.age / b.life);
        const alpha = (1 - Math.sqrt(d2) / 80) * 0.16 * fadeA * fadeB;
        if (alpha <= 0.004) continue;
        ctx.beginPath();
        ctx.strokeStyle = "rgba(124, 196, 255, " + alpha.toFixed(3) + ")";
        ctx.lineWidth = 0.7;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const lifeRatio = Math.max(0, 1 - p.age / p.life);
      const alpha = Math.min(1, p.alpha * lifeRatio);
      const radius = p.size * (0.65 + 0.35 * lifeRatio);
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + p.color + ", " + (alpha * 0.16).toFixed(3) + ")";
      ctx.arc(p.x, p.y, radius * 3.4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + p.color + ", " + alpha.toFixed(3) + ")";
      ctx.arc(p.x, p.y, radius, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(now) {
    raf = 0;
    if (!particles.length) {
      clearCanvas();
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.vx *= 1 - 0.9 * dt;
      p.vy *= 1 - 0.9 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    draw();
    if (particles.length) raf = requestAnimationFrame(frame);
    else clearCanvas();
  }

  function start() {
    if (raf || !particles.length) return;
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function handleMove(e) {
    if (!motionAllowed()) return;
    const x = e.clientX;
    const y = e.clientY;
    if (typeof x !== "number" || typeof y !== "number") return;
    if (x < 0 || y < 0 || x > width || y > height) return;
    if (lastPoint) {
      const dx = x - lastPoint.x;
      const dy = y - lastPoint.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1.5) {
        if (particles.length < MAX_PARTICLES) spawnTrail(x, y, dx, dy);
        lastPoint = { x, y };
      }
    } else {
      lastPoint = { x, y };
      spawn(x, y, 0, -1, 16);
    }
    start();
  }

  // Browsers emit pointermove then a compatibility mousemove for the same gesture.
  // Listen to both: pointer events for pen/mouse precision, mousemove as fallback
  // for engines that only synthesize mouse events (e.g. headless test browsers).
  let lastPointerAt = -Infinity;
  function onPointerMove(e) {
    lastPointerAt = performance.now();
    if (e.pointerType === "touch") return;
    handleMove(e);
  }
  function onMouseMove(e) {
    if (performance.now() - lastPointerAt < 80) return;
    handleMove(e);
  }

  function onPointerLeave() {
    lastPoint = null;
  }

  function onResize() {
    resize();
    if (particles.length) draw();
  }

  function onVisibility() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (particles.length && motionAllowed()) {
      start();
    }
  }

  function onMotionChange() {
    if (!motionAllowed()) stop();
    else {
      lastPoint = null;
      resize();
    }
  }

  resize();

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("mousemove", onMouseMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave, { passive: true });
  document.addEventListener("mouseleave", onPointerLeave, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("blur", onPointerLeave);
  document.addEventListener("visibilitychange", onVisibility);
  if (reduceQuery) {
    if (typeof reduceQuery.addEventListener === "function") reduceQuery.addEventListener("change", onMotionChange);
    else if (typeof reduceQuery.addListener === "function") reduceQuery.addListener(onMotionChange);
  }
  if (coarseQuery) {
    if (typeof coarseQuery.addEventListener === "function") coarseQuery.addEventListener("change", onMotionChange);
    else if (typeof coarseQuery.addListener === "function") coarseQuery.addListener(onMotionChange);
  }

  DN.particles = {
    count() {
      return particles.length;
    },
    enabled() {
      return motionAllowed();
    },
    clear: stop,
  };
})();
