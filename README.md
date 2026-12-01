# Elevation Code Works website

The marketing site for Elevation Code Works, a Denver software engineering business for small businesses. It is a fully static [Astro](https://astro.build) site hosted on DigitalOcean App Platform. There is no server code: every page is prerendered HTML. The contact form posts to Web3Forms (see [Contact form](#contact-form)).

Planning lives in [`openspec/`](openspec/). The current specs are in `openspec/specs/`. Finished changes, with their design records, are in `openspec/changes/archive/`.

## Setup

Requirements: Node 26 (see `.nvmrc`; `package.json` pins `26.x`, the line DigitalOcean builds with) and npm.

```sh
nvm use        # or install Node 26 another way
npm install
```

## Scripts

| Command                   | What it does                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`             | Starts the dev server at http://localhost:4321 with live reload.                                                                                                                                                                                                                                             |
| `npm run build`           | Type-checks with `astro check`, builds the static site into `dist/`, then runs the site check. Any violation fails it.                                                                                                                                                                                       |
| `npm run preview`         | Starts a background server for the built `dist/` and prints its URL (Astro 7 runs it in the background). Stop it with `npx astro preview stop`. Run `npm run build` first.                                                                                                                                   |
| `npm run check:site`      | Runs the site check against the existing `dist/` without rebuilding.                                                                                                                                                                                                                                         |
| `npm run check:structure` | Builds, then compares every page's visible text, heading outline, links and JSON-LD with `openspec/changes/archive/2026-11-18-visual-identity/structure-baseline.json`. Exits 1 on any difference. A restyle must leave it empty.                                                                            |
| `npm run release-check`   | Lists every question the owner still needs to answer (`pending` markers). Exits 1 while any remain. Run before launch.                                                                                                                                                                                       |
| `npm run audit`           | Builds with `SITE_ENV=production`, then runs Lighthouse (mobile), axe-core (WCAG 2.2 AA) and keyboard, reflow, reduced-motion and no-JavaScript checks on every page. axe and the keyboard and focus checks run in the light and the dark color scheme. Rebuilds without it afterwards. Takes a few minutes. |
| `npm test`                | Runs the unit tests (`*.test.ts`) with Node's built-in test runner.                                                                                                                                                                                                                                          |
| `npm run fmt`             | Formats the project with Prettier.                                                                                                                                                                                                                                                                           |
| `npm run fmt:check`       | Checks formatting without changing files.                                                                                                                                                                                                                                                                    |

## Project layout

```
astro.config.mjs              Astro config: canonical origin, URL shape, sitemap, integrations
src/site.config.ts            Site-wide settings (canonical origin, brand, contact form's Web3Forms settings)
src/styles/tokens.css         Every color and font value, in both color schemes (design tokens)
src/styles/base.css           Reset and element defaults, tokens only
src/layouts/BaseLayout.astro  Page shell: head metadata, skip link, header, footer
src/pages/                    One file per route, plus the icon and social image endpoints
src/pages/og/[...slug].png.ts Per-page social images, rendered at build time (src/lib/og.ts)
src/assets/brand/symbol.svg   The logo symbol; the header, favicon and touch icon draw from it
src/components/textures/      The Strata band and seam, as inline SVG (see Textures)
src/assets/fonts/             Self-hosted font files and their licenses (see Typefaces)
src/content/                  Page copy: services/, work/ (case studies), pages/
src/content.config.ts         Content schemas, enforced at build time
integrations/                 Build-time integrations (indexing headers, site check)
scripts/                      One-off tools (release check, audit, screenshots, fonts, portfolio sampling, hero drawing)
site-check.config.ts          Banned patterns and thresholds for the site check
site-check.exceptions.json    Waivers for specific site-check violations
```

## Hosting

The site is a static site on DigitalOcean App Platform. Every push to `main` builds and deploys it: the build runs `npm run build`, site check included, and a build that fails deploys nothing, so the previous version stays live.

The app's configuration is `.do/app.yaml`: the build command and output directory, the build-time variables, the 404 page and the redirects (`/about.html`, and the app's `ondigitalocean.app` address to `elevationcode.works`). `.do/app.before.yaml` is the configuration from before launch, kept for rollback.

To change the configuration:

1. Edit `.do/app.yaml` and review it like any other change.
2. Apply it: in the DigitalOcean dashboard, open the app's Settings, App Spec, and paste the file in. Or, with `doctl` installed and logged in, run `doctl apps update <app-id> --spec .do/app.yaml`. Applying it starts a deploy.
3. Secret values, such as `SITE_CHECK_PRIVATE_TERMS`, are never committed: the file names them with empty values. After pasting the file into the App Spec editor, enter each secret's value there before saving. If one is left empty, the build fails at the site check and nothing deploys.

Applying a spec redeploys the last commit the app fetched, not the latest `main`. If `main` has moved on since the last deploy, follow it with Actions, **Force rebuild and deploy** (or `doctl apps create-deployment <app-id> --force-rebuild`), and check the new deployment's commit with `doctl apps list-deployments <app-id>`.

To roll back a bad deploy, use the app's Activity tab to redeploy an earlier deployment.

## Reviewing a change

There are no preview deployments, and `main` deploys straight to the live site. Before merging a change, check it locally:

```sh
npm test
npm run build
npm run preview   # look at it in a browser
npm run audit     # Lighthouse, axe and the interaction checks
```

Where the look changes, capture screenshots with `scripts/capture-comps.mjs`, pointing it at the local preview URL.

## Search indexing

Whether a build may be indexed is decided at build time by the `SITE_ENV` variable (`src/lib/env.ts`). Only a build made with `SITE_ENV=production` is indexable; the DigitalOcean app sets it (`.do/app.yaml`). Every other build, including local builds and tests, gets a `noindex, nofollow` robots meta tag on every page and a disallow-all `robots.txt`. The site check's `seo/noindex-build` rule fails a build that gets this wrong in either direction.

To check a production build locally:

```sh
SITE_ENV=production npm run build
```

## Site check

The site check runs at the end of every `npm run build` and fails the build on any violation. It prints one line per violation:

```
dist/about/index.html:42  brand/banned-word  "elevate"  (Banned: elevate)
```

### Rules

| Rule                                                                                                    | What it enforces                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `brand/banned-word`                                                                                     | No marketing words like "elevate", "unlock", "seamless". The exact name "Elevation Code Works" and the domain `elevationcode.works` are allowed, and so are a client's words inside a `blockquote` (the attribution is still checked).                                                                                                                                                                                                                         |
| `brand/banned-phrase`                                                                                   | No "not just", "In today's fast-paced" or "Whether you're".                                                                                                                                                                                                                                                                                                                                                                                                    |
| `brand/generic-cta`                                                                                     | No button or link whose whole text is "Get Started" or "Learn More".                                                                                                                                                                                                                                                                                                                                                                                           |
| `brand/em-dash`                                                                                         | No em dashes in headings, buttons, links or the brand line.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `brand/emoji`                                                                                           | No emoji in headings, navigation, buttons or list markers.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `brand/trailing-arrow`                                                                                  | Link text may not end with an arrow.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `brand/numbered-label`                                                                                  | No "01 / Services" labels outside an ordered list.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `brand/first-person-plural`                                                                             | Copy says "I", never "we", "our" or "us" (quotes excepted).                                                                                                                                                                                                                                                                                                                                                                                                    |
| `brand/employer-term`                                                                                   | No employer names or identifying terms anywhere in the build, including metadata and JSON-LD.                                                                                                                                                                                                                                                                                                                                                                  |
| `brand/heading-accent`                                                                                  | Headings may not set words apart. The only elements allowed inside `h1` to `h6` are `a`, `abbr`, `code`, `br` and `svg` with `aria-hidden="true"`, so no `em`, `span`, `mark` or `strong`.                                                                                                                                                                                                                                                                     |
| `brand/banned-font`                                                                                     | No banned typefaces in stylesheets, tokens or web-font links. A family that extends a banned name by whole words is banned too: "Inter Tight" and "Roboto Slab" fail, "Interstate" doesn't.                                                                                                                                                                                                                                                                    |
| `brand/portfolio-echo`                                                                                  | No typeface or color token from the showcased portfolio sites (`portfolioReferences`). A variant of a portfolio typeface ("Chivo Mono") fails too.                                                                                                                                                                                                                                                                                                             |
| `brand/monospace`                                                                                       | Monospace only on `code`, `kbd`, `samp` and `pre`.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `brand/eyebrow`                                                                                         | No `text-transform: uppercase`, no `all-small-caps` or `all-petite-caps`, and no letter spacing above 0.05em (px divided by 16). These mark eyebrow labels. A wordmark that needs one takes an exception entry.                                                                                                                                                                                                                                                |
| `brand/decorative-background`                                                                           | No gradients of any kind, no `filter: blur()`, no text shadows, and no box shadow with a blur over 24px or a non-neutral color (OKLCH chroma 0.02 or more). Token references are resolved in both schemes.                                                                                                                                                                                                                                                     |
| `brand/animation`                                                                                       | No `@keyframes`, no `animation` or `animation-name` other than `none`, no scroll-driven timelines, and no transition longer than 250ms. The reduced-motion reset in `base.css` passes. The one exception is the Home hero (`src/components/hero/`): there, animation is allowed inside `@media (prefers-reduced-motion: no-preference)`.                                                                                                                       |
| `brand/gradient-text`, `brand/backdrop-blur`, `brand/noise`, `brand/custom-cursor`, `brand/pill-radius` | No gradient text, frosted glass, grain/noise, custom cursors, or pill and circle radii.                                                                                                                                                                                                                                                                                                                                                                        |
| `brand/banned-color`, `brand/warm-off-white`, `brand/orange-accent`, `brand/violet`                     | Color tokens, in either scheme, may not match Anthropic's palette, Claude's cream and rust, AI indigo and violet, or the AI dark navies. Warm off-white backgrounds, orange accents and violet, purple or magenta (OKLCH hue 270° to 335°, chroma 0.08 or more) are banned as categories. Banned colors, orange and violet are also checked in the brand SVGs (`src/assets/brand/` and the built `dist/icon.svg`). A dark-scheme match says so in its message. |
| `identity/scheme-parity`                                                                                | Every color token has a value in the light scheme (`:root`) and in the dark scheme (`@media (prefers-color-scheme: dark) { :root { … } }`).                                                                                                                                                                                                                                                                                                                    |
| `identity/contrast`                                                                                     | Every pair in `contrastPairs` meets its WCAG ratio in both schemes. A failure names both tokens, the scheme, the measured ratio and the required one.                                                                                                                                                                                                                                                                                                          |
| `identity/image-source`                                                                                 | Raster images only under `src/assets/work/` (screenshots) or `src/assets/founder*` (founder photos); vectors only under `src/assets/brand/`; no images in `public/`. Anything else needs an exception entry with a `source`.                                                                                                                                                                                                                                   |
| `identity/font-budget`                                                                                  | At most 2 web font families and 4 font files declared with `url()` sources (fallback faces with only `local()` sources don't count), at most 150 KB of font files in total, and at most 2 font preloads per page.                                                                                                                                                                                                                                              |
| `identity/font-license`                                                                                 | Every family directory under `src/assets/fonts/` has a `LICENSE` (or `OFL.txt`) beside its font files.                                                                                                                                                                                                                                                                                                                                                         |
| `identity/font-host`                                                                                    | No font is loaded from another origin: no Google Fonts, Typekit or CDN links, and no third-party font URLs in built HTML or CSS.                                                                                                                                                                                                                                                                                                                               |
| `identity/symbol-plain`                                                                                 | The logo symbol and its options (`src/assets/brand/`) are plain single-color vectors: no gradients, filters, patterns, masks, images or text, and every fill and stroke is `currentColor`.                                                                                                                                                                                                                                                                     |
| `platform/raw-value`                                                                                    | No color or font literals outside `src/styles/tokens.css`.                                                                                                                                                                                                                                                                                                                                                                                                     |
| `platform/client-script`                                                                                | No client JavaScript in built pages. Only JSON-LD scripts are allowed.                                                                                                                                                                                                                                                                                                                                                                                         |
| `seo/title`, `seo/description`                                                                          | Every sitemap page has one unique title (60 characters max, ending "Elevation Code Works" except Home) and one unique description (70 to 160 characters).                                                                                                                                                                                                                                                                                                      |
| `seo/headings`                                                                                          | Exactly one H1 per page, and heading levels never skip.                                                                                                                                                                                                                                                                                                                                                                                                        |
| `seo/canonical`                                                                                         | Every sitemap page has one canonical link to itself on `https://elevationcode.works`.                                                                                                                                                                                                                                                                                                                                                                          |
| `seo/internal-link`                                                                                     | Internal links end in `/` unless they point to a file.                                                                                                                                                                                                                                                                                                                                                                                                         |
| `seo/noindex-build`                                                                                     | A build without `SITE_ENV=production` marks every page `noindex, nofollow` and serves a disallow-all `robots.txt`; a production build does neither on indexable pages.                                                                                                                                                                                                                                                                                         |
| `seo/social`                                                                                            | Every sitemap page has the Open Graph and Twitter tags, with `og:site_name` set to the brand name and a large-image card.                                                                                                                                                                                                                                                                                                                                      |
| `seo/social-image`                                                                                      | Every sitemap page's `og:image` exists in `dist/`, belongs to that page alone, and is a PNG whose header says 1200x630.                                                                                                                                                                                                                                                                                                                                        |
| `contact/form-wiring`                                                                                   | The Contact page has one form that posts (`POST`) to `https://api.web3forms.com/submit`, with a hidden non-empty `access_key`, a hidden `redirect` to the production `/contact/thanks/` URL, and a `botcheck` checkbox inside a `hidden` element (see [Contact form](#contact-form)).                                                                                                                                                                          |
| `contact/no-netlify-forms`                                                                              | No Netlify Forms markup (`netlify`, `data-netlify`, `netlify-honeypot`, a `form-name` or `bot-field` field) on any page.                                                                                                                                                                                                                                                                                                                                       |

### Changing what is banned

Banned words, phrases, typefaces, reference colors and thresholds live in `site-check.config.ts`. To ban a new pattern everywhere, add it there rather than writing exceptions. The keys the look rules use:

| Key                                            | What it holds                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `bannedFonts`                                  | Banned typeface names, matched with their whole-word variants.                                                                        |
| `referenceColors`, `colorMatch`                | Banned colors and the CIEDE2000 distance under which a token counts as one. Neutrals (OKLCH chroma under `neutralChroma`) are exempt. |
| `warmOffWhite`, `orangeAccent`, `violetAccent` | OKLCH ranges for the banned color categories.                                                                                         |
| `portfolioReferences`, `portfolioSampledAt`    | The portfolio sites' typefaces and primary colors. Refresh them with `node scripts/sample-portfolio.mjs` and paste its output.        |
| `contrastPairs`                                | `{ fg, bg, min }` token pairs measured in both schemes. Add a pair whenever a component puts a token on a new background.             |
| `maxLetterSpacingEm`                           | The letter spacing above which text reads as an eyebrow label.                                                                        |
| `shadow`                                       | The largest allowed shadow blur (`maxBlurPx`) and the chroma at which a shadow color stops being neutral (`maxChroma`).               |
| `maxTransitionMs`                              | The longest allowed transition.                                                                                                       |
| `heroMotion`                                   | Where hero animation may live (`files`) and the media query each animation must sit inside (`guard`).                                 |
| `fontBudget`                                   | The web font limits: families, files, total KB and preloads per page.                                                                 |
| `fontHosts`                                    | Hosts that serve web fonts, which pages may never load from.                                                                          |

### Exceptions

To waive one specific violation, add an entry to `site-check.exceptions.json`. Each entry names the rule, the file and line from the violation report, and a written reason.

Example exception:

```json
[
  {
    "rule": "brand/pill-radius",
    "file": "src/components/FounderPhoto.astro",
    "line": 12,
    "reason": "The founder photo is intentionally circular."
  }
]
```

An entry with an empty reason fails the check, and so does an entry that no longer matches any violation, so stale waivers get cleaned up. An `identity/image-source` entry also needs a `source` saying where the image came from; without one it fails and waives nothing.

### Look review

The site check can't see everything that makes a site read as AI-generated or as Claude's house style. Before any comp, or the final identity, is shown to the owner, it is reviewed against this checklist, and the result is recorded item by item, pass or fail, with a note for every fail, in `openspec/changes/archive/2026-11-18-visual-identity/rounds.md`. A comp that fails an item is fixed and reviewed again, or the owner's acceptance of the fail is written into the record. The record names no employer.

A comp fails an item if it has:

1. A centered hero with a headline, a subhead and two buttons
2. A three-up feature grid with icons in tinted tiles
3. Large rounded cards with soft shadows as the main container
4. Bento grids
5. A logo cloud or "trusted by" strip
6. A row of big unsourced numbers
7. Every section at the same width and rhythm, with centered headings
8. A dark navy or near-black hero with a bright accent
9. Blob or flat-vector illustrations of people, stock photos or AI images
10. A sparkle icon for anything AI
11. Check marks in colored circles as list bullets
12. A short label set apart above a heading (an eyebrow, in any styling)
13. A direction that echoes a portfolio site
14. A direction that looks like a template a tool would produce

Every logo symbol option is also reviewed against the banned motifs, and each one is recorded as absent: mountain peaks, upward arrows or chevrons, code brackets, a terminal prompt or cursor, a sparkle or four-point star, gears, lightbulbs, rockets, circuit traces, a hexagon badge, the Colorado flag's "C", the state's outline, and any official sign, highway shield or agency mark.

## Visual identity

The look is **Front Range**. Its bones are a printed parts catalog: dense and factual, condensed headings, ruled tables on a single column line. Its colors come from where the business lives: pine ink on snow white, ruled in Red Rocks red, with one aspen gold and a band of flat painted color across the foot of the page. The values come from the owner's Elevation Code Works design system; keep `src/styles/tokens.css`, where every value lives, in step with it. Front Range repainted **Plate**, the ink-and-yellow look chosen through three rounds of comps (`openspec/changes/archive/2026-11-18-visual-identity/rounds.md`); the layout, type and drawing are Plate's.

### Colors

Components use these roles, never raw values. Each has a light and a dark value; the dark scheme follows the visitor's system setting.

| Token                   | Role                                                              | Light     | Dark      |
| ----------------------- | ----------------------------------------------------------------- | --------- | --------- |
| `--color-bg`            | Page background                                                   | `#ffffff` | `#0f1613` |
| `--color-surface`       | Subtle fills and the drawing's side faces                         | `#f0f0f0` | `#19231f` |
| `--color-text`          | Pine ink: text, the symbol and drawn lines                        | `#14221b` | `#f2f2f2` |
| `--color-text-muted`    | Secondary text (ledes, roles, captions)                           | `#4b5852` | `#a9b5af` |
| `--color-border`        | Hairlines between rows and round screenshots                      | `#b9c6c6` | `#33403a` |
| `--color-border-strong` | Form fields and the ring round the founder photo                  | `#14221b` | `#f2f2f2` |
| `--color-link`          | Link text                                                         | `#14221b` | `#f2f2f2` |
| `--color-link-hover`    | Hovered link text                                                 | `#14221b` | `#f2f2f2` |
| `--color-focus`         | Focus rings                                                       | `#14221b` | `#f2f2f2` |
| `--color-accent`        | Structure: rules and link underlines. Follows `--color-red-rocks` | `#a63d2f` | `#cf5858` |
| `--color-on-accent`     | Text on the accent                                                | `#ffffff` | `#0f1613` |
| `--color-highlight`     | Aspen gold: buttons and one surface in the hero                   | `#ffdd00` | `#ffdd00` |
| `--color-on-highlight`  | Text on the gold                                                  | `#14221b` | `#14221b` |
| `--color-error`         | Rejected form entries, and nothing else                           | `#a80f45` | `#ff8fb0` |

The palette hues are fills and graphics, never body text, and none carries meaning by itself:

| Token               | Role                                               | Light     | Dark      |
| ------------------- | -------------------------------------------------- | --------- | --------- |
| `--color-red-rocks` | The lead hue: rules, underlines, the largest slabs | `#a63d2f` | `#cf5858` |
| `--color-flatiron`  | Shadowed rock: the dark slabs                      | `#6b3a30` | `#9c675c` |
| `--color-sandstone` | A pale tint: grounds and light slabs               | `#ecc8bb` | `#5a372d` |
| `--color-ponderosa` | Pine green                                         | `#2c5a43` | `#79b092` |
| `--color-turquoise` | The smallest touches only                          | `#137c7a` | `#45b3ad` |
| `--color-snow`      | A white sliver between slabs                       | `#ffffff` | `#f2f2f2` |

Link text is ink; a link is marked by its underline, which is drawn in the accent red and thickens when pointed at. The words never change color. The gold is a fill behind ink text, never text on white, and nothing turns gold on hover. Outside the textures a page shows the red and the gold and little else. Tables open with a 2px Red Rocks rule (`--rule-width`) and divide their rows with hairlines.

### Textures

Flat vector patterns in palette colors with hard edges, inline as SVG so their fills follow the color scheme. They are decoration: hidden from assistive technology, and never behind text.

- **Strata band** (`src/components/textures/StrataBand.astro`): 40px of tilted slabs across the top of the footer on every page, at the full width of the window. It stands in for the footer's rule.
- **Strata seam** (the same component, `size="seam"`): the band's run of slabs drawn out to an 8px line, the divider between Home's work and its services. At most once on a page, never directly above or below the band and never directly under the header.

The design system has two more textures the site doesn't use. Terrace, a band of 4px stepped rows, was the first divider on Home; at real size its steps read as pixel art, and the owner had it replaced with the seam (2026-11-24). Contour, map lines for a quiet ground, crowded the labels when tried behind the hero drawing.

### Work listings

`src/components/WorkPreview.astro` shows each project's desktop screenshot whole: a plate never cuts the sides of a screenshot. One taller than 16:10 is cropped from the top to that shape; a wider one keeps its own. The name's link reaches over the screenshot, so the picture opens the case study too, and the list is ruled as one table: the Red Rocks rule opens it and hairlines divide the listings.

### Type

Archivo Narrow (headings) and Archivo (text), both SIL Open Font License 1.1, copied from Fontsource 5.3.0 into `src/assets/fonts/archivo-narrow/` and `src/assets/fonts/archivo/` with their `LICENSE` files. Each has a metric-matched Arial fallback face in `tokens.css`, and both are preloaded (`src/lib/fonts.ts`). See [Typefaces](#typefaces) to change them.

### Symbol

`src/assets/brand/symbol.svg` is the ECW nameplate: ECW in Archivo Narrow Bold, knocked out of a plate, drawn in `currentColor` so it takes the color of its context. `src/components/Symbol.astro` inlines it before the wordmark in the header, hidden from assistive technology since the wordmark names the link. The favicon, the scalable icon (`/icon.svg`, which switches to dark-scheme colors), the touch icon (the nameplate on the gold) and every social image are drawn from it at build time (`src/lib/icons.ts`, `src/lib/og.ts`). Keep it one color; the site check fails on gradients, filters, text elements or a second fill.

### Home hero

`src/components/hero/HeroStorefront.astro` shows a client's shop drawn as a parts-catalog plate, with a drawing of each service coming out of it, and crop marks at the plate's corners. Each label links to its service and reuses its title. Pointing at a label or a drawing, or focusing a label, expands the drawing about the ring where its leader meets it, shows more detail, and marks the leader and the label, all in ink. On load the services come out of the shop one by one, then their leaders draw out to the labels, once, in under two seconds; visitors who prefer reduced motion see them in place. The drawing is generated; to change it, edit `scripts/storefront-art.mjs` and run:

```sh
node scripts/storefront-art.mjs
```

It writes `src/assets/brand/storefront.svg` and `src/components/hero/storefront-callouts.json` (where each label sits, and how the plate is cropped to the drawing on narrow screens, where the labels are hidden). The drawing uses two pens: a heavier contour (`sil`) round each part and a fine line for everything inside it. The label gutters are never narrower than the 24% that `src/lib/og.ts` crops off each side for the social images. Hero components are the one place animation is allowed, and only inside `@media (prefers-reduced-motion: no-preference)` (see `brand/animation`).

### Adding a token

1. Add it to `:root` in `src/styles/tokens.css`, and add its dark value inside the `@media (prefers-color-scheme: dark)` block. The site check fails a color token missing either value (`identity/scheme-parity`).
2. Name it for its role (`--color-…`), not its value, and use it through `var()`. Raw colors anywhere else fail `platform/raw-value`.
3. If it colors text, a border or a graphic on a background, add the pair to `contrastPairs` in `site-check.config.ts` (4.5 for text, 3 for everything else).
4. Run `npm run build`: the site check measures the new pair in both schemes.

## Typefaces

Fonts are free (SIL Open Font License), self-hosted and committed to the repository, at most two families. Every font name lives in `src/styles/tokens.css`. To add a typeface:

1. Pick an OFL family on [Fontsource](https://fontsource.org) that isn't banned (`bannedFonts`) or used by a portfolio site (`portfolioReferences`).
2. Install its pinned packages. The variable package exists only for variable families; skip it otherwise.

   ```sh
   npm install -D -E @fontsource/<slug>@<version> @fontsource-variable/<slug>@<version>
   ```

3. Copy the files in:

   ```sh
   node scripts/fonts.mjs <slug>
   ```

   This writes `src/assets/fonts/<slug>/`: the Latin WOFF2 the site serves (the variable file, or one static file per weight with `--weights 400,700` or `--static`), static 400 and 700 WOFF files for the social images, the `LICENSE` and a `SOURCE.txt`. It refuses a family that isn't OFL. Paste the `@font-face` rule it prints into `tokens.css`, outside `:root`.

4. Generate the metric-matched fallback face, so text shows at once in a local system font and barely moves when the web font arrives:

   ```sh
   node scripts/font-fallback.mjs <slug>
   ```

   Paste its `@font-face` rule into `tokens.css` too, and use the stack it prints in a font token, for example `--font-body: Overpass, "Overpass Fallback", Arial, sans-serif;`. Add `--fallback georgia` (or another system face) to pick the fallback yourself.

5. Preload the file used above the fold. In `src/lib/fonts.ts`, import it with `?url` and list it in `preloadFonts` (at most two files site-wide):

   ```ts
   import overpass from '../assets/fonts/overpass/overpass-latin-wght-normal.woff2?url'
   export const preloadFonts: string[] = [overpass]
   ```

6. Run `npm run build`. The site check enforces the family, file, size and preload limits, the license file and self-hosting.
7. Once the design settles on its fonts, uninstall the Fontsource packages. The committed files are what builds use.

Files under `/_astro/` (CSS, images and font files) have content-hashed names, so a changed file always gets a new URL. DigitalOcean sets the cache lifetime for a static site itself (24 hours at its CDN, 10 seconds in browsers, purged on every deploy), and a static site can't change it.

## Content

All copy lives in Markdown files under `src/content/`, separate from layout. The schemas in `src/content.config.ts` are enforced at build time, so a missing field or an over-long description fails the build with a message naming the file and field.

Write in the first person ("I"), never "we". The site check enforces this and the other copy rules above.

### Adding or editing a service

Services live in `src/content/services/<slug>.md`. The slug becomes the URL (`/services/<slug>/`). There must be exactly six services, and exactly one of them has `isEntryOffer: true`; the build fails otherwise.

```yaml
---
title: Integrations
order: 2 # position on the Services page
summary: One or two sentences for the Services page.
forWho: Who this is for.
included: [What is included, one item per entry]
notIncluded: [What is explicitly not offered]
relatedWork: [condies] # case study slugs, optional
isEntryOffer: false
seo:
  title: Integrations for small businesses # max 37 characters (the brand suffix is added)
  description: 70 to 160 characters, unique across the site.
---
Body copy in Markdown.
```

### Adding or editing a case study

Case studies live in `src/content/work/<slug>.md` (URL `/work/<slug>/`). Each needs at least one screenshot, stored in `src/assets/work/`. Every outcome must say where it comes from and when it was measured; an outcome without `source` or `measuredAt` fails the build.

```yaml
---
name: Condies
order: 2
description: One sentence on what the project is.
audience: Who it serves.
role: What I did.
client: Optional client name
liveUrl: https://condies.fyi/
screenshots:
  - image: ../../assets/work/condies-desktop.png
    alt: Describe what the screenshot shows.
    viewport: desktop # or mobile
screenshotsCapturedAt: 2026-11-11
outcomes:
  - claim: What happened, with a number.
    source: Where the number comes from.
    measuredAt: November 2026
seo:
  title: Condies snow forecast app
  description: 70 to 160 characters.
---
Body copy in Markdown.
```

To refresh a project's screenshots, run `node scripts/capture-screenshots.mjs <slug>` (no slug captures every site) and update `screenshotsCapturedAt` and the alt text. A work listing never cuts the sides of a screenshot, so a capture near 16:10 fills its plate best; a site in the script can set a narrower `desktopWidth`, a `clipHeight` and a `scale` for that. What Can I Do? is captured 1024 wide at twice the pixel density and clipped above its featured causes (owner decision 2026-11-12).

### Apostrophes and quotation marks

Write typographic apostrophes and quotation marks (’ “ ”) in front matter, and in any copy written in an `.astro` file. Markdown bodies are converted at build time; front matter is not, so a straight one there shows up beside curly ones in the body.

### Pending owner input

When copy depends on something only the owner can answer, write safe copy that doesn't depend on it, and add the question as a `pending` marker. Markers are never rendered:

```yaml
pending:
  - question: Do you have usage numbers you're comfortable publishing?
```

Site-wide questions go in the `pending` list in `src/site.config.ts`. `npm run release-check` lists every marker and fails until none remain. Builds are unaffected.

### Employers are never named

No page, metadata or structured data may name the founder's employers or include details that identify them. Describe that experience as enterprise software engineering and earlier contract engineering on federal projects. The site check scans every built file for a private list of employer names and identifying terms.

This repository is public, so that list is never committed. The site check reads it from:

- the `SITE_CHECK_PRIVATE_TERMS` environment variable, a comma-separated list (the DigitalOcean app sets it as a build-time secret; see [Hosting](#hosting)), or
- `site-check.private.json` in the project root for local builds. Git ignores this file: `{ "employerTerms": ["First term", "Second term"] }`

If neither is present, the build fails. Matches are reported as `[redacted]` with their file and line, so build logs never reveal the list.

## Contact form

The form on `/contact/` is plain HTML that posts straight to [Web3Forms](https://web3forms.com), with no JavaScript and no server code of ours. Its settings are `contactForm` in `src/site.config.ts`. For each genuine submission, Web3Forms:

- emails the owner's inbox. The subject and sender name come from `contactForm`, and replying goes to the visitor's `email` field.
- keeps a copy in the Web3Forms dashboard, under the form named `Contact`. Check there if a notification email seems to be missing. Web3Forms lists 30 days of history on the Free plan.
- redirects the visitor to `https://elevationcode.works/contact/thanks/`.

**Spam.** A hidden `botcheck` checkbox catches simple bots, and Web3Forms screens every submission on its servers. Blocked spam sends no email, and there is no spam folder to review. If spam gets through, forward the notification to support@web3forms.com and they block the sender. There is deliberately no captcha: it would need a script on the page and could challenge visitors (`contact-form` spec).

**The redirect** must be an absolute `https://` URL, and on the Free plan it only works when the form was sent from the same domain. Submitting from a local preview may therefore not return to the site. Web3Forms tells where a submission came from by the browser's referrer, so don't set `Referrer-Policy: no-referrer` on the site.

**Limits.** The Free plan accepts 250 submissions a month, then refuses new ones until the month resets. Usage is shown in the dashboard. Pro raises the limit. A refused submission, whether spam or over the limit, shows the visitor a Web3Forms page instead of ours.

**The access key** is public by design. It is in the page's HTML and can only send the owner email. If it is abused, generate a new key for the `Contact` form in the dashboard and update `contactForm.accessKey`. Moving to Pro would also allow restricting the form to `elevationcode.works`.

The site check's `contact/` rules fail the build if the form loses any of this wiring.
