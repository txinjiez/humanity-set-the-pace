/*!
 * Humanity Sets the Pace — brand lab
 * Compare logo candidates, palettes, type pairings and particle formations.
 * Nothing is stored: settings live in the URL of the "Preview homepage" link.
 */
(function () {
  'use strict';
  var L = window.HSTPLogos, P = window.HSTP, doc = document.documentElement;
  var state = { logo: 'A', palette: 'planetary', type: 'grotesk' };
  var params = new URLSearchParams(location.search);
  if (L.MARKS[params.get('logo')]) state.logo = params.get('logo');

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function dataURL(svg) { return 'data:image/svg+xml,' + encodeURIComponent(svg); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- global selectors ---------- */
  var selLogo = $('sel-logo');
  L.IDS.forEach(function (id) { var o = el('option'); o.value = id; o.textContent = id + ' — ' + L.MARKS[id].name; selLogo.appendChild(o); });
  function applyGlobals() {
    if (state.palette === 'planetary') doc.removeAttribute('data-palette'); else doc.setAttribute('data-palette', state.palette);
    if (state.type === 'grotesk') doc.removeAttribute('data-type'); else doc.setAttribute('data-type', state.type);
    $('sel-palette').value = state.palette; $('sel-type').value = state.type; selLogo.value = state.logo;
    $('preview-link').href = 'index.html?logo=' + state.logo + '&palette=' + state.palette + '&type=' + state.type;
    if (field) { field.setPalette(P.paletteFromCSS()); field.font = getComputedStyle(doc).getPropertyValue('--font-display'); P.clearTextCache(); }
    renderContrast(); markPalettes();
  }
  $('sel-palette').addEventListener('change', function (e) { state.palette = e.target.value; applyGlobals(); });
  $('sel-type').addEventListener('change', function (e) { state.type = e.target.value; applyGlobals(); renderDetail(); });
  selLogo.addEventListener('change', function (e) { selectLogo(e.target.value); });

  /* ---------- logos ---------- */
  var grid = $('logo-grid');
  L.IDS.forEach(function (id) {
    var m = L.MARKS[id], b = el('button', 'logo-card');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.id = id;
    b.innerHTML =
      '<span class="logo-card__tiles"><span class="tile tile--dark">' + L.render(id, 'mark', 'dark') + '</span><span class="tile tile--light">' + L.render(id, 'mark', 'light') + '</span></span>' +
      '<span class="logo-card__name"><span class="mono">' + id + '</span> ' + esc(m.name) + '</span>' +
      '<span class="logo-card__fav"><img src="' + dataURL(L.render(id, 'favicon', 'dark')) + '" width="16" height="16" alt=""><img src="' + dataURL(L.render(id, 'favicon', 'dark')) + '" width="32" height="32" alt=""><span class="mono">16 / 32 px</span></span>';
    b.querySelectorAll('svg').forEach(function (s) { s.setAttribute('aria-hidden', 'true'); });
    b.addEventListener('click', function () { selectLogo(id); });
    b.addEventListener('keydown', function (e) {
      var i = L.IDS.indexOf(id), n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = L.IDS[(i + 1) % L.IDS.length];
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = L.IDS[(i - 1 + L.IDS.length) % L.IDS.length];
      if (n) { e.preventDefault(); selectLogo(n); grid.querySelector('[data-id="' + n + '"]').focus(); }
    });
    grid.appendChild(b);
  });

  function selectLogo(id) {
    state.logo = id;
    grid.querySelectorAll('.logo-card').forEach(function (c) {
      var on = c.dataset.id === id;
      c.setAttribute('aria-checked', String(on)); c.tabIndex = on ? 0 : -1;
    });
    applyGlobals(); renderDetail();
  }

  function renderDetail() {
    var id = state.logo, m = L.MARKS[id], k = id.toLowerCase();
    var font = getComputedStyle(doc).getPropertyValue('--font-display').trim();
    var opt = { font: font };
    function tile(layout, scheme, label) {
      var svg = L.render(id, layout, scheme, opt);
      return '<figure class="variant variant--' + scheme + ' variant--' + layout + '"><div class="variant__art">' + svg + '</div>' +
        '<figcaption>' + label + ' · <a href="assets/logos/' + k + '-' + layout + '-' + scheme + '.svg" download>SVG</a></figcaption></figure>';
    }
    var fav = L.render(id, 'favicon', 'dark'), favLight = L.render(id, 'favicon', 'light');
    var sizes = [16, 24, 32, 48, 64].map(function (s) { return '<span><img src="' + dataURL(fav) + '" width="' + s + '" height="' + s + '" alt=""><small>' + s + '</small></span>'; }).join('');
    var sizesL = [16, 32, 64].map(function (s) { return '<span><img src="' + dataURL(favLight) + '" width="' + s + '" height="' + s + '" alt=""><small>' + s + '</small></span>'; }).join('');

    var d = $('logo-detail');
    d.innerHTML =
      '<header class="logo-detail__head"><div><p class="eyebrow">Concept ' + id + '</p><h3>' + esc(m.name) + '</h3></div>' +
      '<p class="logo-detail__sym">' + esc(m.symbolism) + '</p>' +
      '<a class="btn btn--ink" href="index.html?logo=' + id + '&palette=' + state.palette + '&type=' + state.type + '">See it on the homepage</a></header>' +
      '<h4 class="lab-h4">Primary mark</h4><div class="variants variants--4">' +
        tile('mark', 'dark', 'Dark') + tile('mark', 'light', 'Light') + tile('mark', 'mono-dark', 'Mono, dark') + tile('mark', 'mono-light', 'Mono, light') + '</div>' +
      '<h4 class="lab-h4">Horizontal wordmark</h4><div class="variants variants--2">' +
        tile('horizontal', 'dark', 'Dark') + tile('horizontal', 'light', 'Light') + tile('horizontal', 'mono-dark', 'Mono, dark') + tile('horizontal', 'mono-light', 'Mono, light') + '</div>' +
      '<h4 class="lab-h4">Stacked wordmark</h4><div class="variants variants--4">' +
        tile('stacked', 'dark', 'Dark') + tile('stacked', 'light', 'Light') + tile('stacked', 'mono-dark', 'Mono, dark') + tile('stacked', 'mono-light', 'Mono, light') + '</div>' +
      '<h4 class="lab-h4">Small-scale tests</h4>' +
      '<div class="fav-tests">' +
        '<div class="browser-tab" aria-hidden="true"><span class="browser-tab__item"><img src="' + dataURL(fav) + '" width="16" height="16" alt=""> Humanity Sets the Pace</span><span class="browser-tab__item is-dim">New tab</span></div>' +
        '<div class="fav-row fav-row--dark">' + sizes + '</div>' +
        '<div class="fav-row fav-row--light">' + sizesL + '</div>' +
        '<div class="fav-row fav-row--light"><span>' + L.render(id, 'mark', 'mono-light', { small: true }) + '<small>mono 24</small></span><span class="big">' + L.render(id, 'mark', 'mono-light', { small: true }) + '<small>mono 48</small></span></div>' +
      '</div>' +
      '<p class="lab-small">Favicons use a simplified version of the mark, drawn for 16–32 px. Files: <code>assets/logos/' + k + '-favicon.svg</code>, <code>' + k + '-mark-small-dark.svg</code>.</p>';
    d.querySelectorAll('svg').forEach(function (s) { s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); });
  }

  /* ---------- palettes ---------- */
  var PALS = [
    { id: 'planetary', name: 'Planetary', note: 'The initial palette: full spectrum on midnight. Reads as many different people.' },
    { id: 'dawn', name: 'Dawn', note: 'Warmer and more hopeful, on aubergine. Less “tech”, more human.' },
    { id: 'aurora', name: 'Aurora', note: 'Cool and calm. Mint and cyan on deep teal, with a sense of the planet.' },
    { id: 'signal', name: 'Signal', note: 'Restrained. Mostly off-white particles with three accents. The most editorial.' }
  ];
  function readPal(id) {
    var probe = el('div'); probe.setAttribute('data-palette', id); probe.style.display = 'none'; document.body.appendChild(probe);
    var cs = getComputedStyle(probe), out = { ground: cs.getPropertyValue('--c-midnight').trim(), particles: [] };
    for (var i = 1; i <= 6; i++) out.particles.push(cs.getPropertyValue('--particle-' + i).trim());
    probe.remove(); return out;
  }
  var palGrid = $('palette-grid');
  PALS.forEach(function (p) {
    var v = readPal(p.id), b = el('button', 'palette-card'); b.type = 'button'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    var svg = P.formationToSVG('sphere', { width: 360, height: 220, palette: v.particles, background: v.ground, title: p.name + ' palette preview' });
    b.innerHTML = '<span class="palette-card__art">' + svg + '</span><span class="palette-card__sw">' +
      [v.ground].concat(v.particles).map(function (c) { return '<i style="background:' + c + '" title="' + c + '"></i>'; }).join('') +
      '</span><b>' + p.name + '</b><span class="palette-card__note">' + p.note + '</span><code>' + v.particles.join(' ') + '</code>';
    b.querySelector('svg').setAttribute('aria-hidden', 'true');
    b.addEventListener('click', function () { state.palette = p.id; applyGlobals(); });
    palGrid.appendChild(b);
  });
  function markPalettes() { palGrid.querySelectorAll('.palette-card').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.id === state.palette)); }); }

  function lum(hex) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1');
    var c = [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function renderContrast() {
    var cs = getComputedStyle(doc), v = function (n) { return cs.getPropertyValue(n).trim(); };
    var ground = v('--c-midnight'), off = '#F7F5EE';
    var pairs = [
      ['Off-white text on dark ground', off, ground, 4.5],
      ['Muted text on dark ground', v('--text-on-dark-muted'), ground, 4.5],
      ['Accent link on dark ground', v('--accent-on-dark'), ground, 4.5],
      ['Midnight text on off-white', '#080E1C', off, 4.5],
      ['Muted text on off-white', v('--text-on-light-muted'), off, 4.5],
      ['Link on off-white', v('--accent-on-light'), off, 4.5],
      ['“Proposed” tag on off-white', v('--tag-proposed'), off, 4.5],
      ['“Campaign” tag on off-white', v('--tag-campaign'), off, 4.5],
      ['“Exists” tag on off-white', v('--tag-exists'), off, 4.5],
      ['“Not yet specified” tag on off-white', v('--tag-open'), off, 4.5]
    ];
    for (var i = 1; i <= 6; i++) pairs.push(['Particle ' + i + ' on dark ground (graphic)', v('--particle-' + i), ground, 3]);
    var tb = $('contrast-table').querySelector('tbody');
    tb.innerHTML = pairs.map(function (p) {
      var r = ratio(p[1], p[2]), ok = r >= p[3];
      return '<tr><td>' + p[0] + '</td><td><span class="contrast-sample" style="color:' + p[1] + ';background:' + p[2] + '">Aa Humanity</span></td><td class="mono">' + r.toFixed(2) + ':1</td><td>' +
        (ok ? '<span class="tag tag--exists">Pass ' + (p[3] === 3 ? '3:1' : 'AA') + '</span>' : '<span class="tag tag--open">Below ' + p[3] + ':1</span>') + '</td></tr>';
    }).join('');
  }

  /* ---------- type ---------- */
  var TYPES = [
    { id: 'grotesk', name: 'Space Grotesk + Inter', d: 'Space Grotesk', b: 'Inter', note: 'Default. A distinctive, slightly technical display face paired with a highly legible body face.' },
    { id: 'noto', name: 'Space Grotesk + Noto Sans', d: 'Space Grotesk', b: 'Noto Sans', note: 'Body set in Noto, which can extend to most of the world’s scripts. The strongest option for global reach.' },
    { id: 'inter', name: 'Inter only', d: 'Inter', b: 'Inter', note: 'One family throughout. Quiet, neutral and institutional.' },
    { id: 'plex', name: 'IBM Plex Mono + Inter', d: 'IBM Plex Mono', b: 'Inter', note: 'Monospaced headlines give a “protocol” feel. Suits concept G but is less warm.' }
  ];
  var tg = $('type-grid');
  TYPES.forEach(function (t) {
    var c = el('button', 'type-card'); c.type = 'button'; c.dataset.id = t.id;
    c.innerHTML = '<span class="type-card__d" style="font-family:\'' + t.d + '\'">Humanity Sets the Pace.</span>' +
      '<span class="type-card__b" style="font-family:\'' + t.b + '\'">The people who will live with frontier AI deserve a voice in its future. A standing assembly of 1,000 people chosen by lot.</span>' +
      '<span class="type-card__meta"><b>' + t.name + '</b> · ' + t.note + '</span><span class="type-card__mono">IBM Plex Mono · 03 · PROPOSED · 1,000 SEATS</span>';
    c.addEventListener('click', function () { state.type = t.id; applyGlobals(); renderDetail(); });
    tg.appendChild(c);
  });

  /* ---------- formations ---------- */
  var MEANING = {
    sphere: 'Scene 1 · Humanity: everyone on one planet.',
    trajectories: 'Scene 2 · The problem: independent trajectories, each accelerating on its own heading. Conceptual, not data.',
    chamber: 'Scene 3 · The proposal: 1,000 seats in a deliberative chamber, filled with a mix of people rather than blocs.',
    groups: 'Scene 4 · How it would work: 100 small groups of 10, each mixing members from everywhere.',
    network: 'Scene 4 · Decentralised network: groups connect to each other with no single centre.',
    opinions: 'Scene 5 · Collective intelligence: distinct viewpoints persist while common ground grows between them.',
    wave: 'Scene 5 · A shared pace: 20 independent lines gradually fall into step.',
    unified: 'Scene 6 · Unified collective: concentric rings, each turning its own way, forming one whole.',
    text: 'Scene 6 · The words: every particle takes a place in the name.'
  };
  var canvas = $('lab-field'), field = null, cycle = null;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (canvas.getContext && canvas.getContext('2d')) {
    field = new P.ParticleField(canvas, {
      palette: P.paletteFromCSS(), reducedMotion: mq.matches, duration: 1500,
      font: getComputedStyle(doc).getPropertyValue('--font-display'),
      layout: function (w, h) { var s = Math.min(w / 2.5, h / 2.25); return { cx: w / 2, cy: h / 2, scale: s, ax: w / 2 / s * 0.94, ay: h / 2 / s * 0.92 }; }
    });
  }
  var fb = $('formation-buttons');
  P.ORDER.forEach(function (name) {
    var b = el('button', 'ctrl'); b.type = 'button'; b.dataset.name = name; b.textContent = P.formations[name].label;
    b.addEventListener('click', function () { stopCycle(); setForm(name); });
    fb.appendChild(b);
  });
  var currentForm = 'sphere';
  function setForm(name) {
    currentForm = name;
    if (field) field.setFormation(name);
    fb.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.name === name)); });
    $('formation-meaning').textContent = MEANING[name];
  }
  function stopCycle() { if (cycle) { clearInterval(cycle); cycle = null; } $('lab-cycle').setAttribute('aria-pressed', 'false'); }
  $('lab-cycle').addEventListener('click', function () {
    if (cycle) return stopCycle();
    this.setAttribute('aria-pressed', 'true');
    cycle = setInterval(function () { setForm(P.ORDER[(P.ORDER.indexOf(currentForm) + 1) % P.ORDER.length]); }, 4200);
  });
  var paused = false;
  $('lab-pause').addEventListener('click', function () {
    paused = !paused; this.setAttribute('aria-pressed', String(paused)); this.textContent = paused ? 'Play motion' : 'Pause motion';
    if (field) field.setPaused(paused);
  });
  if (mq.matches) { $('lab-pause').disabled = true; $('lab-pause').textContent = 'Motion reduced'; }
  $('lab-export').addEventListener('click', function () {
    var svg = P.formationToSVG(currentForm, { width: 1600, height: 1000, palette: P.paletteFromCSS(), background: getComputedStyle(doc).getPropertyValue('--c-midnight').trim() });
    var a = el('a'); a.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); a.download = 'hstp-formation-' + currentForm + '.svg';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  $('static-links').innerHTML = P.ORDER.map(function (n) { return '<a href="assets/illustrations/' + n + '.svg">' + n + '</a>'; }).join(' · ');

  /* ---------- init ---------- */
  selectLogo(state.logo);
  setForm('sphere');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { P.clearTextCache(); renderDetail(); });
})();
