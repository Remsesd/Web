/* Interactive particle-network background.
   Engine: tsParticles 3.9.1 (CDN, pinned) with ocean-blue nodes, links and a
   cursor hub (grab + repulse). Because the CDN bundle is async, a tiny built-in
   Canvas 2D renderer paints the first frame immediately and acts as a fallback
   if the CDN is unavailable; once tsParticles has its first frame ready it
   replaces the fallback canvas in one swap.

   tsParticles is loaded on a staging canvas inside a shadow root, so its
   inline width/height/pointer-events styles never touch the light DOM while
   loading — the page itself stays free of inline style attributes.

   Plain Canvas 2D fallback: no dependencies, CSP-safe, pointer-events none.
   prefers-reduced-motion and coarse pointers get a single static frame.
   Test/debug API: DN.particles.count() / .links() / .enabled() / .clear(). */
(function () {
  var DN = (window.DN = window.DN || {});
  var canvas = document.getElementById("bg-particles");
  if (!canvas || typeof canvas.getContext !== "function") return;

  var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var coarseQuery = window.matchMedia ? window.matchMedia("(hover: none), (pointer: coarse)") : null;

  function motionAllowed() {
    if (reduceQuery && reduceQuery.matches) return false;
    if (coarseQuery && coarseQuery.matches) return false;
    return true;
  }

  /* ----- Built-in fallback / instant first-paint engine ------------------- */

  function createLegacy(target) {
    var ctx = target.getContext("2d");
    if (!ctx) return null;

    var TAU = Math.PI * 2;
    var LINK_DIST = 110;
    var LINK_D2 = LINK_DIST * LINK_DIST;
    var MOUSE_R = 180;
    var MOUSE_R2 = MOUSE_R * MOUSE_R;
    var PUSH_MAX = 34;
    var MAX_PULSES = 4;
    var RGB = ["98,164,255", "52,142,255", "68,189,221", "140,198,255"];
    var NEIGHBORS = [
      [0, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1]
    ];

    var width = 0;
    var height = 0;
    var dpr = 1;
    var nodes = [];
    var pulses = [];
    var nextPulseAt = 0;
    var hasDrawn = false;
    var raf = 0;
    var last = 0;
    var lastLinks = 0;
    var mouse = { x: -1e4, y: -1e4, active: false, fade: 0, vx: 0, vy: 0 };
    var prevPoint = null;
    var prevPointAt = -1e9;
    var lastPointerAt = -1e9;

    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }

    function targetCount() {
      return Math.max(34, Math.min(150, Math.round((width * height) / 9000)));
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
        rgb: RGB[(Math.random() * RGB.length) | 0],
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
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
      height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
      target.width = Math.round(width * dpr);
      target.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
          pulses.push({ ax: a.rx, ay: a.ry, bx: b.rx, by: b.ry, t: 0, dur: 0.5 + Math.random() * 0.5, rgb: a.rgb });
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

      var grid = {};
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var key = Math.floor(n.rx / LINK_DIST) + ":" + Math.floor(n.ry / LINK_DIST);
        (grid[key] || (grid[key] = [])).push(i);
      }
      ctx.lineWidth = 1;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var ngx = Math.floor(n.rx / LINK_DIST);
        var ngy = Math.floor(n.ry / LINK_DIST);
        for (var k = 0; k < NEIGHBORS.length; k++) {
          var bucket = grid[ngx + NEIGHBORS[k][0] + ":" + (ngy + NEIGHBORS[k][1])];
          if (!bucket) continue;
          for (var b = 0; b < bucket.length; b++) {
            j = bucket[b];
            if (k === 0 && j <= i) continue;
            m = nodes[j];
            var ldx = n.rx - m.rx;
            var ldy = n.ry - m.ry;
            var ld2 = ldx * ldx + ldy * ldy;
            if (ld2 >= LINK_D2) continue;
            var a = (1 - Math.sqrt(ld2) / LINK_DIST) * (n.far && m.far ? 0.06 : 0.09);
            ctx.strokeStyle = "rgba(124,196,255," + a.toFixed(3) + ")";
            ctx.beginPath();
            ctx.moveTo(n.rx, n.ry);
            ctx.lineTo(m.rx, m.ry);
            ctx.stroke();
            lastLinks++;
          }
        }
      }

      if (mf > 0.02) {
        for (i = 0; i < nodes.length; i++) {
          n = nodes[i];
          if (n.f <= 0) continue;
          ctx.strokeStyle = "rgba(158,216,255," + (n.f * n.f * 0.38 * mf).toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(n.rx, n.ry);
          ctx.stroke();
        }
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
        ctx.fillStyle = "rgba(" + p.rgb + "," + (pa * 0.22).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(" + p.rgb + "," + (pa * 0.9).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, TAU);
        ctx.fill();
      }

      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        var tw = 0.7 + 0.3 * Math.sin(now * 0.0011 * n.tws + n.phase);
        var alpha = (n.far ? 0.6 : 0.85) * tw;
        if (n.f) alpha = Math.min(1, alpha + n.f * 0.5 * mf);
        var r = n.size + n.f * 1.2 * mf;
        ctx.fillStyle = "rgba(" + n.rgb + "," + (alpha * 0.13).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(n.rx, n.ry, r * 3.1, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(" + n.rgb + "," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(n.rx, n.ry, r, 0, TAU);
        ctx.fill();
      }
      hasDrawn = true;
    }

    function frame(now) {
      raf = 0;
      var dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      step(dt, now);
      draw(now);
      if (motionAllowed() && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function start() {
      if (raf || !motionAllowed() || document.hidden) return;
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
      draw(performance.now());
    }

    function handleMove(e) {
      if (!motionAllowed()) return;
      var x = e.clientX;
      var y = e.clientY;
      if (typeof x !== "number" || typeof y !== "number") return;
      if (x < 0 || y < 0 || x > width || y > height) return;
      var now = performance.now();
      if (prevPoint) {
        var dtm = Math.max(0.008, (now - prevPointAt) / 1000);
        var mvx = (x - prevPoint.x) / dtm;
        var mvy = (y - prevPoint.y) / dtm;
        mouse.vx = mouse.vx * 0.55 + mvx * 0.45;
        mouse.vy = mouse.vy * 0.55 + mvy * 0.45;
        for (var i = 0; i < nodes.length; i++) {
          var n = nodes[i];
          var dx = n.x - prevPoint.x;
          var dy = n.y - prevPoint.y;
          var d2 = dx * dx + dy * dy;
          if (d2 >= MOUSE_R2) continue;
          var f = 1 - Math.sqrt(d2) / MOUSE_R;
          n.ex = clamp(n.ex + mouse.vx * f * 0.14, -64, 64);
          n.ey = clamp(n.ey + mouse.vy * f * 0.14, -64, 64);
        }
      }
      prevPoint = { x: x, y: y };
      prevPointAt = now;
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
      prevPoint = null;
    }

    function onResize() {
      resize();
      if (motionAllowed()) start();
      else renderStatic();
    }

    function onMotionChange() {
      if (motionAllowed()) start();
      else renderStatic();
    }

    function onVisibility() {
      if (document.hidden) stop();
      else if (motionAllowed()) start();
    }

    resize();
    if (motionAllowed()) start();
    else renderStatic();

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

    function destroy() {
      stop();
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

    return {
      count: function () {
        return nodes.length;
      },
      links: function () {
        return lastLinks;
      },
      enabled: motionAllowed,
      clear: function () {
        destroy();
        pulses.length = 0;
        clearCanvas();
      },
      destroy: destroy
    };
  }

  /* ----- tsParticles upgrade --------------------------------------------- */

  function countTsLinks(container) {
    try {
      var arr = container.particles._array;
      var directed = 0;
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].links) directed += arr[i].links.length;
      }
      return Math.floor(directed / 2);
    } catch (_) {
      return 0;
    }
  }

  function createTsApi(container, stage) {
    function strip() {
      if (stage.hasAttribute("style")) stage.removeAttribute("style");
      if (stage.hasAttribute("pointer-events")) stage.removeAttribute("pointer-events");
    }
    return {
      count: function () {
        try {
          return container.particles._array.length;
        } catch (_) {
          return 0;
        }
      },
      links: function () {
        return countTsLinks(container);
      },
      enabled: motionAllowed,
      clear: function () {
        try {
          container.stop();
        } catch (_) {}
        try {
          var c = stage.getContext("2d");
          if (c) c.clearRect(0, 0, stage.width, stage.height);
        } catch (_) {}
        strip();
      },
      strip: strip
    };
  }

  var legacy = createLegacy(canvas);
  var active = legacy;
  var cleared = false;
  var styleObserver = null;

  function getTsOptions() {
    return {
      fullScreen: { enable: false },
      fpsLimit: 60,
      detectRetina: true,
      particles: {
        number: { value: 110, density: { enable: true, width: 1280, height: 800 } },
        color: { value: ["#62a4ff", "#348eff", "#44bddd", "#8cc6ff"] },
        links: { enable: true, distance: 110, color: "#7cc4ff", opacity: 0.25, width: 1 },
        move: { enable: true, speed: 0.6 },
        opacity: { value: { min: 0.4, max: 0.9 } },
        size: { value: { min: 0.8, max: 2.2 } }
      },
      interactivity: {
        detectsOn: "window",
        events: { onHover: { enable: true, mode: ["grab", "repulse"] } },
        modes: {
          grab: { distance: 180, links: { opacity: 0.4 } },
          repulse: { distance: 90 }
        }
      }
    };
  }

  function upgradeToTsParticles() {
    var ts = window.tsParticles;
    if (!ts || typeof ts.load !== "function" || typeof window.loadFull !== "function") return;
    if (!document.createElement("div").attachShadow) return;

    var host = document.createElement("div");
    host.className = "bg-particles-host";
    host.setAttribute("aria-hidden", "true");
    document.body.appendChild(host);
    var shadow;
    try {
      shadow = host.attachShadow({ mode: "open" });
    } catch (_) {
      host.remove();
      return;
    }
    var stage = document.createElement("canvas");
    stage.className = "bg-particles";
    stage.setAttribute("aria-hidden", "true");
    stage.style.width = "100%";
    stage.style.height = "100%";
    stage.style.display = "block";
    shadow.appendChild(stage);

    function abort() {
      if (host.parentNode) host.remove();
    }

    Promise.resolve()
      .then(function () {
        return window.loadFull(ts);
      })
      .then(function () {
        if (cleared) return null;
        return ts.load({ id: "bg-particles-ts", element: stage, options: getTsOptions() });
      })
      .then(function (container) {
        if (!container) {
          abort();
          return;
        }
        if (cleared) {
          try {
            container.stop();
          } catch (_) {}
          abort();
          return;
        }
        if (container.canvas && container.canvas._mutationObserver && container.canvas._mutationObserver.disconnect) {
          container.canvas._mutationObserver.disconnect();
        }
        var allowed = motionAllowed();
        if (!allowed) {
          try {
            container.pause();
          } catch (_) {}
        }
        try {
          container.particles.draw({ value: 16.666, factor: 1 });
        } catch (_) {}
        if (!allowed) {
          try {
            container.pause();
          } catch (_) {}
        }

        var tsApi = createTsApi(container, stage);
        // Strip tsParticles' inline styles while the canvas is still isolated
        // in the shadow root, then swap it into the page in one synchronous step.
        tsApi.strip();
        stage.id = "bg-particles";
        if (legacy && legacy.destroy) legacy.destroy();
        if (canvas.parentNode) canvas.replaceWith(stage);
        abort();
        active = tsApi;

        if (window.MutationObserver) {
          styleObserver = new MutationObserver(function () {
            tsApi.strip();
          });
          styleObserver.observe(stage, {
            attributes: true,
            attributeFilter: ["style", "pointer-events"]
          });
        }
      })
      .catch(function () {
        abort();
      });
  }

  DN.particles = {
    count: function () {
      return active ? active.count() : 0;
    },
    links: function () {
      return active ? active.links() : 0;
    },
    enabled: function () {
      return motionAllowed();
    },
    clear: function () {
      cleared = true;
      if (active && active.clear) active.clear();
      if (legacy && legacy.destroy) legacy.destroy();
      if (styleObserver) {
        styleObserver.disconnect();
        styleObserver = null;
      }
    }
  };

  upgradeToTsParticles();
})();
