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
    if (fav) fav.href = 'data:image/svg+xml,' + encodeURIComponent(L.render(CONFIG.logo, 'tab', 'dark'));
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

  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var FieldClass = window.HSTP ? (HSTP.FieldClass || HSTP.ParticleField) : null;
  if (!mq.matches) doc.classList.add('motion-ok');

  /* ---------- dawn: the sky brightens as the story moves toward its close ---------- */
  function setDawn(v) { if (v != null && v !== '') doc.style.setProperty('--dawn', v); }

  /* ---------- story (homepages) ---------- */
  var canvas = document.getElementById('field');
  var steps = [].slice.call(document.querySelectorAll('.step[data-formation]'));
  var field = null, current = null;
  if (canvas && steps.length) initStory();

  function initStory() {
    var fallback = document.querySelector('.stage__fallback');
    var controls = document.getElementById('stage-controls') || document.getElementById('floating-cta');
    var userPaused = false;
    current = steps[0].getAttribute('data-formation');
    setDawn(steps[0].getAttribute('data-dawn'));

    if (FieldClass && canvas.getContext && canvas.getContext('2d')) {
      try {
        doc.classList.add('canvas-ok');
        field = new FieldClass(canvas, {
          palette: HSTP.paletteFromCSS(),
          reducedMotion: mq.matches,
          formation: current,                                  // start already assembled (the globe spins in)
          font: getComputedStyle(doc).getPropertyValue('--font-display'),
          handle: document.querySelector('.stage .globe-handle')   // draggable globe (no visible hint text)
        });
      } catch (err) {
        doc.classList.remove('canvas-ok'); field = null;
        if (window.console) console.warn('[HSTP] particle field unavailable; showing static fallback.', err);
      }
    }

    var spinBtn = document.getElementById('spin-globe');
    function show(name) {
      current = name;
      if (field) field.setFormation(name);
      else if (fallback) fallback.src = 'assets/illustrations/' + name + '.svg';   // static fallback per formation
      if (spinBtn) spinBtn.hidden = !(field && HSTP.formations[name] && HSTP.formations[name].surface);
      markMenu();
    }
    if (spinBtn) {
      spinBtn.hidden = !(field && field.globeActive && field.globeActive());
      spinBtn.addEventListener('click', function () { field.spinGlobe(); });
    }

    // Re-sample the lettering once web fonts are ready.
    if (document.fonts && document.fonts.ready && field) {
      document.fonts.ready.then(function () { if (HSTP.clearTextCache) HSTP.clearTextCache(); if (current === 'text') field.setFormation('text', { force: true }); });
    }

    /* Scroll-driven scenes: whichever step crosses the middle band is active. */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          steps.forEach(function (st) { st.classList.toggle('is-active', st === en.target); });
          if (controls) controls.classList.toggle('on-hero', en.target.classList.contains('step--hero'));
          setDawn(en.target.getAttribute('data-dawn'));
          show(en.target.getAttribute('data-formation'));
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (st) { io.observe(st); });
      var story = document.querySelector('.story');
      if (controls && story) new IntersectionObserver(function (en) {
        controls.classList.toggle('is-visible', en[0].isIntersecting && en[0].intersectionRatio > 0.02);
      }, { threshold: [0, 0.02, 0.2] }).observe(story);
    } else steps.forEach(function (st) { st.classList.add('is-active'); });

    /* controls */
    var motionBtn = document.getElementById('motion-toggle');
    var menuBtn = document.getElementById('formation-toggle');
    var menu = document.getElementById('formation-menu');
    var list = document.getElementById('formation-list');
    function syncMotion() {
      var reduced = mq.matches;
      if (motionBtn && motionBtn.classList.contains('ctrl--icon')) {
        // Compact icon button: hidden when nothing moves (reduced motion).
        var label = userPaused ? 'Play motion' : 'Pause motion';
        motionBtn.hidden = !field || reduced;
        motionBtn.setAttribute('aria-pressed', String(userPaused));
        motionBtn.setAttribute('aria-label', label); motionBtn.title = label;
        motionBtn.innerHTML = userPaused
          ? '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>'
          : '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2.5h2.8v11H4zM9.2 2.5H12v11H9.2z" fill="currentColor"/></svg>';
      } else if (motionBtn) {
        motionBtn.hidden = !field;
        motionBtn.setAttribute('aria-pressed', String(userPaused));
        motionBtn.textContent = reduced ? 'Motion reduced' : userPaused ? 'Play motion' : 'Pause motion';
        motionBtn.disabled = reduced;
      }
      if (field) { field.setReducedMotion(reduced); if (!reduced) field.setPaused(userPaused); }
      doc.classList.toggle('motion-ok', !reduced);
    }
    if (motionBtn) motionBtn.addEventListener('click', function () { userPaused = !userPaused; syncMotion(); });
    if (mq.addEventListener) mq.addEventListener('change', syncMotion); else if (mq.addListener) mq.addListener(syncMotion);
    syncMotion();

    if (window.HSTP && list) {
      HSTP.ORDER.forEach(function (name) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = HSTP.formations[name].label; b.dataset.name = name;
        b.addEventListener('click', function () { show(name); });
        li.appendChild(b); list.appendChild(li);
      });
    }
    function markMenu() {
      if (!list) return;
      list.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.name === current)); });
    }
    markMenu();
    if (menuBtn && menu) {
      var setMenu = function (open) { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); };
      menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
      document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('#stage-controls')) setMenu(false); });
    }
    window.HSTP_PAGE = { config: CONFIG, field: field, show: show };
  }

  /* ---------- inner pages: a single formation in the hero ---------- */
  document.querySelectorAll('canvas.hero-art[data-formation]').forEach(function (c) {
    var wrap = c.parentNode, name = c.getAttribute('data-formation');
    if (!FieldClass || !c.getContext || !c.getContext('2d') || !HSTP.formations[name]) return;
    try {
      var f = new FieldClass(c, {
        palette: HSTP.paletteFromCSS(), reducedMotion: mq.matches, formation: name, sizeScale: 1.1,
        font: getComputedStyle(doc).getPropertyValue('--font-display'),
        handle: wrap.querySelector('.globe-handle'),
        layout: function (w, h) { var sc = Math.min(w / 2.3, h / 2.15); return { cx: w / 2, cy: h / 2, scale: sc, ax: w / 2 / sc * 0.92, ay: h / 2 / sc * 0.92 }; }
      });
      wrap.classList.add('canvas-ok');
      if (mq.addEventListener) mq.addEventListener('change', function () { f.setReducedMotion(mq.matches); });
    } catch (err) { if (window.console) console.warn('[HSTP] hero art unavailable.', err); }
  });
  if (document.querySelector('[data-dawn-page]')) setDawn(document.querySelector('[data-dawn-page]').getAttribute('data-dawn-page'));

  /* ---------- prototype forms: never submit anywhere ---------- */
  document.querySelectorAll('form[data-prototype]').forEach(function (form) {
    var btn = form.querySelector('[type="submit"]'), note = form.querySelector('.form-status');
    if (btn) btn.disabled = false;                             // disabled in the HTML, so nothing can submit without JS
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (note) {
        note.textContent = 'Prototype only: nothing was sent or stored. On the live site, this is the campaign’s own NationBuilder form.';
        note.classList.add('is-shown');
      }
    });
  });
})();
