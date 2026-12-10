#!/usr/bin/env node
/**
 * Dev-only visual QA: screenshots every story step at several viewports using
 * a local headless Chrome over the DevTools protocol. No npm dependencies (Node ≥ 22).
 *   python3 -m http.server 8765 &   then   node tools/screenshots.js [outDir]
 * Env: CHROME=/path/to/chrome  BASE=http://127.0.0.1:8765  REDUCED=1
 */
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = process.env.BASE || 'http://127.0.0.1:8765';
const OUT = path.resolve(process.argv[2] || 'screenshots');
const ONLY = process.env.ONLY;
const VIEWPORTS_ALL = [
  { name: 'desktop', width: 1440, height: 900, mobile: false, dpr: 1 },
  { name: 'tablet', width: 834, height: 1112, mobile: true, dpr: 1 },
  { name: 'mobile', width: 390, height: 844, mobile: true, dpr: 2 }
];
const VIEWPORTS = VIEWPORTS_ALL.filter((v) => !ONLY || ONLY.split(',').includes(v.name));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const port = 9300 + Math.floor(Math.random() * 500);
  const prof = fs.mkdtempSync(path.join(require('os').tmpdir(), 'hstp-chrome-'));
  const proc = spawn(CHROME, ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break; } catch { await sleep(200); } }
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const logs = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
    if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) logs.push(m.params.type + ' ' + m.params.args.map((a) => a.value || a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') logs.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  const send = (method, params = {}, ms = 15000) => new Promise((r) => {
    const i = ++id; const t = setTimeout(() => { pending.delete(i); logs.push(`TIMEOUT ${method} ${JSON.stringify(params).slice(0, 80)}`); r({}); }, ms);
    pending.set(i, (m) => { clearTimeout(t); r(m); }); ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: process.env.REDUCED ? 'reduce' : 'no-preference' }] });

  const report = [];
  for (const vp of VIEWPORTS) {
    await send('Emulation.setDeviceMetricsOverride', { width: vp.width, height: vp.height, deviceScaleFactor: vp.dpr, mobile: vp.mobile });
    for (const pg of (process.env.PAGES || 'index.html,brand-lab.html').split(',')) {
      await send('Page.navigate', { url: `${BASE}/${pg}` });
      await sleep(1800);
      const info = (await evaluate(`({ overflow: document.documentElement.scrollWidth - innerWidth, steps: document.querySelectorAll('.step').length, h: document.documentElement.scrollHeight })`)) || { overflow: '?', steps: 0, h: '?' };
      report.push(`${vp.name} ${pg}: horizontal overflow ${info.overflow}px, height ${info.h}`);
      if (pg.startsWith('index')) {
        for (let s = 0; s < info.steps; s++) {
          await evaluate(`(() => { const st = document.querySelectorAll('.step')[${s}]; window.scrollTo(0, st.offsetTop + st.offsetHeight * 0.5 - innerHeight * 0.5 + (innerWidth < 960 && ${s} > 0 ? innerHeight * 0.25 : 0)); })()`);
          await sleep(3400);
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          if (!shot.result) { logs.push(`no screenshot ${vp.name} step ${s}`); continue; }
          fs.writeFileSync(path.join(OUT, `${vp.name}-${pg.replace('.html', '')}-step${String(s).padStart(2, '0')}.png`), Buffer.from(shot.result.data, 'base64'));
        }
        for (const sec of ['status', 'precedents', 'get-involved']) {
          await evaluate(`document.getElementById('${sec}').scrollIntoView()`); await sleep(500);
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          if (!shot.result) continue;
          fs.writeFileSync(path.join(OUT, `${vp.name}-${sec}.png`), Buffer.from(shot.result.data, 'base64'));
        }
      } else if (!pg.startsWith('brand-lab')) {
        const H = (await evaluate('document.documentElement.scrollHeight')) || 2000;
        for (const [k, y] of [['top', 0], ['mid', Math.round(H * 0.38)], ['end', H]]) {
          await evaluate(`window.scrollTo(0, ${y})`); await sleep(k === 'top' ? 2600 : 700);
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          if (shot.result) fs.writeFileSync(path.join(OUT, `${vp.name}-${pg.replace('.html', '')}-${k}.png`), Buffer.from(shot.result.data, 'base64'));
        }
      } else {
        for (const sec of ['logos', 'logo-detail', 'palettes', 'type', 'formations']) {
          await evaluate(`document.getElementById('${sec}').scrollIntoView()`); await sleep(1500);
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          if (!shot.result) continue;
          fs.writeFileSync(path.join(OUT, `${vp.name}-lab-${sec}.png`), Buffer.from(shot.result.data, 'base64'));
        }
      }
    }
  }
  console.log(report.join('\n'));
  console.log(logs.length ? 'Console problems:\n' + [...new Set(logs)].join('\n') : 'No console errors or warnings.');
  ws.close(); proc.kill(); await sleep(800);
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch { /* Chrome may still hold files; temp dir is cleaned by the OS */ }
})().catch((e) => { console.error(e); process.exit(1); });
