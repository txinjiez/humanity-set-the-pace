/*!
 * Humanity Sets the Pace — honeycomb variant (concept A, “The Global Honeycomb”)
 * Load after particles.js. Adds:
 *   - a `globe` formation: the same 1,000 particles placed on the land masses of
 *     a rotating Earth, one hexagon each, tangent to the sphere;
 *   - HoneycombField: draws every particle as a hexagon in every formation;
 *   - globeToSVG(): static export used as the no-canvas fallback.
 * The land mask is a coarse, hand-coded approximation (5° latitude bands) —
 * a visual motif, not a map. No external data is loaded.
 */
(function (root) {
  'use strict';
  var H = root.HSTP || (typeof require !== 'undefined' ? require('./particles.js') : null);
  var N = H.COUNT, TAU = Math.PI * 2, F = H.formations, identity = H.identity, clamp = H.clamp;

  /* ---------- coarse land mask: longitude ranges per 5° band, 90°N → 90°S ---------- */
  var LAND = [
    /* 90–85N */ [],
    /* 85–80 */ [[-90, -62], [-62, -22], [95, 105]],
    /* 80–75 */ [[-120, -65], [-72, -18], [12, 28], [55, 68], [98, 112]],
    /* 75–70 */ [[-165, -140], [-125, -70], [-56, -20], [18, 30], [52, 160]],
    /* 70–65 */ [[-180, -170], [-168, -141], [-141, -62], [-55, -22], [12, 32], [30, 180]],
    /* 65–60 */ [[-165, -141], [-141, -95], [-78, -60], [-50, -40], [-24, -13], [5, 30], [30, 180]],
    /* 60–55 */ [[-160, -135], [-135, -95], [-77, -60], [-7, -1], [6, 19], [21, 28], [28, 140], [155, 162]],
    /* 55–50 */ [[-130, -57], [-59, -53], [-10, 2], [4, 140], [142, 144], [156, 160]],
    /* 50–45 */ [[-125, -65], [-59, -53], [-5, 140], [140, 146]],
    /* 45–40 */ [[-124, -70], [-9, 3], [8, 28], [40, 52], [54, 142]],
    /* 40–35 */ [[-123, -76], [-9, -1], [-1, 11], [12, 17], [21, 26], [26, 45], [45, 122], [126, 129], [130, 141]],
    /* 35–30 */ [[-118, -80], [-10, 32], [34, 36], [35, 122], [130, 132]],
    /* 30–25 */ [[-115, -110], [-109, -97], [-82, -80], [-15, 34], [36, 48], [51, 57], [57, 90], [88, 122]],
    /* 25–20 */ [[-158, -155], [-106, -97], [-84, -74], [-16, 36], [39, 59], [69, 88], [92, 117]],
    /* 20–15 */ [[-105, -88], [-74, -66], [-17, 38], [42, 55], [73, 84], [94, 109], [120, 122]],
    /* 15–10 */ [[-90, -83], [-73, -62], [-17, 51], [75, 80], [98, 109], [120, 126]],
    /* 10–5 */ [[-83, -77], [-77, -52], [-12, 48], [76, 78], [80, 81], [99, 103], [116, 118], [122, 126]],
    /* 5–0 */ [[-80, -50], [9, 42], [95, 106], [109, 119], [119, 125], [127, 129]],
    /* 0–5S */ [[-80, -35], [9, 41], [100, 106], [110, 117], [119, 123], [131, 151]],
    /* 5–10 */ [[-79, -35], [12, 40], [105, 115], [136, 150]],
    /* 10–15 */ [[-77, -38], [13, 41], [48, 50], [120, 125], [130, 137], [142, 143]],
    /* 15–20 */ [[-71, -39], [12, 38], [44, 50], [122, 146]],
    /* 20–25 */ [[-70, -41], [14, 35], [43, 48], [114, 150]],
    /* 25–30 */ [[-71, -48], [15, 32], [113, 153]],
    /* 30–35 */ [[-71, -52], [18, 28], [115, 124], [133, 152]],
    /* 35–40 */ [[-73, -57], [140, 150], [173, 178]],
    /* 40–45 */ [[-74, -64], [145, 148], [168, 174]],
    /* 45–50 */ [[-75, -66], [166, 169]],
    /* 50–55 */ [[-75, -68], [-61, -58]],
    /* 55–60 */ [],
    /* 60–65 */ [[-63, -56]],
    /* 65–70 */ [[-75, -60], [40, 165]],
    /* 70–75 */ [[-160, -60], [-30, 165]],
    /* 75–80 */ [[-150, -80], [-30, 165]],
    /* 80–85 */ [[-180, 180]],
    /* 85–90 */ [[-180, 180]]
  ];
  function isLand(lat, lon) {
    var row = clamp(Math.floor((90 - lat) / 5), 0, 35), rs = LAND[row];
    for (var k = 0; k < rs.length; k++) if (lon >= rs[k][0] && lon <= rs[k][1]) return true;
    return false;
  }

  /* ---------- lattice: Fibonacci sphere, sized so exactly 1,000 points fall on land ---------- */
  function fib(M) {
    var pts = new Float32Array(M * 3), g = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < M; i++) {
      var y = 1 - (i / (M - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i;
      pts[i * 3] = Math.cos(th) * r; pts[i * 3 + 1] = y; pts[i * 3 + 2] = Math.sin(th) * r;
    }
    return pts;
  }
  function landOf(pts, M) {
    var land = [], sea = [];
    for (var i = 0; i < M; i++) {
      var x = pts[i * 3], y = pts[i * 3 + 1], z = pts[i * 3 + 2];
      var lat = Math.asin(-y) * 180 / Math.PI, lon = Math.atan2(x, z) * 180 / Math.PI;   // y is screen-down
      (isLand(lat, lon) ? land : sea).push(i);
    }
    return { land: land, sea: sea };
  }
  var lattice = (function () {
    var lo = 1500, hi = 8000, M = 3400, split;
    while (lo < hi) {                                   // smallest M with ≥ 1,000 land cells
      M = (lo + hi) >> 1; split = landOf(fib(M), M);
      if (split.land.length >= N) hi = M; else lo = M + 1;
    }
    M = lo; var pts = fib(M); split = landOf(pts, M);
    var landPts = new Float32Array(N * 3), seaPts = [];
    // Assign land cells to particle ids in a shuffled order so colours stay mixed.
    var order = split.land.slice(0, N);
    var extra = split.land.slice(N);                    // any surplus joins the sea lattice
    for (var i = 0; i < N; i++) {
      var src = order[(i * 617) % N];                   // 617 is coprime with 1000 → a permutation
      landPts[i * 3] = pts[src * 3]; landPts[i * 3 + 1] = pts[src * 3 + 1]; landPts[i * 3 + 2] = pts[src * 3 + 2];
    }
    split.sea.concat(extra).forEach(function (s) { seaPts.push(pts[s * 3], pts[s * 3 + 1], pts[s * 3 + 2]); });
    return { M: M, land: landPts, sea: new Float32Array(seaPts), hex: Math.sqrt(4 * Math.PI / M) * 0.56 };
  })();

  /* ---------- globe formation ---------- */
  /* Rotation state. yaw turns the globe east–west, pitch tilts it.
   * On launch the globe spins in and settles on a randomly chosen side of the
   * planet (a different one most visits), then keeps turning slowly. Visitors can
   * drag it; a fling slows with friction back to the same steady turn. */
  var HOME_YAW = -0.3, HOME_PITCH = -0.12;               // static exports: Africa-centred
  var INTRO_S = 3.8, INTRO_TURNS = 1.75, IDLE = 0.06;    // IDLE: rad/s, about one turn every 105 s
  // Land-facing views to settle on: [longitude at the front (°E), tilt]. Ocean-only views are left out.
  var LANDINGS = [
    [18, -0.05],    // Africa and Europe
    [60, -0.18],    // Middle East and India
    [95, -0.3],     // Asia
    [125, -0.15],   // East and South-East Asia
    [138, 0.25],    // Oceania
    [-100, -0.32],  // North America
    [-60, 0.2]      // South America
  ];
  function pickLanding() {
    var l = LANDINGS[Math.floor(Math.random() * LANDINGS.length)];
    var lon = l[0] + (Math.random() - 0.5) * 16;         // ±8° so no two visits are identical
    return { yaw: -lon * Math.PI / 180, pitch: l[1] };   // the longitude L faces the viewer when yaw = −L
  }
  var landing = pickLanding();
  var GLOBE = {
    ca: 1, sa: 0, ct: 1, st: 0, R: 1,
    yaw: landing.yaw - INTRO_TURNS * TAU - IDLE * INTRO_S, pitch: landing.pitch, homePitch: landing.pitch,
    vYaw: IDLE, vPitch: 0, lastT: null, introStart: null, introDone: false, dragging: false, landing: landing
  };
  function setTrig(a, tilt, ctx) {
    GLOBE.ca = Math.cos(a); GLOBE.sa = Math.sin(a); GLOBE.ct = Math.cos(tilt); GLOBE.st = Math.sin(tilt);
    GLOBE.R = Math.min(1, ctx.ay * 0.92, ctx.ax * 0.92);
  }
  function rotation(ctx) {
    var S = GLOBE;
    if (ctx.static) return setTrig(HOME_YAW, HOME_PITCH, ctx);       // exports: always the same view
    if (ctx.reduced && !S.introDone) { S.introDone = true; S.yaw = landing.yaw; }
    var t = ctx.t, dt = 0;
    if (S.lastT === null) S.lastT = t;
    if (t > S.lastT) { dt = Math.min(0.05, t - S.lastT); S.lastT = t; }
    if (!S.introDone) {
      if (S.introStart === null) S.introStart = t;
      var p = (t - S.introStart) / INTRO_S;
      if (p >= 1) { S.introDone = true; S.yaw = landing.yaw + IDLE * (t - S.introStart - INTRO_S); S.vYaw = IDLE; }
      // Fast at first, easing into the steady turn exactly as the chosen side reaches the front.
      else S.yaw = landing.yaw - INTRO_TURNS * TAU * Math.pow(1 - p, 3) + IDLE * INTRO_S * (p - 1);
    } else if (!S.dragging && dt > 0) {
      S.yaw += S.vYaw * dt; S.pitch += S.vPitch * dt;
      var k = 1 - Math.exp(-1.4 * dt);
      S.vYaw += (IDLE - S.vYaw) * k;                      // flings decay back to the steady turn
      S.vPitch *= Math.exp(-1.6 * dt);
      if (Math.abs(S.vPitch) < 0.05) S.pitch += (S.homePitch - S.pitch) * (1 - Math.exp(-0.9 * dt));   // tilt settles back
    }
    S.pitch = clamp(S.pitch, -0.85, 0.65);
    setTrig(S.yaw, S.pitch, ctx);
  }
  var globeControl = {
    state: GLOBE,
    grab: function () { GLOBE.introDone = true; GLOBE.dragging = true; GLOBE.vYaw = 0; GLOBE.vPitch = 0; },
    drag: function (dYaw, dPitch) { GLOBE.yaw += dYaw; GLOBE.pitch = clamp(GLOBE.pitch + dPitch, -0.85, 0.65); },
    release: function (vYaw, vPitch) {
      GLOBE.dragging = false;
      GLOBE.vYaw = clamp(vYaw || 0, -10, 10); GLOBE.vPitch = clamp(vPitch || 0, -4, 4);
    },
    spin: function (v) { GLOBE.introDone = true; GLOBE.vYaw += v; }
  };
  function rot(x, y, z, out, o) {
    var x1 = x * GLOBE.ca + z * GLOBE.sa, z1 = -x * GLOBE.sa + z * GLOBE.ca;
    out[o] = x1 * GLOBE.R; out[o + 1] = (y * GLOBE.ct - z1 * GLOBE.st) * GLOBE.R; out[o + 2] = (y * GLOBE.st + z1 * GLOBE.ct) * GLOBE.R;
  }
  F.globe = {
    label: 'Honeycomb globe', dynamic: true, surface: true,
    targets: function (ctx, out) {
      rotation(ctx);
      var p = lattice.land;
      for (var i = 0; i < N; i++) rot(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], out, i * 3);
    }
  };
  // Show the globe in place of the plain sphere on pages that load this file.
  var si = H.ORDER.indexOf('sphere');
  if (si >= 0) H.ORDER.splice(si, 1, 'globe'); else if (H.ORDER.indexOf('globe') < 0) H.ORDER.unshift('globe');

  /* ---------- hexagon geometry ---------- */
  var COS = [], SIN = [];
  for (var k = 0; k < 6; k++) { COS.push(Math.cos(k * TAU / 6 + Math.PI / 6)); SIN.push(Math.sin(k * TAU / 6 + Math.PI / 6)); }
  var PERSP = 3.4;
  // Writes the 6 projected vertices of a hexagon lying on the sphere at world point (x,y,z).
  function tangentHex(x, y, z, rad, L, out) {
    var len = Math.sqrt(x * x + y * y + z * z) || 1, nx = x / len, ny = y / len, nz = z / len;
    var ex = nz, ez = -nx, el = Math.sqrt(ex * ex + ez * ez) || 1; ex /= el; ez /= el;   // east = up × n
    var ux = ny * ez, uy = nz * ex - nx * ez, uz = -ny * ex;                            // north = n × east
    for (var k = 0; k < 6; k++) {
      var vx = x + rad * (COS[k] * ex + SIN[k] * ux), vy = y + rad * SIN[k] * uy, vz = z + rad * (COS[k] * ez + SIN[k] * uz);
      var s = PERSP / (PERSP - vz);
      out[k * 2] = L.cx + vx * L.scale * s; out[k * 2 + 1] = L.cy + vy * L.scale * s;
    }
  }

  /* ---------- renderer ---------- */
  function HoneycombField(canvas, opts) {
    opts = opts || {};
    if (!opts.blend) opts.blend = 'source-over';        // solid cells, like tiles, rather than additive light
    this.prevName = null;
    this.pointerPref = opts.pointer !== false;
    H.ParticleField.call(this, canvas, opts);
    this.pointerEnabled = this.pointerPref && !F[this.name].surface;
    this.handle = opts.handle || null; this.hint = opts.hint || null;
    if (this.handle) this._bindDrag();
  }
  HoneycombField.prototype = Object.create(H.ParticleField.prototype);
  HoneycombField.prototype.constructor = HoneycombField;

  HoneycombField.prototype.setFormation = function (name, o) {
    if (F[name] && name !== this.name) this.prevName = this.name;
    H.ParticleField.prototype.setFormation.call(this, name, o);
    if (F[name]) this.pointerEnabled = this.pointerPref && !F[name].surface;   // no hover-scatter on the globe: it is draggable instead
  };
  HoneycombField.prototype._ctx = function () {
    var c = H.ParticleField.prototype._ctx.call(this); c.reduced = this.reduced; return c;
  };
  HoneycombField.prototype.globeActive = function () { return !!F[this.name].surface; };

  // Re-render one frame without the animation loop (reduced motion or paused).
  HoneycombField.prototype._frameNow = function () {
    if (this.running) return;
    var ctx = this._ctx(); if (this.reduced) ctx.ft = 60;
    F[this.name].targets(ctx, this.tgt, this.alphaT);
    this.pos.set(this.tgt); this.alphaCur.set(this.alphaT);
    for (var i = 0; i < N; i++) this.start[i] = -1e9;
    this.draw();
  };

  // A flick of the globe, for the "Spin the globe" button (and keyboard users).
  HoneycombField.prototype.spinGlobe = function () {
    if (!this.globeActive()) return;
    if (this.running) globeControl.spin(7.5);
    else { globeControl.grab(); globeControl.drag(1.3, 0); globeControl.release(0, 0); this._frameNow(); }
    this._dismissHint();
  };
  HoneycombField.prototype._dismissHint = function () {
    if (this.hint && !this.hint.classList.contains('is-gone')) this.hint.classList.add('is-gone');
  };

  HoneycombField.prototype._bindDrag = function () {
    var self = this, h = this.handle, last = null, vYaw = 0, vPitch = 0;
    setTimeout(function () { self._dismissHint(); }, 9000);
    // Keyboard: the globe is focusable; arrow keys turn it, Enter or Space flicks it.
    h.addEventListener('keydown', function (e) {
      if (!self.globeActive()) return;
      var k = e.key, d = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, u = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
      if (d || u) {
        e.preventDefault(); globeControl.grab(); globeControl.drag(d * 0.35, u * 0.12); globeControl.release(0, 0);
        self._frameNow(); self._dismissHint();
      } else if (k === 'Enter' || k === ' ') { e.preventDefault(); self.spinGlobe(); }
    });
    h.addEventListener('pointerdown', function (e) {
      if (!self.globeActive() || e.button > 0) return;
      try { h.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      last = { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType };
      vYaw = 0; vPitch = 0;
      globeControl.grab();
      self.pointer.active = false;
      h.classList.add('is-grabbing');
      self._dismissHint();
    });
    h.addEventListener('pointermove', function (e) {
      if (!last) return;
      var now = performance.now(), dt = Math.max(0.001, (now - last.t) / 1000);
      var rpx = Math.max(40, GLOBE.R * self.layout.scale);
      var dYaw = (e.clientX - last.x) / rpx;
      var dPitch = last.type === 'touch' ? 0 : -(e.clientY - last.y) / rpx;   // touch: sideways only, so vertical swipes still scroll
      globeControl.drag(dYaw, dPitch);
      vYaw = vYaw * 0.6 + (dYaw / dt) * 0.4; vPitch = vPitch * 0.6 + (dPitch / dt) * 0.4;
      last.x = e.clientX; last.y = e.clientY; last.t = now;
      self._frameNow();
    });
    function end() {
      if (!last) return;
      var idle = performance.now() - last.t > 90;                      // paused before letting go → no fling
      globeControl.release(idle || self.reduced ? 0 : vYaw, idle || self.reduced ? 0 : vPitch);
      last = null; h.classList.remove('is-grabbing');
      self._frameNow();
    }
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
    h.addEventListener('lostpointercapture', end);
  };

  // Keep the invisible drag target (and the hint) over the globe.
  HoneycombField.prototype._placeHandle = function (G, rr) {
    if (!this.handle) return;
    var on = this.globeActive() && G > 0.9, L = this.layout;
    var key = on ? [Math.round(L.cx - rr), Math.round(L.cy - rr), Math.round(rr * 2)].join(',') : 'off';
    if (key === this._handleKey) return;
    this._handleKey = key;
    var st = this.handle.style;
    if (!on) { st.display = 'none'; if (this.hint) this.hint.style.display = 'none'; return; }
    st.display = 'block'; st.left = Math.round(L.cx - rr) + 'px'; st.top = Math.round(L.cy - rr) + 'px';
    st.width = st.height = Math.round(rr * 2) + 'px';
    if (this.hint) { this.hint.style.display = ''; this.hint.style.left = Math.round(L.cx) + 'px'; this.hint.style.top = Math.round(L.cy + rr + 18) + 'px'; }
  };

  // Presence of the globe (0..1) for the ocean disc, from the transition clock.
  HoneycombField.prototype._globePresence = function () {
    var cur = F[this.name].surface, prev = this.prevName && F[this.prevName] && F[this.prevName].surface;
    if (this.reduced) return cur ? 1 : 0;
    var p = clamp((this.clock - this.formationStart) * 1000 / (this.duration * 1.25), 0, 1);
    return cur ? (prev ? 1 : p) : prev ? 1 - p : 0;
  };
  // Per-particle weight between flat (screen) hexagons and hexagons lying on the globe.
  HoneycombField.prototype._surfaceWeight = function (i) {
    var cur = F[this.name].surface, prev = this.prevName && F[this.prevName] && F[this.prevName].surface;
    if (!cur && !prev) return 0;
    var e = this.reduced ? 1 : clamp((this.clock * 1000 - this.start[i]) / this.duration, 0, 1);
    e = e * e * (3 - 2 * e);
    return cur ? (prev ? 1 : e) : 1 - e;
  };

  HoneycombField.prototype._render = function (g) {
    var L = this.layout, f = F[this.name], pos = this.pos;
    var G = this._globePresence(), R = GLOBE.R, hexW = lattice.hex * R;
    var base = 1.5 * this.dotScale * (f.dot || 1), flat = new Float32Array(12), tan = new Float32Array(12);
    var sp = f.uniform && f.spacing ? f.spacing() * L.scale : 0;   // lettering: hexagons sized to tile the strokes
    var buckets = [];                                    // [colour*3 + bucket] → list of vertex arrays
    for (var b0 = 0; b0 < 18; b0++) buckets.push([]);
    var back = [];

    for (var i = 0; i < N; i++) {
      if (this.alphaCur[i] < 0.03) continue;
      var x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], ss = this.ss[i];
      var w = this._surfaceWeight(i);
      var rf = sp ? sp * 0.5 : base * identity.size[i] * (0.55 + 0.6 * ss) * 1.5;
      var verts = new Float32Array(12);
      for (var k = 0; k < 6; k++) { flat[k * 2] = this.sx[i] + COS[k] * rf; flat[k * 2 + 1] = this.sy[i] + SIN[k] * rf; }
      if (w > 0) {
        tangentHex(x, y, z, hexW, L, tan);
        for (var q = 0; q < 12; q++) verts[q] = flat[q] + (tan[q] + (q % 2 ? this.oy[i] : this.ox[i]) - flat[q]) * w;
      } else verts.set(flat);
      var facing = w > 0.5 ? z / (R || 1) : null;
      if (facing !== null && facing < -0.02) { back.push(i, verts); continue; }
      var depth = facing !== null ? facing : (ss - 0.77) / 0.43 * this.alphaCur[i];
      var bucket = facing !== null ? (facing < 0.25 ? 1 : 2) : (depth < 0.32 ? 0 : depth < 0.5 ? 1 : 2);
      buckets[identity.colour[i] * 3 + bucket].push(verts);
    }

    function poly(v) { g.moveTo(v[0], v[1]); for (var k = 1; k < 6; k++) g.lineTo(v[k * 2], v[k * 2 + 1]); g.closePath(); }

    // Far side of the globe, faintly, before the ocean covers it.
    if (back.length) {
      g.globalAlpha = 0.18;
      for (var c0 = 0; c0 < 6; c0++) {
        g.fillStyle = this.fills[c0][2]; g.beginPath();
        for (var bi = 0; bi < back.length; bi += 2) if (identity.colour[back[bi]] === c0) poly(back[bi + 1]);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    // Ocean: a dark disc with a soft rim and a faint hexagonal lattice.
    var rr = R * L.scale * (PERSP / Math.sqrt(PERSP * PERSP - R * R));     // perspective silhouette radius
    this._placeHandle(G, rr);
    if (G > 0.01) {
      var acc = this.palette[0];
      g.save();
      g.globalAlpha = G;
      g.shadowColor = this.globeGlow || ('rgba(' + acc[0] + ',' + acc[1] + ',' + acc[2] + ',0.35)');
      g.shadowBlur = 60;
      var grad = g.createRadialGradient(L.cx + rr * 0.15, L.cy + rr * 0.55, rr * 0.05, L.cx, L.cy, rr * 1.05);
      grad.addColorStop(0, this.oceanLight || '#16213A');
      grad.addColorStop(1, this.oceanDark || '#0B1324');
      g.fillStyle = grad;
      g.beginPath(); g.arc(L.cx, L.cy, rr, 0, TAU); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = this.globeRim || ('rgba(' + acc[0] + ',' + acc[1] + ',' + acc[2] + ',0.28)');
      g.lineWidth = 1.2; g.stroke();
      // sea lattice (front hemisphere only)
      var sea = lattice.sea, tmp = new Float32Array(3), hv = new Float32Array(12), p2 = this.palette[1];
      g.strokeStyle = 'rgba(' + p2[0] + ',' + p2[1] + ',' + p2[2] + ',0.13)';
      g.lineWidth = 0.8; g.beginPath();
      for (var s = 0; s < sea.length; s += 3) {
        rot(sea[s], sea[s + 1], sea[s + 2], tmp, 0);
        if (tmp[2] < 0.08 * R) continue;
        tangentHex(tmp[0], tmp[1], tmp[2], hexW * 0.92, L, hv); poly(hv);
      }
      g.stroke();
      g.restore();
    }

    // Particles: solid hexagons, batched by colour × depth.
    for (var col = 0; col < 6; col++) for (var b = 0; b < 3; b++) {
      var list = buckets[col * 3 + b]; if (!list.length) continue;
      g.fillStyle = this.fills[col][b === 0 ? 0 : b === 1 ? 1 : 2];
      if (b === 2) g.fillStyle = this.solid[col];
      g.beginPath();
      for (var li = 0; li < list.length; li++) poly(list[li]);
      g.fill();
    }
  };

  HoneycombField.prototype.setPalette = function (pal) {
    H.ParticleField.prototype.setPalette.call(this, pal);
    this.solid = this.palette.map(function (c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; });
    if (typeof getComputedStyle !== 'undefined') {
      var cs = getComputedStyle(document.documentElement);
      this.oceanLight = cs.getPropertyValue('--ocean-light').trim() || cs.getPropertyValue('--c-midnight-3').trim() || '#18223A';
      this.oceanDark = cs.getPropertyValue('--ocean-dark').trim() || cs.getPropertyValue('--c-midnight-2').trim() || '#0E1628';
      this.globeGlow = cs.getPropertyValue('--globe-glow').trim() || null;
      this.globeRim = cs.getPropertyValue('--globe-rim').trim() || null;
    }
  };

  /* ---------- static export ---------- */
  function globeToSVG(o) {
    o = o || {};
    var W = o.width || 1200, Hh = o.height || 800, pal = (o.palette || H.DEFAULT_PALETTE).map(H.hexToRgb);
    var bg = o.background === undefined ? '#080E1C' : o.background;
    var scale = Math.min(W / 2.5, Hh / 2.3), L = { cx: W / 2, cy: Hh / 2, scale: scale };
    var ctx = { ax: (W / 2) / scale * 0.92, ay: (Hh / 2) / scale * 0.9, t: 0, ft: 60, static: true };
    var pts = new Float32Array(N * 3); F.globe.targets(ctx, pts);
    var R = GLOBE.R, hexW = lattice.hex * R, v = new Float32Array(12), tmp = new Float32Array(3);
    var rr = R * scale * (PERSP / Math.sqrt(PERSP * PERSP - R * R));
    function d(a) { var s = 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1); for (var k = 1; k < 6; k++) s += 'L' + a[k * 2].toFixed(1) + ' ' + a[k * 2 + 1].toFixed(1); return s + 'Z'; }
    var out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" role="img" aria-labelledby="t">',
      '<title id="t">Illustrative honeycomb globe: 1,000 hexagons on the continents, not real participant data</title>',
      '<defs><radialGradient id="o" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#18223A"/><stop offset="1" stop-color="#0B1324"/></radialGradient>',
      '<filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="28"/></filter></defs>'];
    if (bg) out.push('<rect width="100%" height="100%" fill="' + bg + '"/>');
    out.push('<circle cx="' + L.cx + '" cy="' + L.cy + '" r="' + rr.toFixed(1) + '" fill="rgb(' + pal[0].join(',') + ')" opacity=".22" filter="url(#gl)"/>');
    out.push('<circle cx="' + L.cx + '" cy="' + L.cy + '" r="' + rr.toFixed(1) + '" fill="url(#o)" stroke="rgb(' + pal[0].join(',') + ')" stroke-opacity=".28" stroke-width="1.2"/>');
    var sea = '', sp = lattice.sea;
    for (var s = 0; s < sp.length; s += 3) { rot(sp[s], sp[s + 1], sp[s + 2], tmp, 0); if (tmp[2] < 0.08 * R) continue; tangentHex(tmp[0], tmp[1], tmp[2], hexW * 0.92, L, v); sea += d(v); }
    out.push('<path d="' + sea + '" fill="none" stroke="rgb(' + pal[1].join(',') + ')" stroke-opacity=".13" stroke-width=".8"/>');
    var byCol = ['', '', '', '', '', ''];
    for (var i = 0; i < N; i++) {
      if (pts[i * 3 + 2] < -0.02 * R) continue;
      tangentHex(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], hexW, L, v);
      byCol[identity.colour[i]] += d(v);
    }
    byCol.forEach(function (p, c) { if (p) out.push('<path d="' + p + '" fill="rgb(' + pal[c].join(',') + ')"/>'); });
    out.push('</svg>');
    return out.join('');
  }

  var api = { HoneycombField: HoneycombField, globeToSVG: globeToSVG, lattice: lattice, isLand: isLand, globe: globeControl };
  H.FieldClass = HoneycombField;
  Object.assign(H, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = Object.assign({}, H, api);
})(typeof window !== 'undefined' ? window : globalThis);
