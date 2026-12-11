# Full Project Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Get the portfolio deploying again, then fix the bugs, inconsistencies, dead code, and UI/UX/performance/SEO gaps found in the 2026-11-09 audit.

**Architecture:** Static Astro 7 site (MDX content collection `projects`, Tailwind 4 + daisyUI 5, `ClientRouter`, local Fonts API, Sharp images) deployed to GitHub Pages by `deploy.yml`, which is gated on `verify.yml` (type check, build, Vitest against `dist/`, Playwright on three engines). Each task is one small commit guarded by those suites.

**Tech Stack:** Astro 7.4.5, @astrojs/mdx 8, Tailwind 4.3, daisyUI 5, Zod 4, Vitest 5, Playwright 1.64, Node `>=22.23.4`.

**Spec:** This document. The "Audit findings" section is the spec; the tasks implement it. Earlier decisions in `docs/audits/2026-10-24-astro-implementation.md` and `docs/audits/2026-11-04-baseline.md` stand (keep `ClientRouter`, WebP, hover prefetch, the SVG grain, GA4 behaviour).

## How the audit was done

Read every tracked source, config, workflow, test and script file. Ran `npm run check` (0/0/0), `npm run build` (21 pages) and `npm run test:verify` (210/210) with Node 25 x64. Analysed `dist/` by script. Drove a local preview in Chromium at 1280×720 and 390×844 (screenshots, computed styles, network, tap-target sizes). Queried GitHub read-only (`gh run list`, `gh run view --log-failed`, the failure artifact, `gh pr list`, Pages settings) and the live site with `curl`/`dig`.

Not done: Playwright suites were not re-run locally, no Lighthouse run, no real-device or screen-reader pass, no Rich Results Test. Finding B1's cause is inferred from the CI trace and not yet reproduced on Linux.

## Audit findings

### A. Broken right now

| # | Finding | Evidence |
|---|---|---|
| A1 | **The live site has not deployed since 3 Oct 2026.** The last two "Deploy to GitHub Pages" runs failed (24 Oct and 6 Nov), so everything since (Astro 7.4, fonts, sitemap `lastmod`, filter URLs, swipe, CSS trim) is not live. Live HTML still reports `Astro v7.3.5` and the live sitemap still has `changefreq`/`priority`. | `gh run list --workflow deploy.yml`; `curl -sI https://victormaes.com/` → `last-modified: Sat, 03 Oct 2026` |
| A2 | **Cause of A1:** 2 tests fail on Linux in Chromium and Firefox (8 failures): `tests/browser/fonts.spec.ts:9` and `tests/browser/interactions.spec.ts:108`. Both call `document.fonts.load()` with the whole `--font-*` family list, and it rejects with `NetworkError`. The trace shows all four `.woff2` requests returned 200. The list includes Astro's generated fallback face `"Montserrat-… fallback: Arial"` whose `src` is `local("Arial")`; GitHub's Ubuntu runner has no Arial, macOS does, which is why it passes locally. | run 42206226421 log + `browser-failure-diagnostics` artifact |
| A3 | Dependabot fails on a stale evidence copy: it scans `docs/audits/evidence/astro-implementation/upgrade-only/package.json` + `package-lock.json` as a real project. | `gh run list` → "npm_and_yarn in /docs/audits/evidence/astro-implementation/upgrade-only … failure" |
| A4 | The default shell cannot run the project. `nvm` default is Node 22.23.1 arm64 (below the `>=22.23.4` floor, Astro refuses to start); `.nvmrc`'s 22.23.4 is not installed; `node_modules` holds x64 native bindings (`@rolldown/binding-darwin-x64`, `sharp-darwin-x64`) so Vitest also fails under arm64 Node. It only works with `/usr/local/bin/node` (v25.9.0 x64). | `node -v`, `ls node_modules/@rolldown` |

### B. Bugs

| # | Finding | Evidence |
|---|---|---|
| B1 | Unlayered `a { transition: color 0.3s ease }` in `global.css:145` beats every Tailwind transition utility on links (unlayered CSS wins over `@layer utilities`). Computed `transition-property` on the "Discuss a project" button, the nav links and the 404 button is `color` only, 0.3 s: their background and border snap while the text fades. | computed style in Chromium |
| B2 | Hero `<h1>` is styled by `.prose` (font-weight 800), so it renders with the EB Garamond **600** file, which is not preloaded. The preload is for the 400 file, which `/behind-the-scenes/` never uses. Result: late font swap on the largest text of 20 pages and one wasted preload. | `document.fonts` + network per page |
| B3 | About page shows the heading "Project details" above Based in / Roles / Availability (`ProjectIntro` falls back to that label when there is no synopsis). | screenshot, `ProjectIntro.astro:12` |
| B4 | About page: the hero image and the closing image are different photos sharing one generic alt, "Cinematography still by …". | `about.mdx:18,63` |
| B5 | Two orderings disagree. Home cards use a hard-coded `featuredOrder` slug list in `index.astro:14-17` (ALG, Ever Since, Bieke, Bearer, Burn, Moonlight, Vlinderman, Tears); the filmography list, prev/next links and the `ItemList` schema use `card.order` (ALG, Bearer, Ever Since, Burn, Moonlight, Vlinderman, Tears, Bieke). "Next project" does not follow the home sequence. | `index.astro`, frontmatter |
| B6 | Filmography count reads "17 projects" in HTML, then becomes "17 of 17 projects" as soon as JS runs with no filter set, and that change is announced by the `aria-live` region on every home load. "Clear filters" shows when nothing is filtered. | `work-filters.ts:14`, runtime check |
| B7 | Tap targets under the project's own 44 px rule at 390 px: hamburger 40, "Browse all work" 42, "Discuss a project" 42, 404 "Back to work" 42, BTS "View project →" 35, footer links 16, About contact socials 16. | measured |
| B8 | Four project bodies (`anna`, `felix-le-gamin-qui-traverse`, `la-belle-rosine`, `springtide`) wrap their text in a hand-written `<section class="hero">…<p class="font-serif text-lg…">`, so they render centred at 20 px/28 px while the other bodies render left-aligned at 19.2 px/32.6 px via `.project-copy > p`. | computed styles |
| B9 | `VideoEmbed` has `min-h-[200px]` on an `aspect-video` box: below ~356 px of width the poster is no longer 16:9. | `VideoEmbed.astro:12` |

### C. SEO

| # | Finding |
|---|---|
| C1 | Home `<h1>` is "Cinematographer & Director"; the name exists only inside the poster image and the nav link. |
| C2 | No project `<title>` contains the owner's name; suffixes are inconsistent ("\| Belgium Cinematography", "\| Cinematography", none). |
| C3 | `og:site_name` is `SITE_TITLE` (name + tagline) while `WebSite.name` is `SITE_NAME`. |
| C4 | Social images keep the still's aspect ratio (1200×503 … 1200×1006). Cards expect 1.91:1, so platforms crop unpredictably. |
| C5 | `og:type` is `video.other` on the 4 projects with trailers, without any `og:video` tag. |
| C6 | Project JSON-LD has no date although `year` exists for 6 films; the `BaseLayout` comment claims year is passed. Breadcrumb names are derived by string-splitting `seoTitle` instead of using the project title. |
| C7 | BTS `<h1>` is "A journey in pictures"; "Behind the Scenes" appears only in `<title>`. |
| C8 | `http://victormaes.com/` answers 200 instead of redirecting: Pages "Enforce HTTPS" is off (`https_enforced: false`). Owner setting. |

### D. Performance and efficiency

| # | Finding |
|---|---|
| D1 | Render-blocking CSS is 87.5 KB (13.4 KB gzip). About 43 KB is daisyUI `menu`/`btn`/`dropdown`/`navbar` used by one hamburger button and one four-link dropdown, and 12.7 KB is `@tailwindcss/typography` used by one `<h1>` (B2). |
| D2 | CI re-encodes ~1,890 image variants and re-downloads three browsers on every run (10 min 44 s for the last deploy attempt). Nothing is cached except npm. The runner label `ubuntu-latest` is about to move to Ubuntu 26 (annotation on the run). |
| D3 | 452 of 841 files in `src/assets` (436 MB of 753 MB) are referenced by nothing, e.g. `joopdevlinderman/stills/OG/LEFTOVER`, `pleurerdeprintemps` (no such project), `src/assets/EVER_SINCE_cover.jpg`. `docs/` is 113 MB with 77 tracked evidence images. `.git` is 2.78 GiB. Owner decision (see end). |

### E. Dead or stale

- `src/pages/_components.ts` (imported nowhere), `public/svg/arrowdown.svg` (referenced nowhere).
- Scripts referenced by nothing: `compare-image-formats`, `compare-navigation`, `compare-prefetch`, `inspect-image-layout`, `measure-astro`, `prototype-native-navigation`, `migration/order-report`, `migration/parity-baseline`.
- `tests/parity.test.ts` + `tests/fixtures/parity-baseline.json`: guards the June content-collection migration, which is finished; it now only blocks legitimate content edits.
- `global.css`: redefinition of `.overflow-hidden`; `h3`/`table`/`th`/`td` rules (no such elements exist); `.animate-bounce` in the reduced-motion block; theme colours never used (`primary`, `accent`, `info`, `success`, `error`).
- `polaroid.css:57`: fallback font "Nothing You Could Do" is never loaded.
- `FilmCard`: `target` prop (always `_self`) and `style="pointer-events: auto;"`. `BaseLayout`: `content`, `schema`, `canonical` props nobody passes. `ProjectPage`: `?? []` on fields the schema already defaults, `prev &&` on a required prop, a two-column grid whose only children span two columns.
- `404.astro` hard-codes the owner's name instead of `SITE_NAME`.
- README: says Dependabot covers "npm patch updates" (it now covers minors and GitHub Actions); "scripts/ … migration"; roadmap.

### F. Noted, no action

Grain filter (measured, rejected 4 Nov). Lightbox always fetches the 2560 px variant, but those average 75 KB. Scrapbook note titles ask for Caveat 600 with only 400 loaded (synthesised bold; changing it alters the look). `genre` duplicates `format` and `badge1` duplicates it in capitals in all 17 files (works, cosmetic).

## Global Constraints

- **Never `git push`**, never trigger a workflow, never open or close PRs. Commit locally; finish by reporting "ready for the owner to push".
- Commit identity must be `monsieurmusclaira <36666971+monsieurmusclaira@users.noreply.github.com>`. Run `git var GIT_AUTHOR_IDENT` before the first commit; if it differs, stop and report. Never pass `--author` or `-c user.*`.
- **No `Co-Authored-By` or any AI attribution** in commit messages.
- Do not write the owner's real name or `/Users/<home>` paths into new docs, commit messages or any shared surface; use `SITE_NAME` / `~/`. Site content that already carries the name is unaffected.
- Do not delete anything under `src/assets/` or `docs/audits/` except the two files named in Task 2.
- Do not invent content (years, credits, awards). Missing facts go to the owner list.
- Do not weaken or delete an assertion to get green, except assertions that encode behaviour a task changes on purpose; name each one in the commit body.
- Preserve: static output, canonical host `https://victormaes.com`, trailing-slash URLs, all 21 routes, dark theme, `#F1D74E`, reduced-motion handling, no-JS fallbacks.
- Gate for every task: `npm run check` (0/0/0) → `npm run build` → `npm run test:verify`; UI tasks also `npm run test:browser`. Task 14 runs `npm run test:browser:all`.

## Review Focus

- Linux has no Arial: any test that loads a font by the full `--font-*` list must keep passing there (Task 1 pins it).
- A link with both a `transition-*` utility and a `:hover` background must animate both; a link with no utility must still fade its colour (Task 3).
- After the header loses daisyUI, the no-JS menu (`html:not(.js)`) must still show its four links and the closed menu must not be focusable (Task 12).
- A project without `year` must emit no date in JSON-LD rather than `undefined` or `""` (Task 10).
- A 1.91:1 social crop must not cut the subject out of a 2.39:1 still or the head off the About portrait (Task 10).

---

## Task 0: Working toolchain

**Files:** none tracked.

- [ ] **Step 1:** `source ~/.nvm/nvm.sh && nvm install 22.23.4 && nvm use && node -p "process.version + ' ' + process.arch"` → `v22.23.4 arm64`. If the install is not possible, fall back to `export PATH=/usr/local/bin:$PATH` (Node 25.9.0 x64, what earlier sessions used), skip Step 2, and say so in the final report.
- [ ] **Step 2:** `npm ci` (rebuilds native bindings for the active architecture; `package-lock.json` must not change: `git status --short` stays clean).
- [ ] **Step 3:** `git status --short && git var GIT_AUTHOR_IDENT && npm run check && npm run build && npm run test:verify` → clean tree, the identity above, 0/0/0, 21 pages, 210 passed.
- [ ] **Step 4:** `npx --no-install playwright install chromium firefox webkit && npm run test:browser:all` → record pass/fail counts as the baseline. No commit.

## Task 1: Make the font tests pass on Linux (A1, A2)

**Files:**
- Modify: `tests/browser/fixtures.ts`, `tests/browser/fonts.spec.ts:9-17`, `tests/browser/interactions.spec.ts:108-110`

**Interfaces:**
- Produces: `export function primaryFamily(list: string): string` in `fixtures.ts`: returns the first comma-separated family of a CSS `font-family` value, trimmed, quotes kept (`'"EB Garamond-x", "EB Garamond-x fallback: Times New Roman", serif'` → `'"EB Garamond-x"'`).

- [ ] **Step 1: Reproduce.** If Docker is available: `docker run --rm -v "$PWD":/w -w /w mcr.microsoft.com/playwright:v1.64.1-noble bash -lc "npm ci && npm run build && npx playwright test tests/browser/fonts.spec.ts --project=chromium-desktop"` → expect `NetworkError: A network error occurred`. Afterwards run `npm ci` on the host again. If Docker is not available, record "not reproduced locally; cause inferred from CI trace" and continue.
- [ ] **Step 2: Fix.** Both tests load only the real face: `fonts.spec.ts` passes `primaryFamily(sans)` / `primaryFamily(serif)` into the two `document.fonts.load` calls; `interactions.spec.ts` replaces `getComputedStyle(el).font` with `` `${style.fontWeight} ${style.fontSize} ${primaryFamily(style.fontFamily)}` ``. `primaryFamily` runs in the page, so define it inside the `evaluate` callback or pass the computed string out and back in. Keep every existing `expect`.
- [ ] **Step 3: Pin the regression.** Add to `fonts.spec.ts`: `test('font checks do not depend on locally installed fallback fonts')`: on `/about/`, read `--font-montserrat`, assert it contains `fallback:`, assert `primaryFamily(value)` does not contain `fallback`, and assert `document.fonts.load('400 16px ' + primaryFamily(value))` resolves with length > 0.
- [ ] **Step 4: Verify.** `npm run test:browser:all -- tests/browser/fonts.spec.ts tests/browser/interactions.spec.ts` → pass on all six projects; repeat the Docker command from Step 1 if available → pass.
- [ ] **Step 5: Commit** `test: load only the primary font face so checks pass without Arial`

## Task 2: Stop Dependabot scanning evidence copies (A3)

**Files:**
- Delete: `docs/audits/evidence/astro-implementation/upgrade-only/package.json`, `…/upgrade-only/package-lock.json`
- Modify: `docs/audits/2026-10-24-astro-implementation.md` only if it links those two files (replace the link with "removed 2026-11; see commit history")

- [ ] **Step 1:** `git rm` the two files; `git grep -n "upgrade-only/package" -- docs README.md` and fix any link.
- [ ] **Step 2:** `git ls-files | grep -E '(^|/)package(-lock)?\.json$'` → only the two root files.
- [ ] **Step 3: Commit** `chore: remove evidence package manifests that Dependabot treated as a project`

## Task 3: CSS cascade fix and dead CSS (B1, B9, E)

**Files:**
- Modify: `src/styles/global.css`, `src/styles/polaroid.css:57`, `src/components/VideoEmbed.astro:12`
- Test: `tests/browser/interactions.spec.ts`

- [ ] **Step 1: Failing test** `links animate the properties their utilities name`: on `/projects/burn/`, `getComputedStyle` of `a[href="/about/#contact"].bg-secondary` has `transitionProperty` containing `background-color` and `transitionDuration` `0.2s`; a footer link (no transition utility override expected: it has `transition-colors duration-200`) reports `0.2s`; a plain body link on `/about/` (`main p a`) reports `transitionProperty` containing `color` and `0.3s`. Run under `test.use({ reducedMotion: 'no-preference' })`.
- [ ] **Step 2:** `npx playwright test -g "links animate" --project=chromium-desktop` → FAIL (`color`, `0.3s`).
- [ ] **Step 3: Implement.** Move the `a { transition: color 0.3s ease; }` rule into the existing `@layer base` block. Delete: the `.overflow-hidden` rule, the `h3, table` and `th, td` rules, `.animate-bounce` from the reduced-motion selector, the theme lines `--color-primary`, `--color-accent`, `--color-info`, `--color-success`, `--color-error` and their `-content` pairs (first confirm with `git grep -nE "(text|bg|border|outline|from|via|to)-(primary|accent|info|success|error)\b" src` → no hits). In `polaroid.css` drop `"Nothing You Could Do", `. In `VideoEmbed.astro` remove `min-h-[200px]`.
- [ ] **Step 4:** Gate + `npm run test:browser` → PASS.
- [ ] **Step 5: Commit** `fix: let transition utilities win on links; drop dead CSS`

## Task 4: Hero title font and typography plugin (B2, part of D1)

**Files:**
- Modify: `src/components/ProjectHero.astro:32-33`, `src/components/BaseHead.astro:290-292`, `src/styles/global.css:5`, `package.json`, `package-lock.json`
- Test: `tests/browser/fonts.spec.ts`

**Interfaces:**
- Produces: hero `<h1>` with explicit utilities and computed `font-size: 36px`, `line-height: 40px`, `font-weight: 600`, `margin: 0 0 32px`; no `.prose` anywhere; `@tailwindcss/typography` uninstalled. Serif preload per page type: home → `{ weight: 400, style: 'italic' }` (its `<h1>` is italic 400); every other page → `{ weight: 600, style: 'normal' }`.

- [ ] **Step 1: Capture** the current hero for comparison: screenshot the hero region of `/projects/burn/` and `/about/` at 1280×720 and 390×844 to a scratch directory outside the repo.
- [ ] **Step 2: Failing test** `the hero title's font file is preloaded`: for `/`, `/about/`, `/projects/burn/`, `/behind-the-scenes/`: wait for `document.fonts.ready`; find the loaded `FontFace` whose family matches the `<h1>`'s primary family and whose weight/style match the `<h1>`'s computed values; collect font request URLs; assert exactly two `link[rel=preload][as=font]`, that every preloaded URL was requested, and that the count of serif `FontFace` objects with status `loaded` matching the h1 is ≥ 1 while the h1 computed `fontWeight` is `400` on `/` and `600` elsewhere.
- [ ] **Step 3:** Run → FAIL (h1 weight is 800; BTS preloads a file it never uses).
- [ ] **Step 4: Implement.** Replace the `prose` wrapper class with plain layout classes and give the `<h1>` `font-serif text-4xl leading-10 font-semibold mb-8` plus its existing classes; the credit `<p>` keeps `-mt-2 mb-2` (re-check spacing against Step 1). In `BaseHead.astro` choose the serif preload from `pageType`. Remove `@plugin "@tailwindcss/typography";` and `npm uninstall @tailwindcss/typography`.
- [ ] **Step 5: Verify.** Gate + browser suite. Re-shoot Step 1 and compare: title position and size must match to the eye at both widths; adjust margins, not the test. Update the CSS size ceiling in `tests/build.test.ts` downward to (new gzip size + 1 KB).
- [ ] **Step 6: Commit** `perf: preload the font the hero title uses; drop the typography plugin`

## Task 5: About page labels and alt text (B3, B4)

**Files:**
- Modify: `src/components/ProjectIntro.astro`, `src/pages/about.mdx`
- Test: `tests/browser/pages.spec.ts`

**Interfaces:**
- Produces: `ProjectIntro` prop `heading?: string`; label is `heading ?? (synopsis ? 'Synopsis' : 'Project details')`.

- [ ] **Step 1: Failing test** `about page labels its facts and describes each image once`: `/about/` has an `<h2>` "At a glance", no text "Project details", and no two `<img>` in `main` share the same non-empty `alt`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement.** Pass `heading="At a glance"`. Open `src/assets/img/thetearsofthings/stills/TTOT_20221008_1.19.1.jpg` and `…/TTOT_20212101_1.1.1.jpg`, and write one factual alt each in the house style of the project galleries ("The Tears of Things: <what is visible>"). Remove `imageAlt` reuse on the closing `ContentPicture`.
- [ ] **Step 4:** Gate + browser suite → PASS.
- [ ] **Step 5: Commit** `fix: label the About facts and describe both stills`

## Task 6: One project order (B5)

**Files:**
- Modify: `src/pages/index.astro:13-21`, `card.order` in the 8 featured `src/content/projects/*.mdx`
- Test: `tests/projects.test.ts`

**Interfaces:**
- Produces: `card.order` is the only ordering. New values: a-long-goodbye 1, ever-since-i-have-been-flying 2, bieke-depoorter-chance-encounters 3, bearer-of-bad-news 4, burn 5, moonlight-woman 6, vlinderman 7, the-tears-of-things 8; orders 9–17 unchanged. Home shows `films.slice(0, 8)`; `FEATURED_COUNT = 8` is a named constant in `index.astro`.

- [ ] **Step 1: Failing test** in `tests/projects.test.ts`: `home cards, filmography and next links share one sequence`: parse `dist/index.html`; the hrefs of `.featured-film` equal the first 8 hrefs of `#work-list a`; and for the first 7, `dist/projects/<slug>/index.html` contains a "Next project" link to the following slug.
- [ ] **Step 2:** `npm run build && npx vitest run tests/projects.test.ts` → FAIL.
- [ ] **Step 3: Implement** the renumbering and delete `featuredOrder`, `featuredRank` and the re-sort.
- [ ] **Step 4:** Gate + `npm run test:browser` (update only assertions that pinned the old filmography order; list them in the commit body).
- [ ] **Step 5: Commit** `fix: use card.order as the single project sequence`

## Task 7: Filter count and reset (B6)

**Files:**
- Modify: `src/lib/work-filters.ts` (`apply`), `src/pages/index.astro:56` (add `hidden` to the reset button)
- Test: `tests/browser/discovery.spec.ts`

- [ ] **Step 1: Failing test** `unfiltered filmography keeps its count and hides the reset`: on `/`, after `astro:page-load`, `[data-work-count]` text is exactly `17 projects` (read the number from the item count, not a literal) and `.work-reset` is hidden; after choosing a format the text matches `/^\d+ of 17 projects$/` and the reset is visible; after reset both return.
- [ ] **Step 2:** Run → FAIL ("17 of 17 projects").
- [ ] **Step 3: Implement** in `apply`: `const active = Boolean(format || role)`; text is `` `${items.length} projects` `` when not active; set `textContent` only when it differs from the current text (so the live region stays silent on load); toggle the reset button's `hidden` with `!active`.
- [ ] **Step 4:** Gate + browser suite → PASS.
- [ ] **Step 5: Commit** `fix: keep the filmography count stable until a filter is used`

## Task 8: 44 px tap targets and current-section nav (B7)

**Files:**
- Modify: `src/components/Header.astro`, `Footer.astro`, `ProjectPage.astro` (CTA), `ScrapbookNote.astro`, `src/pages/index.astro:45`, `src/pages/404.astro`, `src/pages/about.mdx:57-59`
- Test: `tests/browser/pages.spec.ts`

**Interfaces:**
- Produces: every non-inline link and button is ≥ 44 px tall at 390 px wide. "Inline" means an `<a>` inside a `<p>` of running text. On `/projects/*` the Work link (desktop and mobile menu) carries the active colour and `aria-current="true"`; exact-match pages keep `aria-current="page"`.

- [ ] **Step 1: Failing tests.** (a) `controls meet the 44px minimum on phones`: at 390×844 on `/`, `/about/`, `/behind-the-scenes/`, `/projects/burn/`, `/missing/`, open the mobile menu, then collect every visible `a, button, select, summary` whose parent is not a `<p>` containing other text and that is not `.sr-only`/the skip link; assert `height >= 44`, reporting text and height of offenders. (b) `project pages mark Work as the current section`: on `/projects/burn/` at 1280 px, `#desktop-links a[href="/"]` has `aria-current="true"`.
- [ ] **Step 2:** Run → FAIL listing the seven offenders in B7.
- [ ] **Step 3: Implement** with `min-h-11` (+ `min-w-11` for the hamburger) and `inline-flex items-center`; in the footer reduce `gap-3` to `gap-0` on small screens so the visual rhythm stays close. Do not change desktop appearance beyond hit area. In `Header.astro` add `const inWork = pathname.startsWith('/projects/')` and use it for the Work link only.
- [ ] **Step 4:** Gate + browser suite; view `/` and `/about/` at 390 and 1280 to confirm the footer and header still look the same.
- [ ] **Step 5: Commit** `fix: 44px tap targets on phones; mark Work as current on project pages`

## Task 9: Consistent project body copy (B8)

**Files:**
- Modify: `src/content/projects/{anna,felix-le-gamin-qui-traverse,la-belle-rosine,springtide}.mdx` (body only)
- Test: `tests/content.test.ts`

- [ ] **Step 1: Failing test** `project bodies contain prose or components, not layout wrappers`: for every project MDX, the body (after the second `---`) contains no `<section` and no `class="hero`.
- [ ] **Step 2:** Run → FAIL on the four files.
- [ ] **Step 3: Implement.** Replace each wrapper with its inner text as a plain Markdown paragraph, wording unchanged.
- [ ] **Step 4:** Gate; open `/projects/anna/` and `/projects/hoge-blekker/` and confirm identical paragraph styling.
- [ ] **Step 5: Commit** `fix: render every project body through the shared copy style`

## Task 10: SEO metadata (C1–C7)

**Files:**
- Modify: `src/components/VideoCard.astro:13`, `src/components/BaseHead.astro`, `src/layouts/BaseLayout.astro`, `src/pages/projects/[slug].astro`, `src/pages/behind-the-scenes.mdx`, `seoTitle` in all 17 project MDX files, `src/pages/404.astro`
- Test: `tests/seo.test.ts`, `tests/schema.test.ts`

**Interfaces:**
- Produces:
  - Home h1: `<span class="sr-only">{SITE_NAME}, </span>Cinematographer &amp; Director`.
  - `seoTitle` rule: `<Title> — <existing descriptor> | <SITE_NAME>`; the old trailing segment (`| Belgium Cinematography` or `| Cinematography`) is replaced, titles without a pipe get the suffix appended. Keep the existing descriptor text ("Fiction Short Film", "16mm Documentary", …). Maximum 70 characters; if longer, shorten the descriptor, never the title.
  - `og:site_name` = `SITE_NAME`. `og:type` = `website` on every page.
  - Social image: 1200×630, `fit: 'cover'`, for every managed image (`getImage({ src, format: 'jpeg', width: 1200, height: 630, fit: 'cover', position })`). Confirm `fit`/`position` against the installed Astro's `getImage` types before editing. `position` defaults to centre; `BaseHead` gains prop `imagePosition?: string` and About passes `'top'`. The Person `image` keeps the uncropped portrait.
  - `BaseHead` gains prop `year?: string`; project schema emits `dateCreated: year` only when present. Breadcrumb item 2 `name` is `projectTitle` on project pages.
  - BTS hero: `title="Behind the Scenes"`, `credit="A journey in pictures"`.
  - `404.astro` title uses `SITE_NAME`.

- [ ] **Step 1: Failing tests** in `tests/seo.test.ts` / `tests/schema.test.ts`, one `it` per bullet above, reading `dist/`: home h1 text content starts with `SITE_NAME`; every project `<title>` ends with `` ` | ${SITE_NAME}` `` and is ≤ 70 chars; `og:site_name` equals `SITE_NAME`; no page has `og:type` other than `website`; every `og:image:width`/`height` pair is `1200`/`630` except the registered public image (`1800`/`800`); projects with `year` have `dateCreated === year` and projects without have no `dateCreated` key; breadcrumb name equals frontmatter `title`; BTS h1 is "Behind the Scenes".
- [ ] **Step 2:** `npm run build && npx vitest run tests/seo.test.ts tests/schema.test.ts` → new assertions FAIL.
- [ ] **Step 3: Implement.** `tests/parity.test.ts` pins the old `seoTitle`s: Task 13 deletes that test, so do Task 13's Step for `parity` first or in the same commit.
- [ ] **Step 4: Review the crops.** Open all 21 generated `og:image` files. For any crop that loses the subject, pass that project's `hero.position` keyword equivalent (`top`, `bottom`, `left`, `right`) through `imagePosition`; note each override in the commit body.
- [ ] **Step 5:** Gate + browser suite (the crawl test asserts "one meaningful H1").
- [ ] **Step 6: Commit** `seo: name in home h1 and project titles, 1.91:1 social cards, dated project schema`

## Task 11: CI speed and stability (D2)

**Files:**
- Modify: `.github/workflows/verify.yml`, `.github/workflows/deploy.yml`

**Interfaces:**
- Produces: `runs-on: ubuntu-24.04` in both workflows. Two `actions/cache` steps in `verify.yml` (use the same major the repo's other actions are on; check the latest tag with `gh api repos/actions/cache/releases/latest --jq .tag_name`):
  - after `npm ci`: path `node_modules/.astro`, key `astro-assets-${{ runner.os }}-${{ hashFiles('package-lock.json', 'astro.config.mjs') }}-${{ hashFiles('src/assets/**') }}`, restore-keys `astro-assets-${{ runner.os }}-`.
  - before browser install: path `~/.cache/ms-playwright`, key `playwright-${{ runner.os }}-${{ hashFiles('package-lock.json') }}-${{ inputs.release && 'all' || 'chromium' }}`. Keep the `playwright install --with-deps` steps (they become no-ops for binaries and still install OS packages).

- [ ] **Step 1:** Edit; validate YAML with `node -e "require('yaml').parse(require('fs').readFileSync('.github/workflows/verify.yml','utf8'))"` (and the same for `deploy.yml`).
- [ ] **Step 2:** `tests/build.test.ts` or another test may assert workflow contents: `git grep -n "verify.yml\|ubuntu" tests` and update only what the change touches.
- [ ] **Step 3:** Gate. This cannot be executed locally; say so in the final report.
- [ ] **Step 4: Commit** `ci: cache image transforms and browsers; pin the runner image`

## Task 12: Header without daisyUI components (D1)

**Files:**
- Modify: `src/components/Header.astro`, `src/styles/global.css:6-9`, `src/lib/site-navigation.ts` (only the `dropdown-open` class toggle), `tests/build.test.ts`
- Test: existing `tests/browser/interactions.spec.ts`, `pages.spec.ts` (menu, no-JS, breakpoint and focus tests)

**Interfaces:**
- Produces: `@plugin "daisyui" { themes: false; include: hero; }`. The header uses only Tailwind utilities. IDs and hooks that tests and `site-navigation.ts` rely on stay: `#site-nav`, `#menu-dropdown`, `#menu-toggle`, `#mobile-menu`, `#desktop-links`, `.navbar-center` (kept as a plain class name), `.js-menu`, `aria-expanded`, `aria-controls`. Layout equivalents: nav = `grid grid-cols-[1fr_auto_1fr] items-center min-h-16 px-2`; toggle = 44×44 `inline-flex items-center justify-center rounded-full`; menu = `absolute left-0 top-full mt-3 w-52 flex flex-col gap-1 rounded-lg p-2` with links `block rounded px-3 py-2.5 text-sm`.

- [ ] **Step 1: Capture** header screenshots (closed and open menu at 390 px; desktop at 1280 px) to a scratch directory.
- [ ] **Step 2: Failing test** in `tests/build.test.ts`: main CSS gzip ≤ 8,192 bytes and the CSS contains none of `.btn`, `.menu`, `.dropdown`, `.navbar{`, while still containing `.hero-content`.
- [ ] **Step 3:** `npm run build && npx vitest run tests/build.test.ts` → FAIL.
- [ ] **Step 4: Implement.** Rewrite the header markup with utilities, update the `html:not(.js)` rules in the component's `<style>` if they relied on daisyUI's `.dropdown-content` hiding, and make sure a closed menu is `hidden` (not merely transparent). If 8,192 is missed by a small margin after the rewrite, set the ceiling to (measured gzip + 512) and state the number in the commit body.
- [ ] **Step 5: Verify.** Gate + `npm run test:browser:all -- tests/browser/interactions.spec.ts tests/browser/pages.spec.ts`; re-shoot Step 1 and compare by eye: spacing, blur, menu position and focus rings must match.
- [ ] **Step 6: Commit** `perf: build the header from utilities and ship only daisyUI hero`

## Task 13: Remove dead code (E)

**Files:**
- Delete: `src/pages/_components.ts`, `public/svg/arrowdown.svg`, `scripts/compare-image-formats.mjs`, `scripts/compare-navigation.mjs`, `scripts/compare-prefetch.mjs`, `scripts/inspect-image-layout.mjs`, `scripts/measure-astro.mjs`, `scripts/prototype-native-navigation.mjs`, `scripts/migration/` (both files), `tests/parity.test.ts`, `tests/fixtures/parity-baseline.json`
- Modify: `src/components/FilmCard.astro`, `src/layouts/BaseLayout.astro`, `src/components/BaseHead.astro`, `src/components/ProjectPage.astro`, `src/pages/index.astro`, `README.md`

- [ ] **Step 1:** For each file to delete, `git grep -n "<basename>" -- . ':!docs'` → no reference outside itself. Docs under `docs/audits` may mention them; leave those records alone.
- [ ] **Step 2: Implement.** Remove `FilmCard`'s `target` prop, its `target={target}` attribute, the inline `pointer-events` style, and the `target="_self"` argument in `index.astro`. Remove `content`, `schema`, `canonical` from `BaseLayout` props and `schema`/`canonical` from `BaseHead` (canonical is always `Astro.url.pathname`); fix the stale "director/genre/year" comment. In `ProjectPage` drop the `?? []` fallbacks, the `prev &&` guard, and change the awards list to a plain `<ul class="w-full max-w-4xl mx-auto px-6">` with `AwardItem` losing `col-span-2`.
- [ ] **Step 3: README.** Fix: Dependabot sentence ("weekly npm minor/patch groups and GitHub Actions; majors ignored"), the `scripts/` line (drop "migration"), add a "Local setup" note that native bindings follow the Node architecture so `npm ci` must be re-run after switching Node builds, and remove the two-line Roadmap unless the owner still wants it (keep if unsure and say so).
- [ ] **Step 4:** Gate + browser suite → PASS with the Vitest count reduced by exactly the 17 parity tests.
- [ ] **Step 5: Commit** `chore: remove unused scripts, props and the finished migration's parity test`

## Task 15: Dependency refresh and Node 24 (2026-11-20 audit)

**Files:**
- Modify: `package.json`, `package-lock.json`, `.nvmrc`, `README.md` (Node version mentions)

**Interfaces:**
- Produces: latest in-range versions of every direct dependency (astro 7.4.13+, @astrojs/mdx 8.1.6+, @astrojs/sitemap 3.7.6+, tailwindcss and @tailwindcss/vite 4.3.5+, daisyui 5.8.1+, vitest 5.1.1+, @playwright/test 1.65.1+); `npm audit` reports 0 vulnerabilities. `.nvmrc` names the installed Node 24 LTS; `engines.node` is `>=24`; `@types/node` follows to `^24`. TypeScript stays on 6 (`@astrojs/check` 0.9.12 peers `^5 || ^6`).

- [ ] **Step 1:** `npm audit` → 1 moderate (astro ≤ 7.4.6). This is the failing check.
- [ ] **Step 2:** `nvm use 24`, bump with `npm install` of the named ranges, update `.nvmrc`/`engines`, then `rm -rf node_modules && npm ci` under Node 24.
- [ ] **Step 3:** `npm audit` → 0; gate + `npm run test:browser`; `npx playwright install chromium firefox webkit` if Playwright's browser revision changed.
- [ ] **Step 4: Commit** `chore(deps): patch refresh, clear the Astro advisory, move to Node 24 LTS`

## Task 16: Hero title paints without delay (2026-11-20 audit)

**Files:**
- Modify: `src/components/ProjectHero.astro`, `src/styles/global.css` (drop-in rules)
- Test: `tests/browser/pages.spec.ts`

**Interfaces:**
- Produces: the hero `<h1>` has no entrance animation (it is the LCP element on 19 pages and `drop-in` hides it for up to 1.2 s). The credit line and buttons keep `drop-in-2`/`drop-in-3`. Unused `.drop-in` rule removed if nothing else uses it.

- [ ] **Step 1: Failing test** `hero title is visible on first paint`: with `reducedMotion: 'no-preference'`, on `/projects/burn/`, `/about/` and `/behind-the-scenes/`, the `<h1>` has `getComputedStyle(h1).animationName === 'none'` and opacity `1` immediately after `DOMContentLoaded`.
- [ ] **Step 2:** Run → FAIL (`drop-in`).
- [ ] **Step 3: Implement**, gate + browser suite, then re-measure LCP on `/projects/burn/` and `/about/` against a local preview (before: 1,440 ms / 1,572 ms on the live site at desktop).
- [ ] **Step 4: Commit** `perf: paint the hero title immediately so it stops delaying LCP`

## Task 17: Load GA4 after the page settles (2026-11-20 audit)

GA4 stays (owner: analytics remain important). `gtag.js` is 509 KB uncompressed and currently starts downloading on `astro:page-load`, competing with hero images and fonts.

**Files:**
- Modify: `src/components/Analytics.astro`
- Test: `tests/browser/video-analytics.spec.ts`

**Interfaces:**
- Produces: on the first page the gtag script is inserted only after `window` `load` and an idle callback (`requestIdleCallback` with a 3 s timeout, `setTimeout(…, 1)` fallback); the `page_view` for that page is still sent once, after insertion. Route changes after the first load behave as today (script already present, one `page_view` each).

- [ ] **Step 1: Failing test** `GA4 waits until the page has loaded`: block nothing; record the request time of `googletagmanager.com/gtag/js` and the `load` event time on `/`; assert the script request starts after `load`. Existing GA4 tests keep passing unchanged.
- [ ] **Step 2:** Run → FAIL (script requested before `load`).
- [ ] **Step 3: Implement**, gate + browser suite.
- [ ] **Step 4: Commit** `perf: start GA4 after load so it never competes with first paint`

## Task 14: Final sweep (run last, after Tasks 15–17)

**Files:**
- Create: `docs/audits/2026-11-09-results.md` (text only, no images)

- [ ] **Step 1:** `npm ci && npm run check && npm test && npm run test:browser:all` → all green; record counts.
- [ ] **Step 2:** Record before/after: main CSS raw/gzip (before 87,472 / 13,357), font preloads per page type, tap-target offenders (before 7), Vitest/Playwright counts, and for each task "done", "adjusted (why)" or "skipped (why)".
- [ ] **Step 3:** List what could not be verified locally (Linux run if no Docker, CI caches, live deploy).
- [ ] **Step 4: Commit** `docs: record 2026-11-09 audit results`, then stop and report "commits are ready; pushing and deploying are owner-only", followed by the owner list below.

---

## Owner-only actions and decisions (not agent work)

1. **Push and deploy.** After Task 1 the release gate should pass on Linux; the site has been stale since 3 Oct.
2. **Turn on "Enforce HTTPS"** in the repository's Pages settings (C8).
3. **Close stale Dependabot PRs #25–#35.** Two of them (#26, #28) target a `.claude/worktrees/…` path that no longer exists; the rest predate the current lockfile.
4. **Commit identity on the remote.** 85 commits on `origin/master` are authored under an old identity, and `.mailmap` publicly maps that identity to a personal address. Fixing either means rewriting history and a force push. Decide whether to rewrite, and whether `.mailmap` should exist at all.
5. **Repo weight (D3).** 436 MB of unreferenced originals in `src/assets` and 113 MB of audit evidence in `docs/`. Recommended: move unreferenced originals to storage outside the repo and delete evidence images; a history rewrite would be needed to shrink `.git` (2.78 GiB).
6. **Missing content.** No `year` on 11 projects (Anna, Bieke Depoorter, Burning Clouds, Felix, Hoge Blekker, La Belle Rosine, Moonlight Woman, Springtide, Today We Escape, Vlinderman, World Wood Web); no credits and no body text on Bearer of Bad News; no year on the Ever Since featured award; no body text on Burn, Burning Clouds, Ever Since, The Tears of Things, Vlinderman.
7. **Title wording.** Task 10 puts `| <name>` at the end of every project title; say if you prefer another pattern.
8. **BTS on phones.** One column of 81 polaroids is a 36,000 px scroll (4.1 MB) at 390 px. Two columns would halve it at the cost of smaller photos.
9. **Lightbox and the Back button.** With a still open, Back leaves the page instead of closing the still. Making Back close it means adding a history entry per open.
10. **Analytics consent** (carried over from 4 Nov): GA4 still defaults `analytics_storage` to granted for EEA visitors.

## Self-review notes

- Every finding in A–E maps to a task or to the owner list; F is deliberately untouched.
- Order: 0 → 1 → 2 first (they unblock deployment and are independent of the rest). 3–9 are independent of each other. 10 needs the parity deletion from 13. 4 before 12 (both edit `global.css` plugin lines and the CSS ceiling). 14 last.
- Unverified assumptions the executor must confirm: A2's cause (Task 1 Step 1), `getImage` `fit`/`position` support (Task 10), the 8 KB CSS target (Task 12).
