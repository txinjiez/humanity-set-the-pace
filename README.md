# Humanity Sets the Pace: website and generative identity prototype

A local, dependency-free prototype of a homepage and a brand-exploration lab for **Humanity Sets the Pace**. The campaign calls for a standing Global Citizens’ Assembly on AI.

> **Status: design prototype for review.** It is not deployed and is not connected to NationBuilder or any other production system. It collects no data. All calls to action link to the campaign’s existing NationBuilder pages.

## Quick start

```bash
python3 -m http.server 8765        # from this folder
open http://127.0.0.1:8765/        # homepage
open http://127.0.0.1:8765/brand-lab.html
```

Opening `index.html` directly from disk also works, because all scripts are classic and none are modules. For a single-file preview to email or drop into a review tool, open **`dist/index.html`** or **`dist/brand-lab.html`**. These files have the CSS, JS, fonts and fallback art inlined.

## What’s here

| File | Purpose |
|---|---|
| `index.html` | Six-scene scrollytelling homepage plus light editorial sections (status table, precedents, get involved, sources) |
| `brand-lab.html` + `brand-lab.js` | Compare the 7 logo concepts, 4 palettes, 4 type pairings and all particle formations, with live WCAG contrast checks |
| `styles.css` | All styles. Design tokens are CSS custom properties at the top; palettes and type pairings switch via `data-palette` and `data-type` |
| `particles.js` | The 1,000-particle Canvas 2D engine, its 9 formations, and a static SVG exporter (runs in the browser and in Node) |
| `logos.js` | Generator for the logo concepts A–G (mark, horizontal, stacked, favicon × dark, light and mono) |
| `main.js` | Homepage behaviour: **central brand config**, scroll-driven formations, controls, reduced motion, fallbacks |
| `assets/logos/` | 98 generated SVGs: `{a–g}-{mark,horizontal,stacked}-{dark,light,mono-dark,mono-light}.svg`, plus favicons |
| `assets/illustrations/` | Static SVG exports of each formation. They are the no-canvas fallback and are also usable in print or social |
| `assets/fonts/` | Self-hosted Space Grotesk, Inter, Noto Sans and IBM Plex Mono (Latin subsets, SIL OFL) |
| `tools/build.js` | Regenerates `assets/logos`, `assets/illustrations` and `dist/` from source: `node tools/build.js` |
| `tools/screenshots.js` | Dev-only visual QA: screenshots every step at desktop, tablet and mobile sizes with local headless Chrome |
| `BRAND_GUIDELINES.md` | Identity system: particles, formations, logo concepts, colour, type, voice and accuracy rules |
| `NATIONBUILDER_PORTING.md` | How to move this into a NationBuilder theme (Liquid, SCSS, JS) |

## Switching logo, palette and type

Edit one object at the top of `main.js` (or define `window.HSTP_CONFIG` before it loads):

```js
var CONFIG = { logo: 'E', palette: 'planetary', type: 'grotesk' };
```

For review links you don’t need to edit anything. Add `?logo=C&palette=dawn&type=noto` to the URL. The brand lab’s “Preview homepage” button builds these links. **No logo has been selected. `E` is only a placeholder default.**

## The particle system in brief

- There are exactly 1,000 particles, one per *proposed* seat. Each has a permanent colour, size and transition timing.
- Formations: `sphere`, `trajectories`, `chamber`, `groups`, `network`, `opinions`, `wave`, `unified`, `text`. Every change moves the same particles along their own curved paths. None are created or destroyed.
- Scroll position picks the formation, through an IntersectionObserver on each `.step[data-formation]`. A “Formations” menu lets visitors explore by hand.
- Cursor interaction: particles near the pointer move gently aside. The canvas has `pointer-events: none`, so it never blocks reading, selecting or clicking, and touch input is ignored so scrolling isn’t disrupted.
- Performance: one canvas, batched draw calls (18 fills per frame), pixel density capped at 1.5× on small screens and 2× elsewhere. The animation stops when the canvas is off-screen or the tab is hidden.
- Accessibility: `prefers-reduced-motion` gives still frames per scene with no continuous motion, plus a Pause button. The canvas is `aria-hidden`, and all meaning is carried by the text.
- Fallbacks: without canvas, a static SVG of each formation is shown. Without JavaScript, all content reads as a normal page with a static sphere image.

## Testing done

- Visual QA with `tools/screenshots.js` at 1440×900, 834×1112 and 390×844, with and without reduced motion, plus a live Chrome check at 742×775.
- No-JavaScript rendering checked at 390 px: all content reads in order, with a static sphere image.
- Single-file `dist/index.html` checked when opened from `file://`.
- No console errors. No horizontal overflow at any tested size.
- All external links are to the three primary-source sites. Every internal anchor resolves.
- Contrast: every text pair meets WCAG 2.2 AA, checked live in the brand lab’s contrast table.
- Keyboard: skip link, visible focus rings, menu toggle with Escape, a logo radio group with arrow keys, and controls that are real `<button>`s with `aria-pressed` and `aria-expanded`.

**Not yet tested:** real devices (iOS Safari, Android Chrome), screen readers (VoiceOver, NVDA), Firefox, and low-end GPUs. Do these before launch.

## Content accuracy, assumptions and unverified items

Sources, read 9 December 2026:

1. Hélène Landemore & Audrey Tang, “Let the People Set the Pace of Frontier AI,” *Noema*, 23 Sept 2026: https://www.noemamag.com/let-the-people-decide-the-pace-of-frontier-ai/
2. Campaign site: https://humanitysetsthepace.nationbuilder.com/. The `/join` page refused automated access (HTTP 403), so its content was not reviewed.
3. Connecticut Citizens’ Assembly: https://ct-citizens-assembly.org/. Its topic is property taxes and it doesn’t mention this campaign. It is cited only as an example of the method.

How content is labelled on the page:
- **Proposed**: details from the Noema essay (size, sortition, standing body, terms, rotation of a third of seats, support for members, deliberation format, public duty to respond, secretariat, suggested 2027 timeline). None of this exists yet.
- **Campaign**: the campaign’s concrete ask, the January 2027 petition, the three ways to take part, and the lead organisations.
- **Exists**: precedents. The figures (OECD 800+, 2021 Global Assembly of 100, Meta forum 6,300+ across 32 countries, about 1,000 Americans in 2023, 447 people in Taiwan in 2024) are **as cited in the essay and were not independently verified**.
- **Not yet specified**: term length, decision rules, quorum, budget, how seats are allocated across countries, and formal recognition.

Assumptions to confirm:
- The headline **“Humanity Sets the Pace.”** and the line **“The future of AI belongs to all of us.”** came from the creative brief, not the campaign site. The live site’s hero reads “Let Humanity Set the Pace of AI.”
- “100+ organisations supporting the petition” and “January 2027 planned petition launch” were copied from the campaign site as of December 2026. Update them if they change.
- British spelling (organisation, recognise) follows the campaign site.
- Pull quotes are short, attributed excerpts of the essay. Check the exact wording against the published text before launch.
- The essay doesn’t give the assembly a formal power to halt or set the pace of development. The page says so explicitly, to avoid overstating the proposal.
- Card copy for the three ways to take part is condensed from the campaign site. Button labels match the originals.
- The “Brand lab” nav link and the “Prototype” footer flag are for review only. Remove them before launch.
