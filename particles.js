/*!
 * Humanity Sets the Pace — particle identity system
 * ------------------------------------------------------------
 * Exactly 1,000 persistent particles, one per *proposed* assembly seat.
 * The particles are illustrative: they do not represent real people or data.
 *
 * - Every particle keeps a stable identity (index, colour, size) across all
 *   formations. Transitions interpolate each particle from wherever it is now
 *   to its new target; nothing is destroyed or regenerated.
 * - Canvas 2D only. No dependencies. Classic script (works from file://),
 *   exposes window.HSTP, and also runs in Node for static SVG export.
 */
(function (root) {
  'use strict';

  var N = 1000;
  var TAU = Math.PI * 2;

  /* ---------- deterministic helpers ---------- */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(i, salt) {
    var x = Math.sin((i + 1) * 12.9898 + (salt || 0) * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smoothstep(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function gauss(rng) {
    var u = 1 - rng(), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
  }

  /* Stable per-particle identity: colour slot, size, transition personality. */
  var identity = (function () {
    var colour = new Uint8Array(N), size = new Float32Array(N), delay = new Float32Array(N),
        arc = new Float32Array(N), phase = new Float32Array(N);
    for (var i = 0; i < N; i++) {
      colour[i] = Math.floor(hash(i, 1) * 6);
      size[i] = 0.55 + Math.pow(hash(i, 2), 2.2) * 0.9;
      delay[i] = hash(i, 3);
      arc[i] = (hash(i, 4) - 0.5) * 2;
      phase[i] = hash(i, 5);
    }
    return { colour: colour, size: size, delay: delay, arc: arc, phase: phase };
  })();

  /* ---------- formations ----------
   * Each formation writes N xyz targets (world units, y down) into `out`.
   * ctx: { ax, ay, t (s, global clock), ft (s since this formation began) }
   * ax/ay = horizontal/vertical half-extent available, in world units.
   */
  var F = {};

  // 1. Planetary sphere — Fibonacci lattice, slowly turning.
  var sphereBase = (function () {
    var p = new Float32Array(N * 3), g = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      var y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = g * i;
      p[i * 3] = Math.cos(th) * r; p[i * 3 + 1] = y; p[i * 3 + 2] = Math.sin(th) * r;
    }
    return p;
  })();
  F.sphere = {
    label: 'Planetary sphere', dynamic: true,
    targets: function (ctx, out) {
      var a = ctx.t * 0.12, tilt = 0.38, ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
      var R = Math.min(1, ctx.ay * 0.92, ctx.ax * 0.92);
      for (var i = 0; i < N; i++) {
        var x = sphereBase[i * 3], y = sphereBase[i * 3 + 1], z = sphereBase[i * 3 + 2];
        var x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
        var y2 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        out[i * 3] = x1 * R; out[i * 3 + 1] = y2 * R; out[i * 3 + 2] = z2 * R;
      }
    }
  };

  // 2. Independent trajectories accelerating — conceptual, not data.
  F.trajectories = {
    label: 'Racing trajectories', dynamic: true, alpha: true,
    targets: function (ctx, out, alpha) {
      var K = 7, W = ctx.ax * 2;
      for (var i = 0; i < N; i++) {
        var k = i % K, s = (identity.phase[i] + ctx.t * (0.05 + 0.012 * k)) % 1;
        var u = Math.pow(s, 2.1);                         // ease-in: visibly speeding up
        var bend = (k - (K - 1) / 2) / ((K - 1) / 2);     // -1..1, each stream its own heading
        var j = (hash(i, 9) - 0.5) * (0.02 + 0.09 * u);
        out[i * 3] = -ctx.ax * 0.95 + W * 0.95 * u;
        out[i * 3 + 1] = ctx.ay * 0.25 + (bend * 0.95 - 0.35) * ctx.ay * u * u + j - 0.12 * Math.sin(u * 3 + k) * u;
        out[i * 3 + 2] = bend * u * 0.6;
        alpha[i] = Math.pow(Math.sin(Math.PI * s), 0.6);
      }
    }
  };

  // 3. Parliamentary hemicycle — 1,000 seats, seats assigned by wedge.
  F.chamber = {
    label: 'Assembly chamber', dynamic: false,
    targets: function (ctx, out) {
      var rows = 15, r0 = 0.36, r1 = 1, sum = 0, radii = [], counts = [], i, r;
      for (r = 0; r < rows; r++) { radii[r] = r0 + (r1 - r0) * r / (rows - 1); sum += radii[r]; }
      var tot = 0;
      for (r = 0; r < rows; r++) { counts[r] = Math.round(N * radii[r] / sum); tot += counts[r]; }
      counts[rows - 1] += N - tot;
      var R = Math.min(ctx.ax * 0.95, ctx.ay * 1.45), seats = [];
      for (r = 0; r < rows; r++) for (i = 0; i < counts[r]; i++) {
        var th = Math.PI - (Math.PI * (i + 0.5)) / counts[r];
        seats.push([th, radii[r]]);
      }
      seats.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
      for (i = 0; i < N; i++) {
        var s = seats[i];
        out[i * 3] = Math.cos(s[0]) * s[1] * R;
        out[i * 3 + 1] = -Math.sin(s[0]) * s[1] * R + R * 0.5;
        out[i * 3 + 2] = (s[1] - 0.7) * -0.35;
      }
    }
  };

  // 4. Small deliberation groups — 100 tables of 10, each mixing everyone.
  F.groups = {
    label: 'Deliberation groups', dynamic: true,
    targets: function (ctx, out) {
      var G = 100, per = 10, aspect = ctx.ax / ctx.ay;
      var cols = clamp(Math.round(Math.sqrt(G * aspect)), 5, 20), rows = Math.ceil(G / cols);
      var cell = Math.min((ctx.ax * 2) / cols, (ctx.ay * 2) / rows), rad = cell * 0.3;
      for (var i = 0; i < N; i++) {
        var g = i % G, m = Math.floor(i / G);
        var gx = (g % cols) - (cols - 1) / 2, gy = Math.floor(g / cols) - (rows - 1) / 2;
        var spin = ctx.t * 0.15 * (g % 2 ? 1 : -1) + hash(g, 11) * TAU;
        var a = spin + (m / per) * TAU;
        out[i * 3] = gx * cell + Math.cos(a) * rad;
        out[i * 3 + 1] = gy * cell + Math.sin(a) * rad;
        out[i * 3 + 2] = Math.sin(a) * 0.05;
      }
    }
  };

  // 5. Decentralised network — 64 hubs, no centre.
  var networkCache = null;
  function buildNetwork(ax, ay) {
    var key = ax.toFixed(3) + ':' + ay.toFixed(3);
    if (networkCache && networkCache.key === key) return networkCache;
    var rng = mulberry32(7), H = 64, hubs = [], tries = 0, minD = 0.17 * Math.sqrt(ax * ay);
    while (hubs.length < H && tries < 20000) {
      tries++;
      var a = rng() * TAU, rr = Math.sqrt(rng());
      var x = Math.cos(a) * rr * ax * 0.94, y = Math.sin(a) * rr * ay * 0.9, ok = true;
      for (var h = 0; h < hubs.length; h++) {
        var dx = hubs[h][0] - x, dy = hubs[h][1] - y;
        if (dx * dx + dy * dy < minD * minD) { ok = false; break; }
      }
      if (ok) hubs.push([x, y, (rng() - 0.5) * 0.6]);
    }
    while (hubs.length < H) hubs.push([(rng() - 0.5) * ax, (rng() - 0.5) * ay, 0]);
    var base = new Float32Array(N * 3), edges = [];
    for (var i = 0; i < N; i++) {
      var hb = hubs[i % H], isRep = i < H;
      var off = isRep ? 0 : 0.035 + Math.abs(gauss(rng)) * 0.05, an = rng() * TAU;
      base[i * 3] = hb[0] + Math.cos(an) * off;
      base[i * 3 + 1] = hb[1] + Math.sin(an) * off;
      base[i * 3 + 2] = hb[2] + (rng() - 0.5) * 0.12;
      if (!isRep && rng() < 0.45) edges.push(i, i % H);
    }
    for (var p = 0; p < H; p++) {          // each hub to its 3 nearest peers
      var near = [];
      for (var q = 0; q < H; q++) if (q !== p) {
        var ddx = hubs[p][0] - hubs[q][0], ddy = hubs[p][1] - hubs[q][1];
        near.push([ddx * ddx + ddy * ddy, q]);
      }
      near.sort(function (a, b) { return a[0] - b[0]; });
      for (var n = 0; n < 3; n++) if (p < near[n][1] || n > 1) edges.push(p, near[n][1]);
    }
    networkCache = { key: key, base: base, edges: new Uint16Array(edges) };
    return networkCache;
  }
  F.network = {
    label: 'Decentralised network', dynamic: true, edges: true,
    getEdges: function (ctx) { return buildNetwork(ctx.ax, ctx.ay).edges; },
    targets: function (ctx, out) {
      var b = buildNetwork(ctx.ax, ctx.ay).base;
      for (var i = 0; i < N; i++) {
        var w = identity.phase[i] * TAU + ctx.t * 0.5;
        out[i * 3] = b[i * 3] + Math.cos(w) * 0.008;
        out[i * 3 + 1] = b[i * 3 + 1] + Math.sin(w * 1.3) * 0.008;
        out[i * 3 + 2] = b[i * 3 + 2];
      }
    }
  };

  // 6. Opinion space — distinct clusters that keep their identity while a
  //    shared region of common ground grows between them.
  F.opinions = {
    label: 'Opinion space', dynamic: true,
    targets: function (ctx, out) {
      var C = 5, grow = 0.12 + 0.2 * smoothstep(0.5, 9, ctx.ft);
      for (var i = 0; i < N; i++) {
        var c = Math.floor(hash(i, 21) * C);
        var ca = -Math.PI / 2 + (c / C) * TAU;
        var cx = Math.cos(ca) * ctx.ax * 0.62, cy = Math.sin(ca) * ctx.ay * 0.62;
        var rr = Math.sqrt(hash(i, 22)), aa = hash(i, 23) * TAU + ctx.t * 0.04 * (c % 2 ? 1 : -1);
        var spread = Math.min(ctx.ax, ctx.ay) * 0.27;
        var x = cx + Math.cos(aa) * rr * spread, y = cy + Math.sin(aa) * rr * spread;
        var bridge = smoothstep(grow + 0.04, grow - 0.04, hash(i, 24));   // fraction drifting to common ground
        var mx = Math.cos(ca) * 0.12 + Math.cos(aa) * rr * spread * 0.55;
        var my = Math.sin(ca) * 0.12 + Math.sin(aa) * rr * spread * 0.55;
        out[i * 3] = x + (mx - x) * bridge;
        out[i * 3 + 1] = y + (my - y) * bridge;
        out[i * 3 + 2] = (hash(i, 25) - 0.5) * 0.3;
      }
    }
  };

  // 7. Shared pace — 20 independent lines that fall into step.
  F.wave = {
    label: 'Shared pace', dynamic: true,
    targets: function (ctx, out) {
      var L = 20, M = N / L, sync = smoothstep(0.6, 6, ctx.ft), H = Math.min(ctx.ay * 1.3, 1.3);
      for (var i = 0; i < N; i++) {
        var l = i % L, m = Math.floor(i / L), x = -ctx.ax * 0.95 + (ctx.ax * 1.9 * m) / (M - 1);
        var ownW = 0.6 + hash(l, 31) * 1.6, ownP = hash(l, 32) * TAU, ownA = 0.04 + hash(l, 33) * 0.1;
        var w = ownW + (1.1 - ownW) * sync, p = ownP * (1 - sync), amp = ownA + (0.13 - ownA) * sync;
        var arg = x * 3.2 - ctx.ft * w * 1.6 + p;
        out[i * 3] = x;
        out[i * 3 + 1] = -H / 2 + (H * l) / (L - 1) + Math.sin(arg) * amp;
        out[i * 3 + 2] = Math.cos(arg) * 0.25 * sync;
      }
    }
  };

  // 8. Unified collective — concentric counter-rotating rings.
  F.unified = {
    label: 'Unified collective', dynamic: true,
    targets: function (ctx, out) {
      var rings = 13, r0 = 0.12, sum = 0, radii = [], counts = [], r, tot = 0;
      for (r = 0; r < rings; r++) { radii[r] = r0 + (1 - r0) * r / (rings - 1); sum += radii[r]; }
      for (r = 0; r < rings; r++) { counts[r] = Math.round(N * radii[r] / sum); tot += counts[r]; }
      counts[rings - 1] += N - tot;
      var R = Math.min(ctx.ax, ctx.ay) * 0.95, i = 0;
      for (r = 0; r < rings; r++) {
        var spin = ctx.t * 0.06 * (r % 2 ? 1 : -1) * (1 + (r % 3) * 0.4);
        var breathe = 1 + 0.018 * Math.sin(ctx.t * 1.1 - r * 0.45);
        for (var k = 0; k < counts[r]; k++, i++) {
          var a = spin + (k / counts[r]) * TAU;
          out[i * 3] = Math.cos(a) * radii[r] * R * breathe;
          out[i * 3 + 1] = Math.sin(a) * radii[r] * R * breathe;
          out[i * 3 + 2] = Math.sin(a * 3 + ctx.t) * 0.04;
        }
      }
    }
  };

  // 9. The words — sampled from type (browser only; falls back to unified).
  var textCache = null, textSpacing = 0;
  F.text = {
    label: '"Humanity Sets the Pace"', dynamic: true, dot: 1.3, uniform: true,
    spacing: function () { return textSpacing; },
    targets: function (ctx, out) {
      var pts = sampleText(ctx);
      if (!pts) return F.unified.targets(ctx, out);
      for (var i = 0; i < N; i++) {
        var w = identity.phase[i] * TAU + ctx.t * 0.8;
        out[i * 3] = pts[i * 2] + Math.cos(w) * 0.0012;      // a faint shimmer, small enough to keep the strokes crisp
        out[i * 3 + 1] = pts[i * 2 + 1] + Math.sin(w) * 0.0012;
        out[i * 3 + 2] = 0;
      }
    }
  };
  function sampleText(ctx) {
    if (typeof document === 'undefined') return null;
    var lines = ['Humanity', 'Sets the', 'Pace.'];
    var family = ctx.font || 'Space Grotesk, system-ui, sans-serif';
    var key = lines.join('|') + ctx.ax.toFixed(2) + ctx.ay.toFixed(2) + family;
    if (textCache && textCache.key === key) return textCache.pts;
    var fs = 160, lh = fs * 1.0, W = 1400, Hh = Math.ceil(lh * lines.length + fs * 0.3);
    var c = document.createElement('canvas'); c.width = W; c.height = Hh;
    var g = c.getContext('2d'); if (!g) return null;
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '700 ' + fs + 'px ' + family;
    for (var l = 0; l < lines.length; l++) g.fillText(lines[l], W / 2, fs * 0.95 + l * lh);
    var data = g.getImageData(0, 0, W, Hh).data;
    function ink(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < W && y < Hh && data[(y * W + x) * 4 + 3] > 127; }
    // Sample the letters on an even hex grid (not at random), with the spacing chosen so that
    // just over N grid points land on the ink. Every particle gets its own point: the strokes read cleanly.
    function grid(sp) {
      var out = [], rh = sp * 0.866;
      for (var r = 0, y = rh / 2; y < Hh; r++, y += rh) for (var x = (r % 2) * sp / 2; x < W; x += sp) if (ink(x, y)) out.push(x, y);
      return out;
    }
    var lo = 1.5, hi = 40, cand = null;
    for (var it = 0; it < 28; it++) {
      var mid = (lo + hi) / 2, gpts = grid(mid);
      if (gpts.length / 2 >= N) { cand = gpts; lo = mid; } else hi = mid;
    }
    if (!cand) cand = grid(lo);
    if (cand.length < 80) return null;
    var count = cand.length / 2, minX = W, maxX = 0, minY = Hh, maxY = 0, picked = [];
    for (var k = 0; k < N && k < count; k++) picked.push(Math.floor(k * count / Math.min(N, count)));   // drop extras evenly
    for (var q = 0; q < picked.length; q++) {
      var px = cand[picked[q] * 2], py = cand[picked[q] * 2 + 1];
      if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    picked.sort(function (a, b) { return cand[a * 2] - cand[b * 2]; }); // left→right sweep keeps identity ordering pleasant
    var bw = maxX - minX, bh = maxY - minY, sc = Math.min((ctx.ax * 1.5) / bw, (ctx.ay * 1.3) / bh), pts = new Float32Array(N * 2);
    for (var i = 0; i < N; i++) {
      var id = picked[i % picked.length];
      pts[i * 2] = (cand[id * 2] - (minX + bw / 2)) * sc;
      pts[i * 2 + 1] = (cand[id * 2 + 1] - (minY + bh / 2)) * sc;
    }
    textSpacing = hi * sc;   // grid spacing in layout units, so the renderer can size dots to fill the strokes
    textCache = { key: key, pts: pts };
    return pts;
  }

  var ORDER = ['sphere', 'trajectories', 'chamber', 'groups', 'network', 'opinions', 'wave', 'unified', 'text'];

  /* ---------- palette ---------- */
  var DEFAULT_PALETTE = ['#67E8F9', '#A5B4FC', '#C084FC', '#FB7185', '#FCD34D', '#5EEAD4'];
  function hexToRgb(h) {
    h = String(h).trim().replace('#', '');
    if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function paletteFromCSS(el) {
    if (typeof getComputedStyle === 'undefined') return DEFAULT_PALETTE.slice();
    var cs = getComputedStyle(el || document.documentElement), out = [];
    for (var i = 1; i <= 6; i++) out.push(cs.getPropertyValue('--particle-' + i).trim() || DEFAULT_PALETTE[i - 1]);
    return out;
  }

  /* ---------- default layout ---------- */
  function defaultLayout(w, h) {
    var wide = w >= 960;
    var availW = wide ? w * 0.5 : w * 0.92, availH = wide ? h * 0.8 : h * 0.5;
    var scale = Math.min(availW / 2.3, availH / 2.1);
    return {
      cx: wide ? w * 0.68 : w * 0.5, cy: wide ? h * 0.5 : h * 0.3,
      scale: scale, ax: availW / 2 / scale, ay: availH / 2 / scale
    };
  }

  /* ---------- renderer ---------- */
  function ParticleField(canvas, opts) {
    opts = opts || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layoutFn = opts.layout || defaultLayout;
    this.blend = opts.blend || 'lighter';
    this.sizeScale = opts.sizeScale || 1;
    this.duration = opts.duration || 1700;
    this.pointerEnabled = opts.pointer !== false;
    this.font = opts.font;
    this.reduced = !!opts.reducedMotion;
    this.paused = false;
    this.visible = true;
    this.running = false;
    this.onFormation = opts.onFormation || null;

    this.pos = new Float32Array(N * 3);
    this.from = new Float32Array(N * 3);
    this.tgt = new Float32Array(N * 3);
    this.alphaT = new Float32Array(N).fill(1);
    this.alphaCur = new Float32Array(N).fill(1);
    this.alphaFrom = new Float32Array(N).fill(1);
    this.start = new Float64Array(N);
    this.sx = new Float32Array(N); this.sy = new Float32Array(N); this.ss = new Float32Array(N);
    this.ox = new Float32Array(N); this.oy = new Float32Array(N);
    this.pointer = { x: -1e4, y: -1e4, active: false };
    this.clock = 0; this.last = 0; this.formationStart = 0; this.transitionEnd = 0;
    this.name = opts.formation || 'sphere';
    this.setPalette(opts.palette || DEFAULT_PALETTE);

    this._frame = this._frame.bind(this);
    this.resize();
    F[this.name].targets(this._ctx(), this.pos, this.alphaT);
    this.alphaCur.set(this.alphaT);
    this._bind();
  }

  ParticleField.prototype._ctx = function () {
    return { ax: this.layout.ax, ay: this.layout.ay, t: this.clock, ft: this.clock - this.formationStart, font: this.font };
  };

  ParticleField.prototype.setPalette = function (pal) {
    this.palette = pal.map(hexToRgb);
    this.fills = this.palette.map(function (c) {
      return [0.3, 0.6, 0.95].map(function (a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; });
    });
    if (this.layout && !this.running) this.draw();
  };

  ParticleField.prototype.resize = function () {
    var r = this.canvas.getBoundingClientRect();
    var w = Math.max(1, r.width), h = Math.max(1, r.height);
    var mobile = Math.min(w, h) < 700;
    var dpr = Math.min(root.devicePixelRatio || 1, mobile ? 1.5 : 2);   // cap pixel density
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    this.layout = this.layoutFn(w, h);
    this.dotScale = clamp(Math.min(w, h) / 820, 0.65, 1.15) * this.sizeScale;
    if (!this.running) this.draw(true);
  };

  ParticleField.prototype.setFormation = function (name, o) {
    if (!F[name]) return;
    o = o || {};
    if (name === this.name && !o.force) return;
    this.name = name;
    this.from.set(this.pos);
    this.alphaFrom.set(this.alphaCur);
    this.formationStart = this.clock;
    var now = this.clock * 1000, spread = this.duration * 0.45;
    for (var i = 0; i < N; i++) this.start[i] = now + identity.delay[i] * spread;
    this.transitionEnd = now + spread + this.duration;
    if (this.onFormation) this.onFormation(name);
    if (this.reduced || o.instant) this._snap();
    else this._kick();
  };

  // Reduced motion: jump straight to a calm, settled frame of the formation.
  ParticleField.prototype._snap = function () {
    var ctx = this._ctx(); ctx.ft = 60;
    F[this.name].targets(ctx, this.tgt, this.alphaT);
    if (this.name === 'trajectories') this.alphaT.fill(0.85);
    this.pos.set(this.tgt); this.alphaCur.set(this.alphaT);
    for (var i = 0; i < N; i++) this.start[i] = -1e9;
    this.ox.fill(0); this.oy.fill(0);
    this.draw();
  };

  ParticleField.prototype.setReducedMotion = function (v) {
    this.reduced = !!v;
    if (v) { this._stop(); this._snap(); } else this._kick();
  };
  ParticleField.prototype.setPaused = function (v) {
    this.paused = !!v;
    if (v) this._stop(); else this._kick();
  };

  ParticleField.prototype._kick = function () {
    if (this.running || this.reduced || this.paused || !this.visible) return;
    this.running = true; this.last = 0;
    this.raf = root.requestAnimationFrame(this._frame);
  };
  ParticleField.prototype._stop = function () {
    this.running = false;
    if (this.raf) root.cancelAnimationFrame(this.raf);
  };

  ParticleField.prototype._frame = function (ts) {
    if (!this.running) return;
    var dt = this.last ? Math.min(0.05, (ts - this.last) / 1000) : 0.016;
    this.last = ts; this.clock += dt;
    this.step();
    this.draw();
    this.raf = root.requestAnimationFrame(this._frame);
  };

  ParticleField.prototype.step = function () {
    var f = F[this.name], ctx = this._ctx(), now = this.clock * 1000, D = this.duration;
    if (f.alpha) f.targets(ctx, this.tgt, this.alphaT);
    else { f.targets(ctx, this.tgt); if (this.alphaT[0] !== 1 || this.alphaT[N - 1] !== 1) this.alphaT.fill(1); }
    var pos = this.pos, from = this.from, tgt = this.tgt, inTransition = now < this.transitionEnd;
    for (var i = 0; i < N; i++) {
      var i3 = i * 3;
      if (!inTransition) {
        pos[i3] = tgt[i3]; pos[i3 + 1] = tgt[i3 + 1]; pos[i3 + 2] = tgt[i3 + 2];
        this.alphaCur[i] = this.alphaT[i];
        continue;
      }
      var p = clamp((now - this.start[i]) / D, 0, 1), e = easeInOutCubic(p);
      var dx = tgt[i3] - from[i3], dy = tgt[i3 + 1] - from[i3 + 1];
      var bow = Math.sin(Math.PI * e) * identity.arc[i] * 0.22;      // each particle takes its own curved path
      pos[i3] = from[i3] + dx * e - dy * bow;
      pos[i3 + 1] = from[i3 + 1] + dy * e + dx * bow;
      pos[i3 + 2] = from[i3 + 2] + (tgt[i3 + 2] - from[i3 + 2]) * e + Math.sin(Math.PI * e) * identity.arc[i] * 0.3;
      this.alphaCur[i] = this.alphaFrom[i] + (this.alphaT[i] - this.alphaFrom[i]) * e;
    }
  };

  ParticleField.prototype.draw = function (recompute) {
    if (recompute && !this.running) {
      var ctx0 = this._ctx(); if (this.reduced) ctx0.ft = 60;
      F[this.name].targets(ctx0, this.tgt, this.alphaT);
      if (this.reduced || this.clock * 1000 >= this.transitionEnd) { this.pos.set(this.tgt); this.alphaCur.set(this.alphaT); }
    }
    var g = this.ctx, L = this.layout, dpr = this.dpr, pos = this.pos;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    var persp = 3.4, px = this.pointer.x, py = this.pointer.y, R = 90, R2 = R * R;
    var usePointer = this.pointerEnabled && this.pointer.active && !this.reduced;
    for (var i = 0; i < N; i++) {
      var z = pos[i * 3 + 2], s = persp / (persp - z);
      var x = L.cx + pos[i * 3] * L.scale * s, y = L.cy + pos[i * 3 + 1] * L.scale * s;
      if (usePointer) {
        var ddx = x - px, ddy = y - py, d2 = ddx * ddx + ddy * ddy, tx = 0, ty = 0;
        if (d2 < R2 && d2 > 0.01) { var d = Math.sqrt(d2), k = Math.pow(1 - d / R, 2) * 16; tx = (ddx / d) * k; ty = (ddy / d) * k; }
        this.ox[i] += (tx - this.ox[i]) * 0.14; this.oy[i] += (ty - this.oy[i]) * 0.14;
      } else if (this.ox[i] !== 0) { this.ox[i] *= 0.9; this.oy[i] *= 0.9; if (Math.abs(this.ox[i]) < 0.01) { this.ox[i] = 0; this.oy[i] = 0; } }
      this.sx[i] = x + this.ox[i]; this.sy[i] = y + this.oy[i]; this.ss[i] = s;
    }
    g.globalCompositeOperation = this.blend;
    this._renderEdges(g);
    this._render(g);
    g.globalCompositeOperation = 'source-over';
  };

  // Network edges, fading in once particles have arrived.
  ParticleField.prototype._renderEdges = function (g) {
    var f = F[this.name];
    if (!f.edges) return;
    var now = this.clock * 1000, w = this.reduced ? 1 : clamp(1 - (this.transitionEnd - now) / (this.duration * 0.6), 0, 1);
    if (w <= 0) return;
    var E = f.getEdges(this._ctx()), c = this.palette[1];
    g.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (0.16 * w).toFixed(3) + ')';
    g.lineWidth = 0.7;
    g.beginPath();
    for (var e = 0; e < E.length; e += 2) { g.moveTo(this.sx[E[e]], this.sy[E[e]]); g.lineTo(this.sx[E[e + 1]], this.sy[E[e + 1]]); }
    g.stroke();
  };

  // Dots, batched by colour × depth bucket. Subclasses (e.g. honeycomb.js) override this.
  ParticleField.prototype._render = function (g) {
    var f = F[this.name], base = 1.5 * this.dotScale * (f.dot || 1);
    var sp = f.uniform && f.spacing ? f.spacing() * this.layout.scale : 0;   // lettering: dots sized to the grid
    for (var col = 0; col < 6; col++) for (var b = 0; b < 3; b++) {
      g.fillStyle = this.fills[col][b];
      g.beginPath();
      for (var j = 0; j < N; j++) {
        if (identity.colour[j] !== col) continue;
        var depth = (this.ss[j] - 0.77) / 0.43 * this.alphaCur[j];        // ~0..1
        var bucket = depth < 0.32 ? 0 : depth < 0.5 ? 1 : 2;
        if (bucket !== b || this.alphaCur[j] < 0.03) continue;
        var r = sp ? sp * 0.42 : base * identity.size[j] * (0.55 + 0.6 * this.ss[j]);
        g.moveTo(this.sx[j] + r, this.sy[j]);
        g.arc(this.sx[j], this.sy[j], r, 0, TAU);
      }
      g.fill();
    }
  };

  ParticleField.prototype._bind = function () {
    var self = this;
    this._onPointer = function (e) {
      if (e.pointerType === 'touch') return;          // never fight touch scrolling
      var r = self.canvas.getBoundingClientRect();
      self.pointer.x = e.clientX - r.left; self.pointer.y = e.clientY - r.top;
      self.pointer.active = self.pointer.x >= 0 && self.pointer.y >= 0 && self.pointer.x <= r.width && self.pointer.y <= r.height;
    };
    this._onLeave = function () { self.pointer.active = false; };
    this._onVis = function () {
      self.docHidden = document.hidden;
      self.visible = !document.hidden && self.inView !== false;
      if (self.visible) self._kick(); else self._stop();
    };
    if (this.pointerEnabled) {
      root.addEventListener('pointermove', this._onPointer, { passive: true });
      document.addEventListener('pointerleave', this._onLeave);
    }
    document.addEventListener('visibilitychange', this._onVis);
    if ('IntersectionObserver' in root) {
      this._io = new IntersectionObserver(function (en) {
        self.inView = en[0].isIntersecting;
        self.visible = self.inView && !document.hidden;
        if (self.visible) self._kick(); else self._stop();
      });
      this._io.observe(this.canvas);
    }
    if ('ResizeObserver' in root) {
      var pending = 0;
      this._ro = new ResizeObserver(function () {
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(function () { self.resize(); });
      });
      this._ro.observe(this.canvas);
    } else root.addEventListener('resize', function () { self.resize(); });
  };

  ParticleField.prototype.destroy = function () {
    this._stop();
    root.removeEventListener('pointermove', this._onPointer);
    document.removeEventListener('visibilitychange', this._onVis);
    if (this._io) this._io.disconnect();
    if (this._ro) this._ro.disconnect();
  };

  /* ---------- static SVG export (browser + Node) ---------- */
  function formationToSVG(name, o) {
    o = o || {};
    var W = o.width || 1200, H = o.height || 800, pal = (o.palette || DEFAULT_PALETTE).map(hexToRgb);
    var bg = o.background === undefined ? '#080E1C' : o.background;
    var scale = Math.min(W / 2.5, H / 2.3), ctx = { ax: (W / 2) / scale * 0.92, ay: (H / 2) / scale * 0.9, t: o.t || 2.2, ft: 60 };
    var pts = new Float32Array(N * 3), al = new Float32Array(N).fill(1);
    (F[name] || F.sphere).targets(ctx, pts, al);
    if (name === 'trajectories') for (var a = 0; a < N; a++) al[a] = Math.max(al[a], 0.25);
    var proj = [], i;
    for (i = 0; i < N; i++) {
      var s = 3.4 / (3.4 - pts[i * 3 + 2]);
      proj.push([W / 2 + pts[i * 3] * scale * s, H / 2 + pts[i * 3 + 1] * scale * s, s, i]);
    }
    proj.sort(function (p, q) { return p[2] - q[2]; });
    var out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-labelledby="t">',
      '<title id="t">' + (o.title || ('Illustrative formation: ' + (F[name] ? F[name].label : name) + ' — 1,000 particles, not real participant data')) + '</title>'];
    if (bg) out.push('<rect width="100%" height="100%" fill="' + bg + '"/>');
    if (F[name] && F[name].edges) {
      var E = F[name].getEdges(ctx), byIdx = {}, c1 = pal[1], d = '';
      for (i = 0; i < proj.length; i++) byIdx[proj[i][3]] = proj[i];
      for (var e = 0; e < E.length; e += 2) { var A = byIdx[E[e]], B = byIdx[E[e + 1]]; d += 'M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + 'L' + B[0].toFixed(1) + ' ' + B[1].toFixed(1); }
      out.push('<path d="' + d + '" stroke="rgb(' + c1.join(',') + ')" stroke-opacity=".2" stroke-width="1" fill="none"/>');
    }
    var dot = 2.1 * Math.min(W, H) / 800;
    for (i = 0; i < proj.length; i++) {
      var p = proj[i], id = p[3], c = pal[identity.colour[id]];
      var op = clamp((0.35 + 0.65 * (p[2] - 0.77) / 0.43) * al[id], 0.08, 1);
      out.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (dot * identity.size[id] * (0.55 + 0.6 * p[2])).toFixed(2) +
        '" fill="rgb(' + c.join(',') + ')" fill-opacity="' + op.toFixed(2) + '"/>');
    }
    out.push('</svg>');
    return out.join('');
  }

  var api = {
    COUNT: N, ORDER: ORDER, formations: F, identity: identity, hash: hash, clamp: clamp, smoothstep: smoothstep, hexToRgb: hexToRgb,
    ParticleField: ParticleField, formationToSVG: formationToSVG,
    clearTextCache: function () { textCache = null; },
    paletteFromCSS: paletteFromCSS, DEFAULT_PALETTE: DEFAULT_PALETTE, defaultLayout: defaultLayout
  };
  root.HSTP = Object.assign(root.HSTP || {}, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
