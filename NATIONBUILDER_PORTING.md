# Porting to NationBuilder

The prototype was built to move cleanly into a NationBuilder custom theme: plain HTML, one stylesheet, classic scripts, no build step and no runtime dependencies. **Nothing here has been uploaded to or changed in NationBuilder.** Do this on a staging theme first.

## 1. Theme files

NationBuilder themes use Liquid templates plus uploaded assets. A suggested mapping:

| Prototype | NationBuilder theme file |
|---|---|
| `<head>` and header and footer of `index.html` | `layout.html` (keep NationBuilder’s required `{{ content_for_header }}` and `{{ content_for_footer }}` and its flash/alert includes) |
| `.story` and the editorial sections of `index.html` | `pages_show_home.html` (or the homepage’s page template) |
| `styles.css` | `theme.scss`, or keep it as plain CSS uploaded as `hstp.css`. SCSS is a superset of CSS, so it can be pasted in unchanged. |
| `particles.js`, `logos.js`, `main.js` | Upload as theme assets. Include them at the end of `layout.html`. |
| `assets/fonts/*.woff2` | Upload as theme assets. Update the `url(...)` paths in `@font-face`. |
| `assets/illustrations/*.svg` | Upload as theme assets (static fallbacks) |
| `assets/logos/*.svg` | Upload only the chosen logo’s files |

Asset URLs in Liquid normally use the theme asset filter, for example:

```liquid
<link rel="stylesheet" href="{{ 'hstp.css' | theme_asset_url }}">
<script src="{{ 'particles.js' | theme_asset_url }}"></script>
```

Check the exact filter name and folder rules against your NationBuilder theme documentation and the stock theme you start from. They differ between theme generations.

## 2. Path changes

Search and replace in `styles.css`, `main.js` and the templates:

- `url("assets/fonts/…")` → the theme asset URL. In SCSS you can set `$asset-base` and interpolate it, or simply use absolute asset URLs.
- `assets/illustrations/<name>.svg` in `main.js` (the no-canvas fallback) → set `window.HSTP_ASSET_BASE` in the template and prefix it there (a one-line change in `show()`).
- `assets/logos/e-favicon.svg` → set the favicon in NationBuilder’s settings, or point it at the uploaded asset.

## 3. Calls to action

The prototype links to the existing NationBuilder pages, so nothing about sign-up changes:

| Button | Destination (existing page) |
|---|---|
| Join the campaign | `/join` |
| Register my organisation | `/first-signatory-organisation` |
| Become a volunteer | `/volunteer-for-the-campaign` |
| Join as a supporter | `/support-the-campaign` |
| Sign in | `/login` |

Once on the same domain, change the absolute `https://humanitysetsthepace.nationbuilder.com/...` URLs to relative paths. Alternatively, use Liquid page links (for example `{{ site.full_url }}/join` or your theme’s page-slug helper) so renamed pages don’t break links.

**Do not rebuild these forms in custom HTML.** Keep NationBuilder’s own signup and volunteer form templates (`pages_show_signup.html` and similar), so consent text, list subscriptions, “keep private” options and anti-spam stay intact. Restyle them with the same CSS tokens instead: `.btn`, `.card` and the type tokens can be applied to NationBuilder’s form markup.

### Prototype forms → NationBuilder forms

The inner pages contain prototype forms (`form[data-prototype]`) that never submit. When porting, **replace each one with the page’s NationBuilder form tags** (signup, volunteer). Keep the wrapper classes (`.form-card`, `.field`, `.field-row`, `.check`, `.consent`, `.btn btn--ink`) so the styling carries over. NationBuilder adds its own hidden fields (including the unlabelled “email code” spam field), so don’t copy those from the live markup by hand. Remove the `data-prototype` attribute and the `.proto-note` / `.form-status` elements.

## 4. Editable content

To let staff edit copy without touching code:

- Move each scene’s card text into the page’s content area or into NationBuilder custom fields, and output it with Liquid (`{{ page.content }}`, or custom field tags).
- Keep the `data-formation` and `data-scene` attributes in the template. They drive the art.
- The lead-organisation list and the two campaign figures (100+, January 2027) are the copy most likely to change, so make them editable.

## 5. Things to check after porting

- NationBuilder injects its own scripts, CSS and sometimes jQuery. The prototype’s scripts don’t depend on any of them and use only the `HSTP`, `HSTPLogos`, `HSTP_CONFIG` and `HSTP_PAGE` globals. Make sure the theme’s CSS doesn’t override `.btn`, `.card` or `.step`. Prefix the classes (for example `.hstp-card`) if it does.
- Remove the “Brand lab” nav link and the “Prototype” footer flag.
- Keep `brand-lab.html` out of the public theme. It is an internal tool.
- Check NationBuilder’s cookie and analytics settings. The prototype itself sets no cookies, uses no storage and loads nothing from third parties.
- Re-run the accessibility checks (contrast, keyboard, reduced motion) on the staging theme, because NationBuilder’s base CSS can change focus styles.
- Test the sticky canvas inside NationBuilder’s page wrapper. If a parent element has `overflow: hidden` or `transform`, `position: sticky` will stop working. Make the `.story` section a direct child of a non-transformed container.

## 6. Liquid sketch

```liquid
{% comment %} pages_show_home.html (sketch) {% endcomment %}
<section class="story" aria-label="The case for a Global Citizens’ Assembly on AI">
  <div class="stage" aria-hidden="true">
    <div class="stage__grid"></div>
    <img class="stage__fallback" src="{{ 'sphere.svg' | theme_asset_url }}" alt="">
    <canvas id="field"></canvas>
  </div>
  <div class="steps">
    <section class="step step--hero" id="humanity" data-formation="sphere">
      <div class="hero">
        <h1><span class="line">Humanity</span> <span class="line">Sets the Pace.</span></h1>
        {{ page.content }}
        <a class="btn btn--primary" href="/join">Join the campaign</a>
      </div>
    </section>
    {% comment %} …remaining scenes, copied from index.html… {% endcomment %}
  </div>
  {% comment %} floating-cta markup (Join the campaign + pause icon) from index.html {% endcomment %}
</section>
```
