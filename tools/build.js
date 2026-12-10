#!/usr/bin/env node
/**
 * Build static assets from the same source code the site uses.
 *   node tools/build.js
 * Writes:
 *   assets/logos/*.svg          7 concepts × (mark, horizontal, stacked) × 4 schemes, + favicons
 *   assets/illustrations/*.svg  static exports of each particle formation (fallbacks)
 *   dist/index.html, dist/brand-lab.html  self-contained single-file previews
 * No dependencies beyond Node ≥ 16.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
require(path.join(ROOT, 'tools', 'pages.js'));            // regenerate inner pages first
const P = require(path.join(ROOT, 'particles.js'));
const L = require(path.join(ROOT, 'logos.js'));
const w = (rel, s) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

// Logos
let n = 0;
for (const id of L.IDS) {
  const k = id.toLowerCase();
  for (const layout of ['mark', 'horizontal', 'stacked']) {
    for (const scheme of ['dark', 'light', 'mono-dark', 'mono-light']) {
      w(`assets/logos/${k}-${layout}-${scheme}.svg`, L.render(id, layout, scheme)); n++;
    }
  }
  w(`assets/logos/${k}-favicon.svg`, L.render(id, 'favicon', 'dark')); n++;
  w(`assets/logos/${k}-tab.svg`, L.render(id, 'tab', 'dark')); n++;
  w(`assets/logos/${k}-mark-small-dark.svg`, L.render(id, 'mark', 'dark', { small: true })); n++;
}
console.log(`logos: ${n} files`);

// Formation illustrations (text needs a browser canvas, so it is exported from the brand lab instead)
const forms = P.ORDER.filter((f) => f !== 'text');
for (const f of forms) w(`assets/illustrations/${f}.svg`, P.formationToSVG(f, { width: 1200, height: 800 }));
w('assets/illustrations/text.svg', P.formationToSVG('unified', { width: 1200, height: 800, title: 'Illustrative formation: unified collective (static stand-in for the lettering formation)' }));
w('assets/illustrations/sphere-light.svg', P.formationToSVG('sphere', { width: 1200, height: 800, background: '#F7F5EE', palette: L.SCHEMES.light.colours }));
w('assets/illustrations/social-card.svg', P.formationToSVG('sphere', { width: 1200, height: 630 }));
console.log(`illustrations: ${forms.length + 3} files`);

// Honeycomb globe (homepage): fallback image. Loaded after the loop above because it swaps 'sphere' for 'globe' in ORDER.
const HC = require(path.join(ROOT, 'honeycomb.js'));
w('assets/illustrations/globe.svg', HC.globeToSVG({ width: 1200, height: 800 }));
console.log(`globe: ${HC.lattice.M}-cell lattice, ${P.COUNT} land hexagons`);

// Self-contained previews: inline CSS (with fonts as data URIs), JS and the fallback image.
function inline(htmlFile) {
  let html = fs.readFileSync(path.join(ROOT, htmlFile), 'utf8');
  let css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
  css = css.replace(/url\("(assets\/fonts\/[^"]+\.woff2)"\)/g, (_, f) =>
    `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')}")`);
  html = html.replace(/<link rel="preload"[^>]*>\n?/g, '');
  html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
  html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_, f) =>
    `<script>\n${fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
  html = html.replace(/src="(assets\/illustrations\/[\w-]+\.svg)"/g, (_, f) =>
    `src="data:image/svg+xml;base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')}"`);
  html = html.replace(/src="(assets\/partners\/[\w-]+\.(png|svg))"/g, (_, f, ext) =>
    `src="data:image/${ext === 'svg' ? 'svg+xml' : 'png'};base64,${fs.readFileSync(path.join(ROOT, f)).toString('base64')}"`);
  html = html.replace(/href="assets\/logos\/([a-g])-tab\.svg"/g, (_, id) => `href="data:image/svg+xml,${encodeURIComponent(L.render(id.toUpperCase(), 'tab', 'dark'))}"`);
  html = html.replace(/href="assets\/logos\/([a-g])-favicon\.svg"/g, (_, id) => `href="data:image/svg+xml,${encodeURIComponent(L.render(id.toUpperCase(), 'favicon', 'dark'))}"`);
  html = html.replace(/href="brand-lab\.html"/g, 'href="brand-lab.html"').replace(/href="index\.html"/g, 'href="index.html"');
  return html;
}
w('dist/index.html', inline('index.html'));
w('dist/brand-lab.html', inline('brand-lab.html'));
const INNER = ['join.html', 'support-the-campaign.html', 'volunteer-for-the-campaign.html', 'first-signatory-organisation.html', 'login.html'];
for (const f of INNER) if (fs.existsSync(path.join(ROOT, f))) w(`dist/${f}`, inline(f));
for (const f of ['index.html', 'brand-lab.html']) console.log(`dist/${f}: ${(fs.statSync(path.join(ROOT, 'dist', f)).size / 1024).toFixed(0)} KB`);
