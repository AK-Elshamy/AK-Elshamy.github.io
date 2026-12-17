# Ahmed Elshamy Portfolio (`ak-elshamy.github.io`)

Static backend engineering portfolio built with plain HTML5, CSS3, and vanilla JavaScript. No frameworks and no build step, deployed directly on GitHub Pages.

Live site: [https://ak-elshamy.github.io](https://ak-elshamy.github.io)

## Architecture

- **Theme System (`styles.css`):** Dark Plum default (`#1C0F2E` background, `#2A1844` surface, `#F7F1FF` text, `#FFB627` accent) with a persistent Light mode toggle (`#F3EEFC` background, `#FFFFFF` surface, `#6D28D9` accent) backed by `localStorage`. Semantic green and red tokens are reserved strictly for interactive simulation outcomes and always paired with icons or status labels.
- **Interactive Proofs (`index.html`, `script.js`):**
  - **Hero Concurrency Simulation:** Browser simulation of 8, 50, or 100 concurrent buyers racing for 1 remaining unit, toggling between unlocked reads (overselling below zero) and `SELECT ... FOR UPDATE` row locking synced line by line with `OrderServiceImpl.java`. The 8-buyer locked path mirrors the CI concurrency test in Cartify.
  - **Work Section Demos:** Interactive Cartify idempotency replay, PayFlow unordered deadlock vs `min/max` wallet ID lock ordering, and WorkFlow `Owner` / `Member` / `Outsider` permission matrix.
- **Dedicated Case Studies (`projects/*.html`):** Individual pages for [Cartify](projects/cartify.html), [PayFlow](projects/payflow.html), and [WorkFlow](projects/workflow.html), each featuring a 10-second summary strip, horizontally scrollable inline SVG architecture pipeline with a fixed caption, tabbed real code/payload inspector with copy buttons, engineering decisions, known limits, and local run instructions.
- **Custom 404 (`404.html`):** Backend-themed HTTP 404 JSON response page marked `noindex, nofollow` and excluded from `sitemap.xml`.

## Accessibility & Motion Rules

- **Progressive Enhancement:** Navigation wraps cleanly and remains usable with JavaScript disabled; the hero simulation falls back to a static before/after diagram, and case study inspector panels stack readably without JS.
- **Keyboard & Screen Readers:** Single `<h1>` per page, skip-to-content link, visible `:focus-visible` outlines, `aria-live` simulation updates, accessible tablists, and a hidden-until-opened `Ctrl+K` / `Cmd+K` command palette with focus trapping and `Escape` dismissal.
- **Reduced Motion:** `prefers-reduced-motion: reduce` disables Lenis smooth scrolling, GSAP scroll reveals, parallax transforms, and the desktop custom cursor, and renders simulation results immediately.
- **Responsive Layout:** Tested down to `320px` width with zero horizontal page scroll and explicit `width`/`height` attributes on WebP assets.

## GitHub Actions CI (`.github/workflows/ci.yml`)

Triggered on every push and pull request to `main`:

1. **JavaScript Syntax Check:** Runs `node --check script.js`.
2. **HTML, Link & Asset Validation:** Parses every `.html` file to verify `<!DOCTYPE html>`, `<title>`, `<main>`, `alt` attributes on every `<img>`, and that all relative links, scripts, stylesheets, and local image paths resolve to existing files.
3. **Required Metadata & Assets Check:** Verifies `sitemap.xml`, `robots.txt`, `assets/og-card.png`, and `assets/ahmed-portrait.webp` exist.
