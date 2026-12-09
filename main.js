/*!
 * Humanity Sets the Pace — page behaviour
 * Central brand configuration, scroll-driven formations, controls, fallbacks.
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
   * BRAND CONFIGURATION — the one place to switch logo, palette, type.
   * logo:    'A'–'G' (see brand-lab.html). No logo has been selected;
   *          'E' is a placeholder default only.
   * palette: 'planetary' | 'dawn' | 'aurora' | 'signal'
   * type:    'grotesk' | 'noto' | 'inter' | 'plex'
   * For previews, the brand lab passes ?logo=C&palette=dawn&type=noto
   * ------------------------------------------------------------------ */
  var CONFIG = window.HSTP_CONFIG || { logo: 'E', palette: 'planetary', type: 'grotesk' };

  var doc = document.documentElement;
  var params = new URLSearchParams(location.search);
  ['logo', 'palette', 'type'].forEach(function (k) {
    var v = params.get(k);
    if (v && /^[a-z]{1,12}$/i.test(v)) CONFIG[k] = v;
  });
  if (CONFIG.palette && CONFIG.palette !== 'planetary') doc.setAttribute('data-palette', CONFIG.palette);
  if (CONFIG.type && CONFIG.type !== 'grotesk') doc.setAttribute('data-type', CONFIG.type);

  /* ---------- logo ---------- */
  var L = window.HSTPLogos;
  if (L && L.MARKS[CONFIG.logo]) {
    document.querySelectorAll('[data-logo-slot]').forEach(function (el) {
      el.innerHTML = L.render(CONFIG.logo, el.getAttribute('data-logo-layout') || 'horizontal', el.getAttribute('data-logo-scheme') || 'dark');
      var svg = el.querySelector('svg'); if (svg) svg.setAttribute('aria-hidden', 'true');
    });
    var fav = document.getElementById('favicon');
    if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(L.render(CONFIG.logo, 'favicon', 'dark'));
  }

  /* ---------- header ---------- */
  var header = document.querySelector('.site-header');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var toggle = document.querySelector('.nav-toggle'), nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var setNav = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      toggle.textContent = open ? 'Close' : 'Menu';
    };
    toggle.addEventListener('click', function () { setNav(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setNav(false); toggle.focus(); } });
  }

  /* ---------- particle field ---------- */
  var canvas = document.getElementById('field');
  var fallback = document.querySelector('.stage__fallback');
  var steps = [].slice.call(document.querySelectorAll('.step[data-formation]'));
  var controls = document.getElementById('stage-controls');
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var userPaused = false, manual = null, field = null, current = 'sphere';

  var canvasOK = !!(canvas && canvas.getContext && canvas.getContext('2d') && window.HSTP);
  if (canvasOK) {
    try {
      doc.classList.add('canvas-ok');
      field = new HSTP.ParticleField(canvas, {
        palette: HSTP.paletteFromCSS(),
        reducedMotion: mq.matches,
        font: getComputedStyle(doc).getPropertyValue('--font-display')
      });
    } catch (err) {
      doc.classList.remove('canvas-ok'); field = null; canvasOK = false;
      if (window.console) console.warn('[HSTP] particle field unavailable; showing static fallback.', err);
    }
  }
  if (!mq.matches) doc.classList.add('motion-ok');

  function show(name) {
    current = name;
    if (field) field.setFormation(name);
    else if (fallback) fallback.src = 'assets/illustrations/' + name + '.svg';   // static fallback per formation
    markMenu();
  }

  // Re-sample the lettering once web fonts are ready.
  if (document.fonts && document.fonts.ready && field) {
    document.fonts.ready.then(function () { if (HSTP.clearTextCache) HSTP.clearTextCache(); if (current === 'text') field.setFormation('text', { force: true }); });
  }

  /* Scroll-driven scenes: whichever step crosses the middle band is active. */
  if ('IntersectionObserver' in window && steps.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        steps.forEach(function (s) { s.classList.toggle('is-active', s === en.target); });
        manual = null;
        show(en.target.getAttribute('data-formation'));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });

    var story = document.querySelector('.story');
    new IntersectionObserver(function (en) {
      controls.classList.toggle('is-visible', en[0].isIntersecting && en[0].intersectionRatio > 0.02);
    }, { threshold: [0, 0.02, 0.2] }).observe(story);
  } else steps.forEach(function (s) { s.classList.add('is-active'); });

  /* ---------- controls ---------- */
  var motionBtn = document.getElementById('motion-toggle');
  var menuBtn = document.getElementById('formation-toggle');
  var menu = document.getElementById('formation-menu');
  var list = document.getElementById('formation-list');

  function syncMotion() {
    var reduced = mq.matches;
    motionBtn.hidden = !field;
    motionBtn.setAttribute('aria-pressed', String(userPaused));
    motionBtn.textContent = reduced ? 'Motion reduced' : userPaused ? 'Play motion' : 'Pause motion';
    motionBtn.disabled = reduced;
    if (field) { field.setReducedMotion(reduced); if (!reduced) field.setPaused(userPaused); }
    doc.classList.toggle('motion-ok', !reduced);
  }
  motionBtn.addEventListener('click', function () { userPaused = !userPaused; syncMotion(); });
  if (mq.addEventListener) mq.addEventListener('change', syncMotion); else if (mq.addListener) mq.addListener(syncMotion);
  syncMotion();

  if (window.HSTP && list) {
    HSTP.ORDER.forEach(function (name) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.textContent = HSTP.formations[name].label; b.dataset.name = name;
      b.addEventListener('click', function () { manual = name; show(name); });
      li.appendChild(b); list.appendChild(li);
    });
  }
  function markMenu() {
    if (!list) return;
    list.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.name === current)); });
  }
  function setMenu(open) { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); }
  menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('#stage-controls')) setMenu(false); });

  // Expose for debugging and the brand lab.
  window.HSTP_PAGE = { config: CONFIG, field: field, show: show };
})();
