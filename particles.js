/* Interactive ambient particle-network background.
   Lightweight single-engine implementation (Canvas 2D):
   - adaptive node count + capped backing-store pixels (no 2x/3x Retina waste)
   - batched link strokes (6 opacity buckets -> one path each)
   - batched node circles grouped by colour + opacity bucket
   - ~24-30 fps cap, pauses while the tab is hidden
   - prefers-reduced-motion and coarse pointers get one static frame
   - cursor hub with grab links + soft repulsion
   The pinned tsParticles CDN script remains in the page for the stack
   contract, but runtime uses this much lighter engine (no second canvas in a
   shadow root, no duplicate animation loop, no per-frame style churn).
   CSP-safe: no inline styles, pointer-events none.
   Test/debug API: DN.particles.count() / .links() / .enabled() / .clear(). */
(function () {
  var DN = (window.DN = window.DN || {});
  var canvas = document.getElementById("bg-particles");
  if (!canvas || typeof canvas.getContext !== "function") return;

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var coarseQuery = window.matchMedia ? window.matchMedia("(hover: none), (pointer: coarse)") : null;
  var lowPower = Boolean(DN.lowPower);

  function motionAllowed() {
    if (reduceQuery && reduceQuery.matches) return false;
    if (coarseQuery && coarseQuery.matches) return false;
    return true;
  }

  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var TAU = Math.PI * 2;
  var LINK_DIST = 110;
  var LINK_D2 = LINK_DIST * LINK_DIST;
  var MOUSE_R = 180;
  var MOUSE_R2 = MOUSE_R * MOUSE_R;
  var PUSH_MAX = 34;
  var MAX_PULSES = 4;
  var MAX_NODES = lowPower ? 64 : 80;
  var MIN_NODES = 38;
  var MAX_LINKS = 512;
  var LINK_BUCKETS = 6;
  var NODE_BUCKETS = 4;
  var CORE_STOPS = [0.3, 0.5, 0.7, 0.9];

  var RGB = ["98,164,255", "52,142,255", "68,189,221", "140,198,255"];
  var COLOR_COUNT = RGB.length;
  var GROUP_COUNT = COLOR_COUNT * NODE_BUCKETS;

  var linkStyles = [];
  var coreStyles = [];
  var glowStyles = [];
  var linkBuf = [];
  var linkCount = new Uint16Array(LINK_BUCKETS);
  var coreBuf = [];
  var glowBuf = [];
  var coreBufN = new Uint16Array(GROUP_COUNT);
  var glowBufN = new Uint16Array(GROUP_COUNT);

  var ci;
  var bi;
  var gi;
  for (bi = 0; bi < LINK_BUCKETS; bi++) {
    linkStyles.push("rgba(124,196,255," + ((bi + 0.5) * 0.015).toFixed(4) + ")");
    linkBuf.push(new Float32Array(MAX_LINKS * 4));
  }
  for (ci = 0; ci < COLOR_COUNT; ci++) {
    coreStyles.push([]);
    glowStyles.push([]);
    for (bi = 0; bi < NODE_BUCKETS; bi++) {
      coreStyles[ci].push("rgba(" + RGB[ci] + "," + CORE_STOPS[bi].toFixed(3) + ")");
      glowStyles[ci].push("rgba(" + RGB[ci] + "," + (CORE_STOPS[bi] * 0.13).toFixed(4) + ")");
    }
  }
  for (gi = 0; gi < GROUP_COUNT; gi++) {
    coreBuf.push(new Float32Array(MAX_NODES * 3));
    glowBuf.push(new Float32Array(MAX_NODES * 3));
  }

  var width = 0;
  var height = 0;
  var dpr = 1;
  var nodes = [];
  var pulses = [];
  var nextPulseAt = 0;
  var hasDrawn = false;
  var raf = 0;
  var resizeRaf = 0;
  var last = 0;
  var lastDrawAt = 0;
  var lastLinks = 0;
  var destroyed = false;
  var frameInterval = lowPower ? 42 : 32;

  var mouse = { x: -1e4, y: -1e4, active: false, fade: 0, vx: 0, vy: 0 };
  var prevX = 0;
  var prevY = 0;
  var prevAt = 0;
  var hasPrev = false;
  var lastPointerAt = -1e9;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function targetCount() {
    var divisor = lowPower ? 19000 : 15000;
    return Math.max(MIN_NODES, Math.min(MAX_NODES, Math.round((width * height) / divisor)));
  }

  function makeNode() {
    var far = Math.random() < 0.58;
    var speed = far ? 4 + Math.random() * 5 : 8 + Math.random() * 8;
    var ang = Math.random() * TAU;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      bx: Math.cos(ang) * speed,
      by: Math.sin(ang) * speed,
      ex: 0,
      ey: 0,
      rx: 0,
      ry: 0,
      f: 0,
      size: far ? 0.8 + Math.random() * 0.9 : 1.25 + Math.random() * 1.05,
      far: far,
      ci: (Math.random() * COLOR_COUNT) | 0,
      phase: Math.random() * TAU,
      tws: 0.4 + Math.random() * 0.9
    };
  }

  function syncCount() {
    var want = targetCount();
    while (nodes.length < want) nodes.push(makeNode());
    if (nodes.length > want) nodes.length = want;
  }

  function clearCanvas() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resize() {
    if (destroyed) return;
    width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    var rawDpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.25);
    var maxPixels = lowPower ? 900000 : 1400000;
    var fitDpr = Math.sqrt(maxPixels / Math.max(1, width * height));
    dpr = Math.max(0.35, Math.min(rawDpr, fitDpr));
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 1;
    syncCount();
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.x > width + 40) n.x = Math.random() * width;
      if (n.y > height + 40) n.y = Math.random() * height;
    }
  }

  function spawnPulse() {
    if (pulses.length >= MAX_PULSES || nodes.length < 2) return;
    var a = nodes[(Math.random() * nodes.length) | 0];
    for (var tries = 0; tries < 6; tries++) {
      var b = nodes[(Math.random() * nodes.length) | 0];
      if (b === a) continue;
      var dx = a.rx - b.rx;
      var dy = a.ry - b.ry;
      if (dx * dx + dy * dy < LINK_D2 * 0.9) {
        pulses.push({ ax: a.rx, ay: a.ry, bx: b.rx, by: b.ry, t: 0, dur: 0.5 + Math.random() * 0.5, ci: a.ci });
        return;
      }
    }
  }

  function step(dt, now) {
    var damp = 1 - Math.min(1, dt * 1.9);
    var i;
    for (i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      n.x += (n.bx + n.ex) * dt;
      n.y += (n.by + n.ey) * dt;
      n.ex *= damp;
      n.ey *= damp;
      if (n.ex > -0.05 && n.ex < 0.05) n.ex = 0;
      if (n.ey > -0.05 && n.ey < 0.05) n.ey = 0;
      if (n.x < -30) n.x = width + 29;
      else if (n.x > width + 30) n.x = -29;
      if (n.y < -30) n.y = height + 29;
      else if (n.y > height + 30) n.y = -29;
    }
    var targetFade = mouse.active ? 1 : 0;
    mouse.fade += (targetFade - mouse.fade) * Math.min(1, dt * 7);
    if (mouse.fade < 0.01) mouse.fade = 0;
    for (i = pulses.length - 1; i >= 0; i--) {
      pulses[i].t += dt / pulses[i].dur;
      if (pulses[i].t >= 1) pulses.splice(i, 1);
    }
    if (hasDrawn && now >= nextPulseAt) {
      spawnPulse();
      nextPulseAt = now + 1500 + Math.random() * 2400;
    }
  }

  function draw(now) {
    clearCanvas();
    lastLinks = 0;
    var mf = mouse.fade;
    var i;
    var j;
    var n;
    var m;

    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      n.f = 0;
      var dx = n.x - mouse.x;
      var dy = n.y - mouse.y;
      var d2 = dx * dx + dy * dy;
      if (mf > 0 && d2 < MOUSE_R2 && d2 > 0.01) {
        var d = Math.sqrt(d2);
        var f = 1 - d / MOUSE_R;
        n.f = f;
        var push = f * f * PUSH_MAX;
        n.rx = n.x + (dx / d) * push;
        n.ry = n.y + (dy / d) * push;
      } else {
        n.rx = n.x;
        n.ry = n.y;
      }
    }

    for (i = 0; i < LINK_BUCKETS; i++) linkCount[i] = 0;
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      for (j = i + 1; j < nodes.length; j++) {
        m = nodes[j];
        var ldx = n.rx - m.rx;
        var ldy = n.ry - m.ry;
        var ld2 = ldx * ldx + ldy * ldy;
        if (ld2 >= LINK_D2) continue;
        lastLinks++;
        var strength = 1 - Math.sqrt(ld2) / LINK_DIST;
        var alpha = strength * (n.far && m.far ? 0.06 : 0.09);
        var bucket = (alpha / 0.015) | 0;
        if (bucket >= LINK_BUCKETS) bucket = LINK_BUCKETS - 1;
        var count = linkCount[bucket];
        if (count < MAX_LINKS) {
          var off = count * 4;
          var buf = linkBuf[bucket];
          buf[off] = n.rx;
          buf[off + 1] = n.ry;
          buf[off + 2] = m.rx;
          buf[off + 3] = m.ry;
          linkCount[bucket] = count + 1;
        }
      }
    }

    ctx.lineWidth = 1;
    for (i = 0; i < LINK_BUCKETS; i++) {
      var lc = linkCount[i];
      if (!lc) continue;
      ctx.strokeStyle = linkStyles[i];
      var lbuf = linkBuf[i];
      ctx.beginPath();
      for (j = 0; j < lc; j++) {
        var lo = j * 4;
        ctx.moveTo(lbuf[lo], lbuf[lo + 1]);
        ctx.lineTo(lbuf[lo + 2], lbuf[lo + 3]);
      }
      ctx.stroke();
    }

    if (mf > 0.02) {
      ctx.strokeStyle = "rgba(158,216,255," + (0.32 * mf).toFixed(3) + ")";
      ctx.beginPath();
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        if (n.f <= 0) continue;
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(n.rx, n.ry);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(158,216,255," + (0.5 * mf).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 2.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(158,216,255," + (0.3 * mf).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 6 + 10 * (1 - mf), 0, TAU);
      ctx.stroke();
    }

    for (i = 0; i < pulses.length; i++) {
      var p = pulses[i];
      var e = p.t * p.t * (3 - 2 * p.t);
      var px = p.ax + (p.bx - p.ax) * e;
      var py = p.ay + (p.by - p.ay) * e;
      var pa = Math.sin(Math.PI * p.t);
      var rgb = RGB[p.ci];
      ctx.fillStyle = "rgba(" + rgb + "," + (pa * 0.22).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(" + rgb + "," + (pa * 0.9).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(px, py, 1.6, 0, TAU);
      ctx.fill();
    }

    for (i = 0; i < GROUP_COUNT; i++) {
      coreBufN[i] = 0;
      glowBufN[i] = 0;
    }
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      var tw = 0.7 + 0.3 * Math.sin(now * 0.0011 * n.tws + n.phase);
      var a = (n.far ? 0.6 : 0.85) * tw;
      if (n.f) a = Math.min(1, a + n.f * 0.5 * mf);
      var r = n.size + n.f * 1.2 * mf;
      var nb = a < 0.4 ? 0 : a < 0.6 ? 1 : a < 0.8 ? 2 : 3;
      gi = n.ci * NODE_BUCKETS + nb;
      var gcn = glowBufN[gi];
      if (gcn < MAX_NODES) {
        var go = gcn * 3;
        var gb = glowBuf[gi];
        gb[go] = n.rx;
        gb[go + 1] = n.ry;
        gb[go + 2] = r * 3.1;
        glowBufN[gi] = gcn + 1;
      }
      var ccn = coreBufN[gi];
      if (ccn < MAX_NODES) {
        var co = ccn * 3;
        var cb = coreBuf[gi];
        cb[co] = n.rx;
        cb[co + 1] = n.ry;
        cb[co + 2] = r;
        coreBufN[gi] = ccn + 1;
      }
    }
    for (ci = 0; ci < COLOR_COUNT; ci++) {
      for (bi = 0; bi < NODE_BUCKETS; bi++) {
        gi = ci * NODE_BUCKETS + bi;
        var gn = glowBufN[gi];
        if (gn) {
          ctx.fillStyle = glowStyles[ci][bi];
          var gbuf = glowBuf[gi];
          ctx.beginPath();
          for (j = 0; j < gn; j++) {
            var g3 = j * 3;
            var gx = gbuf[g3];
            var gy = gbuf[g3 + 1];
            var gr = gbuf[g3 + 2];
            ctx.moveTo(gx + gr, gy);
            ctx.arc(gx, gy, gr, 0, TAU);
          }
          ctx.fill();
        }
        var cn = coreBufN[gi];
        if (cn) {
          ctx.fillStyle = coreStyles[ci][bi];
          var cbuf = coreBuf[gi];
          ctx.beginPath();
          for (j = 0; j < cn; j++) {
            var c3 = j * 3;
            var cx = cbuf[c3];
            var cy = cbuf[c3 + 1];
            var cr = cbuf[c3 + 2];
            ctx.moveTo(cx + cr, cy);
            ctx.arc(cx, cy, cr, 0, TAU);
          }
          ctx.fill();
        }
      }
    }
    hasDrawn = true;
  }

  function frame(now) {
    raf = 0;
    if (destroyed) return;
    if (!last) last = now;
    if (now - lastDrawAt < frameInterval) {
      if (motionAllowed() && !document.hidden) raf = requestAnimationFrame(frame);
      return;
    }
    var dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    lastDrawAt = now;
    step(dt, now);
    draw(now);
    if (motionAllowed() && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (destroyed || raf || !motionAllowed() || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  function renderStatic() {
    stop();
    mouse.active = false;
    mouse.fade = 0;
    pulses.length = 0;
    last = performance.now();
    lastDrawAt = last;
    draw(last);
  }

  function handleMove(e) {
    if (destroyed || !motionAllowed()) return;
    var x = e.clientX;
    var y = e.clientY;
    if (typeof x !== "number" || typeof y !== "number") return;
    if (x < 0 || y < 0 || x > width || y > height) return;
    var now = performance.now();
    if (hasPrev) {
      var dtm = Math.max(0.008, (now - prevAt) / 1000);
      var mvx = (x - prevX) / dtm;
      var mvy = (y - prevY) / dtm;
      mouse.vx = mouse.vx * 0.55 + mvx * 0.45;
      mouse.vy = mouse.vy * 0.55 + mvy * 0.45;
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var dx = n.x - prevX;
        var dy = n.y - prevY;
        var d2 = dx * dx + dy * dy;
        if (d2 >= MOUSE_R2) continue;
        var f = 1 - Math.sqrt(d2) / MOUSE_R;
        n.ex = clamp(n.ex + mouse.vx * f * 0.14, -64, 64);
        n.ey = clamp(n.ey + mouse.vy * f * 0.14, -64, 64);
      }
    }
    prevX = x;
    prevY = y;
    prevAt = now;
    hasPrev = true;
    mouse.x = x;
    mouse.y = y;
    mouse.active = true;
    start();
  }

  function onPointerMove(e) {
    lastPointerAt = performance.now();
    if (e.pointerType === "touch") return;
    handleMove(e);
  }

  function onMouseMove(e) {
    if (performance.now() - lastPointerAt < 80) return;
    handleMove(e);
  }

  function onLeave() {
    mouse.active = false;
    hasPrev = false;
  }

  function onResize() {
    if (destroyed || resizeRaf) return;
    resizeRaf = requestAnimationFrame(function () {
      resizeRaf = 0;
      if (destroyed) return;
      resize();
      if (motionAllowed()) start();
      else renderStatic();
    });
  }

  function onMotionChange() {
    if (motionAllowed()) start();
    else renderStatic();
  }

  function onVisibility() {
    if (document.hidden) stop();
    else if (motionAllowed()) start();
  }

  function detach() {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("mouseleave", onLeave);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("blur", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    if (reduceQuery) {
      if (typeof reduceQuery.removeEventListener === "function") reduceQuery.removeEventListener("change", onMotionChange);
      else if (typeof reduceQuery.removeListener === "function") reduceQuery.removeListener(onMotionChange);
    }
    if (coarseQuery) {
      if (typeof coarseQuery.removeEventListener === "function") coarseQuery.removeEventListener("change", onMotionChange);
      else if (typeof coarseQuery.removeListener === "function") coarseQuery.removeListener(onMotionChange);
    }
  }

  resize();
  renderStatic();
  if (motionAllowed()) start();

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("mousemove", onMouseMove, { passive: true });
  document.addEventListener("pointerleave", onLeave, { passive: true });
  document.addEventListener("mouseleave", onLeave, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("blur", onLeave);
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
    count: function () {
      return nodes.length;
    },
    links: function () {
      return lastLinks;
    },
    enabled: motionAllowed,
    clear: function () {
      destroyed = true;
      stop();
      if (resizeRaf) {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = 0;
      }
      detach();
      pulses.length = 0;
      clearCanvas();
    }
  };
})();
