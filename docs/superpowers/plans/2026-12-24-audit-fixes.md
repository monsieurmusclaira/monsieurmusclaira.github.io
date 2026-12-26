# Portfolio audit and fix plan, 2026-12-24

Part 1 is the audit, for the owner. Part 2 is the plan, for a local agent. The agent can skip Part 1.

# Part 1: Audit

The site is in good shape: it deploys, passes its accessibility checks and scores 100 for accessibility, best practices and SEO in Lighthouse's mobile test, with 86 to 99 for performance. Earlier audits already removed most of the dead code. What is left falls into three groups: the project does not build or test correctly on this Windows machine, full-screen stills are soft on phones, and a set of smaller layout and maintenance issues.

Method: read every source, test, script and workflow file; built and tested on Windows with Node 24.18.1; rendered the live site and local builds in Chromium at 1440 and 390 px; measured contrast, image density and layout by script; ran Lighthouse; read the public CI runs and pull requests. Not done: a real phone, a screen reader, the GA4 account, or Google Search Console.

## Findings

"Task" points to the fix in Part 2.

### Bugs

| Finding | Evidence | Task |
|---|---|---|
| **`npm run build` on Windows deletes every image and still reports success.** The prune script looks for `/` in paths, but Windows uses `\`, so no file ever counts as referenced. CI runs on Linux, so the live site is unaffected. | All 1,884 images removed; `dist` was 3.6 MB instead of 64 MB | 3 |
| The Vitest suite fails on Windows, because of the image loss above, Windows line endings, and tests that start `npx` in a way Windows does not support | 5 failed tests, plus one file that could not load | 1, 3 |
| One browser test hangs for over 4 minutes on Windows because of Playwright tracing | 18 s with tracing off | 3 |
| The GA4 browser test fails at random, about 4% of runs: it answers image requests the browser has already cancelled. Probably the "unexplained single failure" noted on 20 November. | 6 of 160 before, 1 of 300 after. That last failure had a different cause, not found. | 3 |
| Scrapbook notes on Behind the Scenes are designed tilted but render straight. The scroll reveal resets `transform`. | Computed `transform: none` | 8 |
| Opening `/#all-work` draws a yellow line across the full page width (a focus ring on a section) | Screenshot | 6 |
| On phones, "Cinematographer" runs 11 px outside its column in the credits | Measured at 390 px | 6 |

### Design and UX

| Finding | Evidence | Task |
|---|---|---|
| **Full-screen stills are enlarged on phones, so they look soft.** The page tells the browser each image is as wide as the screen, but a landscape still filling a tall phone is drawn almost four times wider. | Heroes had 0.72 image pixels per CSS pixel on a 2x phone and 0.96 on a 3x phone. The files were only 20 to 30 KB. | 4 |
| Small labels on film cards are hard to read over bright stills | Contrast as low as 2.2:1; 4.5:1 is the minimum | 5 |
| The yellow "Work" link in the header is faint over bright heroes | 4.3:1 on A Long Goodbye | 5 |
| Filmography columns start at a different place on every row, and long titles wrap into four ragged columns | Screenshot at 1440 px | 7 |
| Behind the Scenes is 36,102 px tall on a phone, about 43 screens, with no way to jump to a film | Two columns bring it to about 12,000 px | 9 |
| Two or three columns of small photos make Chrome fetch about 25 at once, because its lazy loading reaches 1,250 px past the screen | 26 images requested before any scrolling, with two phone columns | 9 |
| In Safari's engine, the second and third photo columns can start with a sliver of the previous photo and sit lower than the first | WebKit screenshots at 390 and 1280 px | 9 |
| "View all stills" sits left while everything around it is centred; a single festival sits in the left half of the page; "in distribution" is the only lowercase value in its row | Screenshots | 6 |
| Next/Previous in the photo viewer waits for each download | Neighbours are not fetched ahead | 10 |

### SEO and accessibility

| Finding | Task |
|---|---|
| 24 Behind the Scenes photos repeat their caption as alt text ("Lunch, Turkey — behind the scenes") instead of describing the picture | 13 |
| On A Long Goodbye, the owner's co-director credit is a separate, unlinked person in the structured data | 11 |
| `http://` still answers 200 instead of redirecting to `https://` | Owner |

### Dead code and maintenance

| Finding | Task |
|---|---|
| The prune script is obsolete as well as harmful. With its path bug fixed it removes 0 files, and its own header says to drop it at that point. | 3 |
| daisyUI is a dependency for two small CSS classes (about 330 bytes of output) | 12 |
| Unused: `contained` in `ContentPicture`, `navbar-start`/`navbar-end`, seven theme colours, a "1 + 1 = 2" test | 3, 12 |
| 448 of the images in `src/assets` are used by nothing (436 MB) | Owner |

### Updates and new features

| Finding | Task |
|---|---|
| `npm audit` reports 5 high-severity entries, all from one package (`domutils`). It only runs at build time, so visitors are not exposed. Dependabot fails on it because `svgo` pins an old parent package; an override clears it. | 2 |
| Astro 7.5.0 → 7.5.3, MDX, sitemap and Playwright patch releases | 2 |
| CSS scroll-driven animations can replace the scroll-reveal script. Content can then no longer stay invisible if a script fails to load. | 8 |
| The existing page transitions can also morph the "Next project" image into the next hero | 10 |

Left alone on purpose: TypeScript 7 (`@astrojs/check` has not been checked against it here), AVIF for all stills, native cross-document transitions, the film grain and GA4 loading. Earlier audits measured or decided the last four.

## Measured result

Tasks 1 to 12 were built and tested one by one on a copy of the repository on this machine, and each passed the checks before the next was added. The new browser tests were also run against the old code and failed there, as they should, except two in Task 9 that guard against side effects: photos still appear without JavaScript, and after one fails to load. Firefox passes too. In WebKit the same 10 tests fail with and without these changes, because WebKit on Windows lacks some formats and shortcuts; CI covers it on Linux. Task 13 is writing work and was not done.

| | Before | After |
|---|---|---|
| Vitest on Windows | 5 failed, 1 file not loaded | 202 passed |
| Chromium suite on Windows | 2 failed | 153 passed, 3 skipped |
| `npm audit` | 5 high | 0 |
| Phone hero sharpness, 2x screen (image px per CSS px) | 0.72 | 1.28 |
| Phone hero sharpness, 3x screen | 0.96 | 1.71 |
| Lowest card label contrast | 2.2:1 | above 4.5:1 |
| Behind the Scenes height at 390 px | 36,102 px | about 12,000 px |
| Main CSS, uncompressed | 43.0 KB | 41.7 KB |

Lighthouse, mobile, median of three runs (LCP is the time until the main content shows, on a simulated slow connection):

| Page | Performance before | after | LCP before | after |
|---|---|---|---|---|
| Home | 99 | 99 | 2.11 s | 2.11 s |
| Burn | 86 | 88 | 2.22 s | 2.21 s |
| About | 99 | 97 | 2.00 s | 2.05 s |
| Behind the Scenes | 94 | 96 | 2.94 s | 2.56 s |

**Behind the Scenes loads its photos one at a time**, those on screen first, starting half a screen ahead. Before you scroll, that is 1 image instead of 7. The cost shows when you jump far down the page: on a simulated slow connection a full phone screen of photos takes about 2.3 s to fill, one after another, instead of 1.3 s all at once (1.0 s instead of 0.35 s on ordinary 4G).

## For the owner

The agent cannot do these.

1. **Update Node.** This machine has 24.18.1; the project asks for 24.22.2 or later. Everything in this plan passed on 24.18.1, so it does not block the work.
2. **Turn on "Enforce HTTPS"** under GitHub → Settings → Pages.
3. **Push** when the agent is done. A push to `main` deploys. Dependabot PRs #51 and #52 become unnecessary.
4. **Analytics consent.** GA4 sets cookies for EU visitors without asking. This was raised in November and is still your call.
5. **A larger photo for the Behind the Scenes hero.** The current one is a 1024 px WhatsApp copy, so it is soft on every screen.
6. **Missing film facts.** 11 projects have no year, and Bearer of Bad News has no credits.
7. **LinkedIn** is in the structured data but nowhere on the page. Deliberate?
8. **The A Long Goodbye card on phones.** Readable labels need a darker band, and it covers most of the piano. Another crop or card image would solve it. You asked to be reminded of this later.
9. **Repository size.** `.git` is 2.8 GB. Moving the 448 unused originals elsewhere helps new checkouts; shrinking `.git` itself needs a history rewrite.

## Which model

Use **Muse Glimmer 1.5 INT4**. It is already set up in `pi` with a 128K context and image input, and it fits the 32 GB assigned to the GPU. NemoChonk is a 95B model: [Unsloth's guide](https://unsloth.ai/docs/models/mistral-5-nemochonk) lists its smallest build at 26.8 GB and advises a shorter context on 32 GB systems, so it would run heavily compressed with little working room.

Start one session per task, from the repository root:

```bash
pi --model gufo/muse-glimmer-1.5-30b-int4 --thinking high
```

Then send this, starting with Task 0 and raising the number each session:

```text
Read docs/superpowers/plans/2026-12-24-audit-fixes.md from the heading "Part 2: Plan" up to the first task, then only the section "Task 0". Do that task and nothing else. Stop after its commit and report the check results.
```

---

# Part 2: Plan

## How to work

You are doing one task from this file. Tasks run in order, because later patches build on earlier ones.

Each code task contains a tested patch. For each task:

1. Run `git status --short`. It must print nothing. If it prints anything, stop and report it.
2. Run `git log --oneline -3` and confirm the previous task's commit is there.
3. Read the whole task section, including the patch, so you know what changes and why.
4. Apply the patch with the command below.
5. Run the checks the task lists.
6. Commit with the message the task gives. Tick the task's box in "Progress" in the same commit.
7. Report what changed and the check results. Do not start the next task.

### Applying a patch

Run this in Git Bash from the repository root, with the task number in `N`:

```bash
N=3
PLAN=docs/superpowers/plans/2026-12-24-audit-fixes.md
sed -n "/^<!-- patch $N -->/,/^<!-- end $N -->/p" "$PLAN" | sed '1,2d' | head -n -2 > .git/task.patch
git apply --check .git/task.patch && git apply .git/task.patch && git status --short
```

If `--check` fails, the code no longer matches the plan. Open the file it names and make the same change by hand: remove the lines that start with `-`, add the lines that start with `+`. If you cannot find the lines to remove, stop and report.

### Rules

- Never `git push`, open or merge a pull request, or change GitHub settings.
- Never run `npm update` or `npm audit fix`. A blanket update pulls in a version that breaks `npm run check`.
- Change only what the task names. If you notice something else, put it in your report.
- Do not edit a test to make it pass.
- Do not invent facts about films, people, years or awards.
- Do not write the owner's personal name in new docs or commit messages. No AI attribution or `Co-Authored-By` lines.
- Keep output short: end long commands with `2>&1 | tail -15`.

### The gate

"Run the gate" means these three commands, in this order:

```bash
npm run check 2>&1 | tail -5
npm test 2>&1 | tail -15
npm run test:browser 2>&1 | tail -15
```

Expected: `0 errors, 0 warnings, 0 hints`; no failed Vitest tests; no failed browser tests. `2 skipped` or a few more in the browser run is normal.

If a check fails:

1. Read the first failure, not the last.
2. If only the test `GA4 loads automatically and route changes count once` fails, run `npx playwright test video-analytics --project=chromium-desktop --project=chromium-mobile` once. If that passes, continue and mention it.
3. Otherwise compare your files with the patch and fix the difference.
4. After two failed attempts, stop. Leave the changes uncommitted and report the failing test name and its error.

## Progress

- [x] Task 0: Branch
- [x] Task 1: Line endings and agent instructions
- [x] Task 2: Dependencies
- [x] Task 3: Windows build and tests
- [x] Task 4: Sharp stills on phones
- [x] Task 5: Readable labels over bright stills
- [x] Task 6: Alignment fixes
- [x] Task 7: Filmography rows
- [x] Task 8: Scroll reveal in CSS
- [x] Task 9: Behind the Scenes on phones
- [x] Task 10: Photo viewer and next-project transition
- [x] Task 11: Structured data
- [x] Task 12: Remove daisyUI and dead code
- [x] Task 13: Describe the Behind the Scenes photos
- [ ] Task 14: Final check

## Task 0: Branch

```bash
git switch -c audit-fixes-2026-12-24
git add docs/superpowers/plans/2026-12-24-audit-fixes.md
git commit -m "docs: add the 2026-12-24 audit and fix plan"
[ -d node_modules ] || npm ci 2>&1 | tail -3
git status --short
```

Expected: the last command prints nothing. A warning that Node 24.22.2 is required is fine; continue.

If `git status --short` printed anything other than this plan before you started, stop and report it.

## Task 1: Line endings and agent instructions

**Why:** Git on this machine checks files out with Windows line endings (CRLF). Some tests read source files and expect LF, so they fail. `AGENTS.md` gives future agent sessions the rules automatically.

1. Apply patch 1.
2. Commit:
   ```bash
   git add .gitattributes AGENTS.md docs
   git commit -m "chore: use LF everywhere and add agent instructions"
   ```
3. Rewrite the checked-out files with LF. `git reset --hard` discards uncommitted work, so the first command must print nothing before you run the second:
   ```bash
   git status --short
   git rm -r --cached -q . && git reset -q --hard
   ```

**Check:**

```bash
git status --short
git ls-files --eol | grep -c w/crlf
```

Expected: nothing, then `0`. The gate does not pass yet; that is Task 3.

<!-- patch 1 -->
~~~~diff
diff --git a/.gitattributes b/.gitattributes
new file mode 100644
--- /dev/null
+++ b/.gitattributes
@@ -0,0 +1,8 @@
+* text=auto eol=lf
+*.jpg binary
+*.jpeg binary
+*.png binary
+*.webp binary
+*.avif binary
+*.mp4 binary
+*.webm binary
diff --git a/AGENTS.md b/AGENTS.md
new file mode 100644
--- /dev/null
+++ b/AGENTS.md
@@ -0,0 +1,25 @@
+# Working on this repository
+
+Astro 7 static site, deployed to GitHub Pages. `README.md` explains the structure.
+
+## Rules
+
+- Never `git push`, open or merge a pull request, or change GitHub settings. Commit locally; the owner pushes, and a push to `main` deploys.
+- Do not run `npm update` or `npm audit fix`. Both change packages nobody asked for, and a newer `@astrojs/language-server` breaks `npm run check`. Install a named package at a named version instead.
+- Do not invent facts about films (years, credits, awards, names). Leave them out and report the gap.
+- Do not delete files in `src/assets/` or `docs/audits/`.
+- Do not weaken or skip a test to make it pass. If a change makes a test wrong on purpose, say so in the commit message.
+- Files use LF line endings.
+- No AI attribution or `Co-Authored-By` lines in commit messages.
+
+## Checks
+
+Run in this order. Every command must exit 0.
+
+```bash
+npm run check 2>&1 | tail -5          # 0 errors, 0 warnings, 0 hints
+npm test 2>&1 | tail -15              # builds to dist/, then Vitest
+npm run test:browser 2>&1 | tail -15  # Chromium, desktop and phone; needs the build above
+```
+
+Do not run `npm run test:browser:all` on Windows: WebKit there lacks AVIF and HEVC, so it always fails. CI runs all three engines on Linux.
~~~~
<!-- end 1 -->

## Task 2: Dependencies

**Why:** clears 5 high-severity audit entries and picks up patch releases. This task has commands, not a patch, because the lockfile is generated.

```bash
npm pkg set overrides.css-select=7.0.0
npm install astro@7.5.3 @astrojs/mdx@8.2.1 @astrojs/sitemap@3.7.8 2>&1 | tail -3
npm install -D @playwright/test@1.66.1 2>&1 | tail -3
npx --no-install playwright install chromium 2>&1 | tail -1
```

**Check:**

```bash
npm audit 2>&1 | tail -3
npm run check 2>&1 | tail -5
npm ls @astrojs/language-server 2>&1 | tail -3
grep -c 'binding-linux-x64-gnu\|sharp-linux-x64' package-lock.json
git status --short
```

Expected: `found 0 vulnerabilities`; 0 errors, 0 warnings, 0 hints; language-server `2.17.3`; a number above 0 (CI needs the Linux packages); only `package.json` and `package-lock.json` changed.

- If `npm audit` reports a different, newer advisory, do not fix it. Report it and continue.
- If `npm run check` fails with `convertToTsx is not a function`, the language server was updated too far. Run `git checkout package.json package-lock.json && npm ci`, then repeat the four commands exactly.

**Commit:** `chore(deps): refresh Astro and clear the domutils advisories`

## Task 3: Windows build and tests

**Why:** `npm run build` currently deletes every image on Windows. The script responsible is no longer needed, so the patch removes it. A new test takes its place: it fails if an image is missing or if one ships unused. The patch also fixes the tests that assume macOS or Linux.

1. Apply patch 3.
2. Run the gate.
3. Confirm the images survive: `find dist/_astro -name '*.webp' | wc -l` prints more than 1800.

**Commit:** `fix: stop the Windows build deleting every image, and run the tests on Windows`

From here on, every task must leave the gate passing.

<!-- patch 3 -->
~~~~diff
diff --git a/.vscode/launch.json b/.vscode/launch.json
--- a/.vscode/launch.json
+++ b/.vscode/launch.json
@@ -3,5 +3,5 @@
   "configurations": [
     {
-      "command": "./node_modules/.bin/astro dev",
+      "command": "npm run dev",
       "name": "Development server",
       "request": "launch",
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -31,5 +31,5 @@ src/
   styles/        Global CSS
   utils/         Image helpers
-scripts/         Build tooling (unused-asset pruning) and measurement scripts
+scripts/         Image manifest, build cleanup and measurement scripts
 tests/           Vitest suite and browser/ Playwright checks
 public/          Static files served as-is (includes CNAME)
@@ -44,5 +44,5 @@ nvm use          # select the pinned runtime (when using nvm)
 npm ci           # install the locked dependencies
 npm run dev      # start the local dev server
-npm run build    # build to dist/ and prune unused assets
+npm run build    # build to dist/
 npm run preview  # preview the production build locally
 npm run check    # check Astro and TypeScript contracts
@@ -54,5 +54,5 @@ npm run test:browser:all                     # all three browser engines
 ```
 
-Browser checks require a current production build. They start their own foreground preview at `127.0.0.1:4322`, leaving a preview on port 4321 available; set `PORTFOLIO_TEST_PORT` to use another free port. External requests are blocked during tests, including analytics and video providers. Failures retain screenshots and traces in `test-results/` and an HTML report in `playwright-report/`; both directories are ignored by Git. WebKit automation supplements physical-device testing.
+Browser checks require a current production build. They start their own foreground preview at `127.0.0.1:4322`, leaving a preview on port 4321 available; set `PORTFOLIO_TEST_PORT` to use another free port. External requests are blocked during tests, including analytics and video providers. Failures retain screenshots (and, in CI, traces) in `test-results/` and an HTML report in `playwright-report/`; both directories are ignored by Git. WebKit automation supplements physical-device testing.
 
 ## Content
@@ -66,5 +66,5 @@ Required text must be nonempty. Card order must be a unique positive integer. Kn
 The Astro integration generates `.astro/image-manifest.ts` from literal `/img/...` paths in source files and project frontmatter. Keep component image paths literal; missing referenced files fail with their path. The generated file is ignored by Git and recreated by development, checking, and builds. Images load through a memoized lazy lookup, and BTS metadata follows the visible board rather than every source folder.
 
-Gallery thumbnails use sizes matched to grid, wide, full, and Polaroid layouts. Each page shares one native dialog, with Previous/Next, arrow keys, a position counter, captions, and focus restoration. The full-size image loads when opened; with JavaScript disabled, the thumbnail links directly to that image. Asset pruning remains part of production builds, with checks covering thumbnails, full-size links, posters, metadata images, and CSS fonts.
+Gallery thumbnails use sizes matched to grid, wide, full, and Polaroid layouts. Each page shares one native dialog, with Previous/Next, arrow keys, a position counter, captions, and focus restoration. The full-size image loads when opened; with JavaScript disabled, the thumbnail links directly to that image. Production builds emit only referenced images. Checks cover thumbnails, full-size links, posters, metadata images, and CSS fonts, and fail if an unreferenced image ships.
 
 Project pages show the first six stills in their existing editorial order. Native `<details>` reveals the remaining photos, including without JavaScript; the shared dialog can navigate the complete sequence. Featured recognition and its photograph appear before trailers and galleries, with the photograph always visible. Project introductions use a Synopsis heading and contain no contact buttons. The closing section has one Discuss a project link; the About contact section uses `CONTACT_EMAIL` in `src/config.ts`.
diff --git a/package.json b/package.json
--- a/package.json
+++ b/package.json
@@ -12,5 +12,5 @@
     "start": "astro dev",
     "clean": "node scripts/clean-dist.mjs",
-    "build": "npm run clean && astro build && node scripts/prune-unused-assets.mjs",
+    "build": "npm run clean && astro build",
     "preview": "astro preview",
     "astro": "astro",
diff --git a/playwright.config.ts b/playwright.config.ts
--- a/playwright.config.ts
+++ b/playwright.config.ts
@@ -16,5 +16,6 @@ export default defineConfig({
     baseURL: `http://127.0.0.1:${port}`,
     reducedMotion: "reduce",
-    trace: "retain-on-failure",
+    // Tracing the 1,900-request route check stalls for minutes on Windows.
+    trace: process.env.CI ? "retain-on-failure" : "off",
     screenshot: "only-on-failure",
   },
diff --git a/scripts/prune-unused-assets.mjs b/scripts/prune-unused-assets.mjs
deleted file mode 100644
--- a/scripts/prune-unused-assets.mjs
+++ /dev/null
@@ -1,58 +0,0 @@
-// Removes image files from dist/_astro that no built HTML/CSS/JS/XML references.
-// Vite emits imported originals alongside optimized variants, including lazy
-// imports. Keep pruning until the manifest no longer emits those unused files.
-import { readdir, readFile, unlink, stat } from 'node:fs/promises';
-import { join, extname, resolve } from 'node:path';
-import { fileURLToPath } from 'node:url';
-
-const DIST = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../dist/', import.meta.url));
-const ASTRO_DIR = join(DIST, '_astro');
-const PRUNABLE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.svg', '.PNG', '.JPG', '.JPEG', '.WEBP', '.AVIF', '.SVG']);
-
-async function* walk(dir) {
-  for (const entry of await readdir(dir, { withFileTypes: true })) {
-    const path = join(dir, entry.name);
-    if (entry.isDirectory()) yield* walk(path);
-    else yield path;
-  }
-}
-
-// Gather every reference-bearing text file in dist. HTML/CSS/JSON carry
-// percent-encoded URLs (a source file named "cover (1).jpg" ships as
-// "cover%20(1)…"), so decode each file before matching raw disk filenames.
-// decodeURIComponent throws on lone `%`, so fall back to the raw text.
-function decode(text) {
-  return text.replace(/(?:%[0-9A-Fa-f]{2})+/g, (seq) => {
-    try {
-      return decodeURIComponent(seq);
-    } catch {
-      return seq;
-    }
-  });
-}
-
-let haystack = '';
-for await (const path of walk(DIST)) {
-  const ext = extname(path).toLowerCase();
-  if (['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt'].includes(ext)) {
-    const text = await readFile(path, 'utf-8');
-    haystack += text;
-    const decoded = decode(text);
-    if (decoded !== text) haystack += decoded;
-  }
-}
-
-let removed = 0;
-let freed = 0;
-for await (const path of walk(ASTRO_DIR)) {
-  if (!PRUNABLE.has(extname(path))) continue;
-  const filename = path.slice(path.lastIndexOf('/') + 1);
-  if (!haystack.includes(filename)) {
-    const { size } = await stat(path);
-    await unlink(path);
-    removed += 1;
-    freed += size;
-  }
-}
-
-console.log(`[prune-unused-assets] removed ${removed} unreferenced originals, freed ${(freed / 1024 / 1024).toFixed(0)} MB`);
diff --git a/tests/asset-pruning.test.ts b/tests/asset-pruning.test.ts
deleted file mode 100644
--- a/tests/asset-pruning.test.ts
+++ /dev/null
@@ -1,21 +0,0 @@
-import { it, expect } from 'vitest';
-import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
-import { tmpdir } from 'node:os';
-import { join, resolve } from 'node:path';
-import { execFileSync } from 'node:child_process';
-
-it('pruning retains Picture source candidates and removes unused AVIF variants', () => {
-  const root = mkdtempSync(join(tmpdir(), 'portfolio-picture-pruning-'));
-  try {
-    mkdirSync(join(root, '_astro'));
-    for (const name of ['portrait-320.avif', 'portrait-640.avif', 'portrait.webp', 'unused.avif']) {
-      writeFileSync(join(root, '_astro', name), 'image fixture');
-    }
-    writeFileSync(join(root, 'index.html'), '<picture><source type="image/avif" srcset="/_astro/portrait-320.avif 320w, /_astro/portrait-640.avif 640w"><img src="/_astro/portrait.webp" alt="Portrait"></picture>');
-    execFileSync(process.execPath, [resolve('scripts/prune-unused-assets.mjs'), root]);
-    expect(existsSync(join(root, '_astro/portrait-320.avif'))).toBe(true);
-    expect(existsSync(join(root, '_astro/portrait-640.avif'))).toBe(true);
-    expect(existsSync(join(root, '_astro/portrait.webp'))).toBe(true);
-    expect(existsSync(join(root, '_astro/unused.avif'))).toBe(false);
-  } finally { rmSync(root, { recursive: true, force: true }); }
-});
diff --git a/tests/assets.test.ts b/tests/assets.test.ts
--- a/tests/assets.test.ts
+++ b/tests/assets.test.ts
@@ -1,5 +1,5 @@
 import { describe, it, expect, beforeAll } from "vitest";
 import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
-import { join } from "node:path";
+import { basename, dirname, extname, join } from "node:path";
 
 const home = "dist/index.html";
@@ -63,5 +63,5 @@ describe("built-site asset integrity", () => {
         const raw = decode(match[1]);
         if (/^(?:https?:|data:|#)/.test(raw)) continue;
-        const path = raw.startsWith('/') ? join('dist', raw.slice(1)) : join(file.slice(0, file.lastIndexOf('/')), raw);
+        const path = raw.startsWith('/') ? join('dist', raw.slice(1)) : join(dirname(file), raw);
         if (!existsSync(path.split(/[?#]/)[0])) missing.push(`${file} -> ${raw}`);
       }
@@ -69,4 +69,16 @@ describe("built-site asset integrity", () => {
     expect(missing).toEqual([]);
   });
+  it('ships every generated image exactly because something references it', () => {
+    const files = walk('dist');
+    const text = files
+      .filter((file) => ['.html', '.css', '.js', '.xml'].includes(extname(file)))
+      .map((file) => decode(readFileSync(file, 'utf8')))
+      .join('');
+    const images = files.filter((file) => dirname(file).endsWith('_astro') && ['.webp', '.avif', '.jpeg', '.jpg', '.png', '.svg'].includes(extname(file)));
+    // Zero images means the build is broken, not clean.
+    expect(images.length).toBeGreaterThan(1000);
+    expect(images.filter((file) => !text.includes(basename(file)))).toEqual([]);
+  });
+
   it('ships no single image variant over 700 KB except the explicit allowlist', () => {
     const ALLOWED_LARGE: string[] = []; // basenames explicitly allowed to exceed the ceiling
@@ -75,5 +87,5 @@ describe("built-site asset integrity", () => {
       .filter((file) => /\.(webp|avif|jpe?g|png)$/i.test(file))
       .map((file) => ({ file, size: statSync(file).size }))
-      .filter(({ file, size }) => size > CEILING && !ALLOWED_LARGE.includes(file.split('/').pop()!));
+      .filter(({ file, size }) => size > CEILING && !ALLOWED_LARGE.includes(basename(file)));
     expect(tooLarge, `image variants over ${CEILING} bytes (add to ALLOWED_LARGE only if intentional)`).toEqual([]);
   });
diff --git a/tests/browser/device-behaviour.spec.ts b/tests/browser/device-behaviour.spec.ts
--- a/tests/browser/device-behaviour.spec.ts
+++ b/tests/browser/device-behaviour.spec.ts
@@ -44,4 +44,6 @@ test('the lightbox moves between images with a real touch swipe', async ({ brows
   const position = dialog.locator('[data-gallery-position]');
   await expect(position).toHaveText(`1 of ${count}`);
+  // The photo has no size until it loads; a touch before that lands beside it.
+  await expect.poll(() => dialog.locator('[data-gallery-image]').evaluate((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0)).toBe(true);
   const box = (await dialog.locator('[data-gallery-image]').boundingBox())!;
   const x = box.x + box.width / 2;
diff --git a/tests/browser/video-analytics.spec.ts b/tests/browser/video-analytics.spec.ts
--- a/tests/browser/video-analytics.spec.ts
+++ b/tests/browser/video-analytics.spec.ts
@@ -73,6 +73,11 @@ async function productionHost(page: import('@playwright/test').Page, baseURL: st
   await page.route('https://victormaes.com/**', async (route) => {
     const request = new URL(route.request().url());
-    const response = await route.fetch({ url: `${baseURL}${request.pathname}${request.search}`, headers: { ...route.request().headers(), host: new URL(baseURL).host } });
-    await route.fulfill({ response });
+    try {
+      const response = await route.fetch({ url: `${baseURL}${request.pathname}${request.search}`, headers: { ...route.request().headers(), host: new URL(baseURL).host } });
+      await route.fulfill({ response });
+    } catch (error) {
+      // A page change or the end of the test cancels image requests still in flight.
+      if (!/disposed|closed|Test ended/.test(String(error))) throw error;
+    }
   });
   await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.__mockGaLoaded = true;' }));
diff --git a/tests/build.test.ts b/tests/build.test.ts
--- a/tests/build.test.ts
+++ b/tests/build.test.ts
@@ -138,12 +138,14 @@ describe("typed analytics environment (astro:env)", () => {
     const { join } = await import("node:path");
     const outDir = mkdtempSync(join(tmpdir(), "portfolio-env-"));
-    // Minimal env: Vitest leaks PROD/DEV/MODE variables that would change the build.
-    const env: NodeJS.ProcessEnv = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "production" };
+    // Vitest leaks PROD/DEV/MODE variables that would change the build. Drop those
+    // and keep the rest: Windows cannot start Node without SystemRoot, TEMP, etc.
+    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production" };
+    for (const name of ["PROD", "DEV", "MODE", "SSR", "BASE_URL", "TEST", "VITEST", "PORTFOLIO_ANALYTICS_DISABLED"]) delete env[name];
     if (value !== undefined) env.PORTFOLIO_ANALYTICS_DISABLED = value;
     try {
       // Async so Vitest's timeout can fire; generous buffer so a cold image cache's verbose log cannot ENOBUFS.
-      await promisify(execFile)("npx", ["astro", "build", "--outDir", outDir], { env, maxBuffer: 64 * 1024 * 1024 });
+      await promisify(execFile)(process.execPath, ["node_modules/astro/bin/astro.mjs", "build", "--outDir", outDir], { env, maxBuffer: 64 * 1024 * 1024 });
     } catch (error: any) {
-      throw new Error(`astro build failed: ${String(error.stderr ?? error.message).slice(-1500)}${String(error.stdout ?? "").slice(-1500)}`);
+      throw new Error(`astro build failed: ${error.stderr ?? error.message}${error.stdout ?? ""}`);
     }
     const page = readFileSync(join(outDir, "index.html"), "utf-8");
diff --git a/tests/smoke.test.ts b/tests/smoke.test.ts
deleted file mode 100644
--- a/tests/smoke.test.ts
+++ /dev/null
@@ -1,7 +0,0 @@
-import { describe, it, expect } from "vitest";
-
-describe("test harness", () => {
-  it("runs", () => {
-    expect(1 + 1).toBe(2);
-  });
-});
~~~~
<!-- end 3 -->

## Task 4: Sharp stills on phones

**Why:** `sizes="100vw"` tells the browser an image is as wide as the screen. These images use `object-cover` in tall boxes, so on a phone they are drawn much wider and the chosen file is too small. `coverSizes()` works out the real drawn width from the image's proportions and the box height (100vh for heroes, 70vh for cards on phones, 60vh for "Next project"). The `190vw` cap is deliberate: without it, the main content on phones appeared about 0.5 s later.

1. Apply patch 4.
2. Run the gate. The new test `full-bleed stills are sharp on a 2x phone` must pass.

**Commit:** `fix: serve sharp full-bleed stills on phones`

<!-- patch 4 -->
~~~~diff
diff --git a/src/components/FilmCard.astro b/src/components/FilmCard.astro
--- a/src/components/FilmCard.astro
+++ b/src/components/FilmCard.astro
@@ -2,4 +2,5 @@
 import { Image } from 'astro:assets';
 import { resolveImage } from '../utils/images';
+import { coverSizes, coverWidths } from '../lib/gallery-layout';
 interface Props {
   title: string;
@@ -16,4 +17,5 @@ interface Props {
 const { title, img, alt, imageposition, desc, role, url, badge1, badge2, loading = 'lazy' } = Astro.props;
 const slug = url?.split('/').filter(Boolean).pop();
+const image = await resolveImage(img);
 ---
 <a href={url}
@@ -23,10 +25,10 @@ const slug = url?.split('/').filter(Boolean).pop();
   <div class="z-0 h-full w-full absolute top-0 overflow-hidden" transition:name={`hero-${slug}`}>
     <Image
-      src={await resolveImage(img)}
+      src={image}
       alt={alt ?? ''}
       class="w-full h-full object-cover transition-transform duration-1400 ease-out group-hover:scale-105"
       style={`object-position: ${imageposition || '50% 50%'}`}
-      widths={[768, 1080, 1440, 2560]}
-      sizes="100vw"
+      widths={coverWidths}
+      sizes={coverSizes(image, 100, 70)}
       loading={loading}
       fetchpriority={loading === 'eager' ? 'high' : 'auto'}
diff --git a/src/components/NextProject.astro b/src/components/NextProject.astro
--- a/src/components/NextProject.astro
+++ b/src/components/NextProject.astro
@@ -2,4 +2,5 @@
 import { Image } from 'astro:assets';
 import { resolveImage } from '../utils/images';
+import { coverSizes, coverWidths } from '../lib/gallery-layout';
 interface Props { title: string; url: string; image: string; imageposition?: string; }
 const { title, url, image, imageposition } = Astro.props;
@@ -17,6 +18,6 @@ const resolved = await resolveImage(image);
     class="absolute inset-0 w-full h-full object-cover transition-transform duration-1400 ease-out group-hover:scale-105"
     style={`object-position: ${imageposition || '50% 50%'}`}
-    widths={[768, 1080, 1440, 2560]}
-    sizes="100vw"
+    widths={coverWidths}
+    sizes={coverSizes(resolved, 60)}
     loading="lazy"
   />
diff --git a/src/components/ProjectHero.astro b/src/components/ProjectHero.astro
--- a/src/components/ProjectHero.astro
+++ b/src/components/ProjectHero.astro
@@ -2,4 +2,5 @@
 import { Image } from 'astro:assets';
 import { resolveImage } from '../utils/images';
+import { coverSizes, coverWidths } from '../lib/gallery-layout';
 interface Props {
   title: string;
@@ -12,14 +13,15 @@ interface Props {
 const { title, heroImage, imageposition, alt, credit, scrollTarget = 'main' } = Astro.props;
 const slug = Astro.url.pathname.split('/').filter(Boolean).pop();
+const image = await resolveImage(heroImage);
 ---
 <div class="min-h-dvh w-full relative flex flex-col justify-end">
     <div class="z-0 absolute inset-0" transition:name={`hero-${slug}`}>
         <Image
-        src={await resolveImage(heroImage)}
+        src={image}
         alt={alt}
         class="w-full h-full object-cover"
         style={`object-position: ${imageposition || '50% 50%'}`}
-        widths={[768, 1080, 1440, 2560]}
-        sizes="100vw"
+        widths={coverWidths}
+        sizes={coverSizes(image, 100)}
         loading="eager"
         fetchpriority="high"
diff --git a/src/lib/gallery-layout.ts b/src/lib/gallery-layout.ts
--- a/src/lib/gallery-layout.ts
+++ b/src/lib/gallery-layout.ts
@@ -8,2 +8,16 @@ export const gallerySizes = {
 // Match the board's clamped padding, capped columns, 30px gaps and 13px frame.
 export const polaroidSizes = '(max-width: 560px) calc(min(380px, 100vw - max(32px, 10vw)) - 26px), (max-width: 1024px) calc((min(760px, 90vw) - 30px) / 2 - 26px), calc((min(1180px, 90vw) - 60px) / 3 - 26px)';
+
+/** Widths for full-bleed `object-cover` images. */
+export const coverWidths = [768, 1080, 1440, 1920, 2560];
+
+/**
+ * `sizes` for an image that covers a box as wide as the viewport and `vh` tall.
+ * A landscape still in a tall phone box is drawn far wider than the screen, so
+ * `100vw` makes the browser pick a file that is then enlarged and looks soft.
+ * The 190vw cap trades some of that sharpness for speed on narrow screens.
+ */
+export function coverSizes(image: { width: number; height: number }, vh: number, phoneVh = vh) {
+  const slot = (height: number) => `max(100vw, min(190vw, ${Math.round((height * image.width) / image.height)}vh))`;
+  return phoneVh === vh ? slot(vh) : `(max-width: 639px) ${slot(phoneVh)}, ${slot(vh)}`;
+}
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
new file mode 100644
--- /dev/null
+++ b/tests/browser/design.spec.ts
@@ -0,0 +1,23 @@
+import { test, expect } from './fixtures';
+
+test('full-bleed stills are sharp on a 2x phone', async ({ browser, baseURL }) => {
+  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
+  await context.route('**/*', (route) => new URL(route.request().url()).origin === new URL(baseURL!).origin ? route.continue() : route.abort());
+  const page = await context.newPage();
+  try {
+    for (const [path, selector] of [['/', '.featured-film img'], ['/projects/burn/', 'main img'], ['/about/', 'main img']]) {
+      await page.goto(`${baseURL}${path}`);
+      const image = page.locator(selector).first();
+      await image.scrollIntoViewIfNeeded();
+      await expect.poll(() => image.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
+      // Image pixels per CSS pixel, for the size `object-cover` really draws.
+      const density = await image.evaluate((el) => {
+        const img = el as HTMLImageElement;
+        const box = img.getBoundingClientRect();
+        const file = img.srcset.split(',').map((value) => value.trim().split(' ')).find(([url]) => new URL(url, location.href).href === img.currentSrc)!;
+        return parseInt(file[1], 10) / Math.max(box.width, box.height * (img.naturalWidth / img.naturalHeight));
+      });
+      expect(density, path).toBeGreaterThan(1.2);
+    }
+  } finally { await context.close(); }
+});
~~~~
<!-- end 4 -->

## Task 5: Readable labels over bright stills

**Why:** the dark gradient behind film card text is too weak for bright stills. The patch strengthens the gradient, adds a soft text shadow and makes the header bar darker.

1. Apply patch 5.
2. Run the gate. The new test measures real pixels behind each label and needs 4.5:1.

If the owner later adds a brighter still and this test fails, make the gradient darker (`via-neutral/85`); do not lower the 4.5 limit.

**Tell the owner in your report:** on phones the darker band covers most of the piano in the A Long Goodbye card. Moving that still up (`card.position` in its project file) or choosing another card image is their call.

**Commit:** `fix: keep film card and header labels readable over bright stills`

<!-- patch 5 -->
~~~~diff
diff --git a/src/components/FilmCard.astro b/src/components/FilmCard.astro
--- a/src/components/FilmCard.astro
+++ b/src/components/FilmCard.astro
@@ -38,14 +38,14 @@ const image = await resolveImage(img);
   <svg class="grain absolute top-0 z-10 w-full h-full" aria-hidden="true"></svg>
 
-  <div class="absolute w-full p-7 sm:p-10 pt-24 sm:pt-32 bottom-0 z-20 bg-linear-to-t from-neutral/85 via-neutral/40 to-transparent transition-all duration-500 group-hover:from-neutral/95">
+  <div class="absolute w-full p-7 sm:p-10 pt-24 sm:pt-32 bottom-0 z-20 bg-linear-to-t from-neutral/95 via-neutral/85 via-60% to-transparent [text-shadow:0_1px_6px_rgb(0_0_0/0.7)]">
     {role && <p class="font-sans text-xs tracking-[0.2em] uppercase text-secondary mb-2">{role}</p>}
     <h2 class="text-4xl text-warning">{title}</h2>
     <p class="text-base text-base-100 italic mt-1">{desc}</p>
     {(badge1 || badge2) && (
-      <p class="mt-3 font-sans text-xs tracking-widest uppercase text-base-100/70">
+      <p class="mt-3 font-sans text-xs tracking-widest uppercase text-base-100/85">
         {[badge1, badge2].filter(Boolean).join(' · ')}
       </p>
     )}
-    <p class="mt-4 text-xs tracking-widest uppercase text-base-100/60 group-hover:text-secondary transition-colors duration-300 font-sans">
+    <p class="mt-4 text-xs tracking-widest uppercase text-base-100/85 group-hover:text-secondary transition-colors duration-300 font-sans">
       View project <span class="inline-block transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
     </p>
diff --git a/src/components/Header.astro b/src/components/Header.astro
--- a/src/components/Header.astro
+++ b/src/components/Header.astro
@@ -21,5 +21,5 @@ const menuLink = (href?: string) =>
 <header class="fixed top-0 z-50 w-full transition-transform duration-300 focus-within:transition-none" id="site-nav">
 <site-navigation style="display: contents">
-<nav class="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center bg-black/60 p-2 backdrop-blur-xs" aria-label="Main">
+<nav class="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center bg-black/75 p-2 backdrop-blur-xs" aria-label="Main">
   <div class="navbar-start flex items-center">
     <!-- Mobile: hamburger (real disclosure — aria-expanded/controls toggled by script) -->
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -22,2 +22,49 @@ test('full-bleed stills are sharp on a 2x phone', async ({ browser, baseURL }) =
   } finally { await context.close(); }
 });
+
+test('small film card labels keep 4.5:1 contrast over every still', async ({ page }) => {
+  await page.goto('/');
+  for (const card of await page.locator('.featured-film').all()) {
+    await card.scrollIntoViewIfNeeded();
+    await card.locator('img').evaluate((img) => (img as HTMLImageElement).decode());
+    for (const label of [card.locator('p').first(), card.locator('p').last()]) {
+      await label.evaluate((el) => el.scrollIntoView({ block: 'center' }));
+      const box = await label.evaluate((el) => {
+        const range = document.createRange();
+        range.selectNodeContents(el);
+        const { x, y, width, height } = range.getBoundingClientRect();
+        return { x, y, width, height };
+      });
+      const colour = await label.evaluate((el) => getComputedStyle(el).color);
+      // Photograph the still behind the label with the text itself hidden.
+      await label.evaluate((el) => { (el as HTMLElement).style.visibility = 'hidden'; });
+      const shot = (await page.screenshot({ clip: box })).toString('base64');
+      await label.evaluate((el) => { (el as HTMLElement).style.visibility = ''; });
+      const contrast = await page.evaluate(async ({ shot, colour }) => {
+        const img = new Image();
+        img.src = `data:image/png;base64,${shot}`;
+        await img.decode();
+        const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
+        const context = canvas.getContext('2d', { willReadFrequently: true })!;
+        const read = () => context.getImageData(0, 0, img.width, img.height).data;
+        const luminance = (data: Uint8ClampedArray, i: number) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, channel) => {
+          const value = data[i + channel] / 255;
+          return sum + weight * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
+        }, 0);
+        context.drawImage(img, 0, 0);
+        const behind = read();
+        context.fillStyle = colour;
+        context.fillRect(0, 0, img.width, img.height);
+        const text = read();
+        const ratios: number[] = [];
+        for (let i = 0; i < behind.length; i += 4) {
+          const [low, high] = [luminance(behind, i), luminance(text, i)].sort((a, b) => a - b);
+          ratios.push((high + 0.05) / (low + 0.05));
+        }
+        // Ignore the brightest 5% of film grain.
+        return ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.05)];
+      }, { shot, colour });
+      expect(contrast, `${await card.getAttribute('href')}: ${await label.textContent()}`).toBeGreaterThanOrEqual(4.5);
+    }
+  }
+});
~~~~
<!-- end 5 -->

## Task 6: Alignment fixes

**Why:** small, visible misalignments. The patch widens the credits label column, centres the "View all stills" button and single-festival lists, capitalises the status value, avoids a lone last word in short centred text, and hides the focus ring on sections that are only jump targets. Buttons and links keep their focus ring.

1. Apply patch 6.
2. Run the gate.

**Commit:** `fix: align credits, gallery button, single festivals and jump targets`

<!-- patch 6 -->
~~~~diff
diff --git a/src/components/CreditsItem.astro b/src/components/CreditsItem.astro
--- a/src/components/CreditsItem.astro
+++ b/src/components/CreditsItem.astro
@@ -5,5 +5,5 @@ const { crewfunction, crewnames = [] } = Astro.props;
 <div
   data-credit-group
-  class="grid grid-cols-[minmax(6.5rem,0.85fr)_minmax(0,1.15fr)] gap-x-5 border-t border-base-100/10 pt-4"
+  class="grid grid-cols-[minmax(8.5rem,0.85fr)_minmax(0,1.15fr)] gap-x-4 border-t border-base-100/10 pt-4"
 >
   <dt class="text-right pt-0.5">
diff --git a/src/components/FestivalList.astro b/src/components/FestivalList.astro
--- a/src/components/FestivalList.astro
+++ b/src/components/FestivalList.astro
@@ -4,10 +4,10 @@ const { items = [] } = Astro.props;
 ---
 <ul
-  class="w-full max-w-3xl mx-auto px-6 columns-1 md:columns-2 gap-x-16"
+  class:list={['w-full max-w-3xl mx-auto px-6', items.length > 1 && 'md:columns-2 gap-x-16']}
   data-aos="fade-up"
   data-aos-duration="600"
 >
   {items.map((name) => (
-    <li class="font-sans text-base font-light text-base-100/80 break-inside-avoid mb-2 text-center md:text-left">
+    <li class:list={['font-sans text-base font-light text-base-100/80 break-inside-avoid mb-2 text-center', items.length > 1 && 'md:text-left']}>
       {name}
     </li>
diff --git a/src/components/ProjectGallery.astro b/src/components/ProjectGallery.astro
--- a/src/components/ProjectGallery.astro
+++ b/src/components/ProjectGallery.astro
@@ -17,5 +17,5 @@ const gridClass = 'hero-content grid w-full grid-cols-1 md:grid-cols-2 gap-x-3 g
   {remaining.length > 0 && (
     <details data-gallery-expansion class="max-w-6xl mx-auto mt-8">
-      <summary class="gallery-expansion-control mx-4">
+      <summary class="gallery-expansion-control mx-auto">
         <span class="gallery-show">View all {gallery.length} stills</span>
         <span class="gallery-hide">Show fewer stills</span>
diff --git a/src/components/ProjectIntro.astro b/src/components/ProjectIntro.astro
--- a/src/components/ProjectIntro.astro
+++ b/src/components/ProjectIntro.astro
@@ -12,5 +12,5 @@ const padding = synopsis ? 'py-16 sm:py-24' : 'py-12 sm:py-16';
     </h2>
     {synopsis && (
-      <p class="font-serif text-xl sm:text-2xl leading-relaxed text-base-100/90">
+      <p class="font-serif text-xl sm:text-2xl leading-relaxed text-base-100/90 text-pretty">
         {synopsis}
       </p>
diff --git a/src/components/ProjectPage.astro b/src/components/ProjectPage.astro
--- a/src/components/ProjectPage.astro
+++ b/src/components/ProjectPage.astro
@@ -34,5 +34,5 @@ const introItems: IntroFact[] = [
   { label: "Role", value: data.role },
   { label: "Director", value: data.director },
-  ...(data.card.badge2 ? [{ label: 'Status', value: data.card.badge2.toLowerCase() }] : []),
+  ...(data.card.badge2 ? [{ label: 'Status', value: data.card.badge2.charAt(0) + data.card.badge2.slice(1).toLowerCase() }] : []),
 ];
 // Credits are stored as a flat list in which a non-empty `function` opens a
@@ -184,5 +184,5 @@ for (const spec of specs) {
   <div class="hero-content flex-col max-w-2xl mx-auto text-center">
     <h2 id="project-contact-heading" class="font-sans text-sm tracking-[0.2em] uppercase text-base-100/60 pb-5">Start a project</h2>
-    <p class="font-serif text-xl sm:text-2xl text-base-100/90">Interested in working together? Get in touch to discuss your next production.</p>
+    <p class="font-serif text-xl sm:text-2xl text-base-100/90 text-balance">Interested in working together? Get in touch to discuss your next production.</p>
     <a href="/about/#contact" class="mt-7 inline-flex min-h-11 items-center rounded-sm border border-secondary bg-secondary px-5 py-3 font-sans text-xs tracking-[0.16em] uppercase text-neutral transition-colors duration-200 hover:bg-transparent hover:text-secondary focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-secondary focus-visible:outline-offset-2">Discuss a project <span class="ml-2" aria-hidden="true">&rarr;</span></a>
   </div>
diff --git a/src/components/ScrapbookNote.astro b/src/components/ScrapbookNote.astro
--- a/src/components/ScrapbookNote.astro
+++ b/src/components/ScrapbookNote.astro
@@ -7,5 +7,5 @@ const { title, subtitle, variant, href } = Astro.props;
         {title}
     </h2>
-    {subtitle && <p class="note-sub">{subtitle}</p>}
+    {subtitle && <p class="note-sub text-balance">{subtitle}</p>}
     {href && (
         <a href={href} class="note-sub mt-2 inline-flex min-h-11 items-center text-inherit underline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
diff --git a/src/styles/global.css b/src/styles/global.css
--- a/src/styles/global.css
+++ b/src/styles/global.css
@@ -122,4 +122,9 @@ to {
     outline-offset: 2px;
   }
+
+  /* Jump targets (#main, #all-work) take focus for screen readers; they are not controls. */
+  [tabindex="-1"]:focus-visible {
+    outline: none;
+  }
 }
 
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -69,2 +69,18 @@ test('small film card labels keep 4.5:1 contrast over every still', async ({ pag
   }
 });
+
+test('credit labels fit their column', async ({ page }) => {
+  await page.goto('/projects/burn/');
+  const overflowing = await page.locator('[data-credit-group] dt').evaluateAll((cells) => cells.filter((cell) => {
+    const range = document.createRange();
+    range.selectNodeContents(cell.querySelector('span')!);
+    return range.getBoundingClientRect().width > cell.getBoundingClientRect().width;
+  }).map((cell) => cell.textContent?.trim()));
+  expect(overflowing).toEqual([]);
+});
+
+test('jumping to the filmography draws no focus line across the page', async ({ page }) => {
+  await page.goto('/#all-work');
+  await expect(page.locator('#all-work')).toBeFocused();
+  expect(await page.locator('#all-work').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
+});
~~~~
<!-- end 6 -->

## Task 7: Filmography rows

**Why:** each row was a flexible line, so columns started in a different place per film. Rows are now a two-column grid: title with role and director below it on the left, format, year and status on the right. Phones keep the stacked layout.

1. Apply patch 7.
2. Run the gate.

**Commit:** `fix: line up the filmography rows`

<!-- patch 7 -->
~~~~diff
diff --git a/src/pages/index.astro b/src/pages/index.astro
--- a/src/pages/index.astro
+++ b/src/pages/index.astro
@@ -53,9 +53,11 @@ const featuredFilms = films.slice(0, FEATURED_COUNT);
         {films.map((f) => (
           <li data-work-item data-format={f.format} data-role={f.role}>
-            <a href={`/projects/${f.slug}/`} class="group flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4 py-4 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-secondary">
+            <a href={`/projects/${f.slug}/`} class="group grid gap-x-6 gap-y-0.5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-secondary">
               <span class="text-xl text-warning group-hover:text-secondary transition-colors duration-300">{f.title}</span>
-              <span class="font-sans text-xs tracking-[0.14em] uppercase text-secondary/80">{f.role}</span>
-              <span class="text-sm italic text-muted">{f.desc && <>{f.desc}<br /></>}Directed by {f.director}</span>
-              <span class="sm:ml-auto font-sans text-xs tracking-widest uppercase text-base-100/60 group-hover:text-base-100/70 transition-colors duration-300">
+              <span class="flex flex-col gap-x-4 gap-y-0.5 sm:row-start-2 sm:flex-row sm:flex-wrap sm:items-baseline">
+                <span class="font-sans text-xs tracking-[0.14em] uppercase text-secondary/80">{f.role}</span>
+                <span class="text-sm italic text-muted">{[f.desc, `Directed by ${f.director}`].filter(Boolean).join(' · ')}</span>
+              </span>
+              <span class="font-sans text-xs tracking-widest uppercase text-base-100/60 sm:col-start-2 sm:row-start-1 sm:text-right">
                 {[f.badge1, f.year, f.badge2].filter(Boolean).join(' · ')}
               </span>
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -85,2 +85,13 @@ test('jumping to the filmography draws no focus line across the page', async ({
   expect(await page.locator('#all-work').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
 });
+
+test('filmography rows share one right edge and keep titles on one line', async ({ page }) => {
+  test.skip(page.viewportSize()!.width < 640, 'Phones stack each row.');
+  await page.goto('/');
+  const rows = await page.locator('#work-list a').evaluateAll((links) => links.map((link) => {
+    const [title, , meta] = [...link.children].map((el) => el.getBoundingClientRect());
+    return { right: Math.round(meta.right), titleHeight: title.height, sameLine: Math.abs(title.bottom - meta.bottom) < 12 };
+  }));
+  expect(new Set(rows.map((row) => row.right)).size).toBe(1);
+  expect(rows.every((row) => row.titleHeight < 40 && row.sameLine)).toBe(true);
+});
~~~~
<!-- end 7 -->

## Task 8: Scroll reveal in CSS

**Why:** the reveal script hides content until JavaScript shows it, and its `transform` cancels the tilt of the scrapbook notes. CSS scroll-driven animation does the same job without a script. Browsers without support show the content straight away.

The `data-aos` attributes stay: the new CSS uses them. `data-aos-duration` no longer has an effect and can stay too.

1. Apply patch 8.
2. Run the gate.

**Tell the owner in your report:** the fade now follows the scroll position instead of playing over a fixed time, so it feels slightly different.

**Commit:** `refactor: reveal on scroll with CSS instead of JavaScript`

<!-- patch 8 -->
~~~~diff
diff --git a/src/layouts/BaseLayout.astro b/src/layouts/BaseLayout.astro
--- a/src/layouts/BaseLayout.astro
+++ b/src/layouts/BaseLayout.astro
@@ -59,40 +59,6 @@ const description = Astro.props.description || Astro.props.frontmatter?.descript
       <GalleryDialog />
 
-      <!-- Scroll reveal. Replaces the AOS package: the site only ever uses
-           fade-up with three durations and no delays, so a small
-           IntersectionObserver does the whole job. The [data-aos] attributes
-           are kept so the no-JS and reduced-motion guards in global.css
-           (and all call sites) continue to work untouched. -->
-      <style is:global>
-        html.js [data-aos="fade-up"] {
-          opacity: 0;
-          transform: translate3d(0, 100px, 0);
-          transition-property: opacity, transform;
-          transition-duration: 800ms;
-          transition-timing-function: cubic-bezier(0.215, 0.61, 0.355, 1);
-        }
-        html.js [data-aos="fade-up"][data-aos-duration="500"] { transition-duration: 500ms; }
-        html.js [data-aos="fade-up"][data-aos-duration="600"] { transition-duration: 600ms; }
-        html.js [data-aos="fade-up"][data-aos-duration="800"] { transition-duration: 800ms; }
-        html.js [data-aos="fade-up"].aos-animate { opacity: 1; transform: none; }
-      </style>
       <script>
         import '../lib/lightbox';
-        let observer: IntersectionObserver | undefined;
-        document.addEventListener('astro:page-load', () => {
-          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
-          observer ??= new IntersectionObserver((entries) => {
-            for (const entry of entries) {
-              // Reveal on entry, or if the element is already scrolled past
-              // (back-navigation with scroll restoration never intersects).
-              if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) continue;
-              entry.target.classList.add('aos-animate');
-              observer!.unobserve(entry.target);
-            }
-          }, { rootMargin: '0px 0px -80px 0px' });
-          for (const el of document.querySelectorAll('[data-aos]:not(.aos-animate)')) {
-            observer.observe(el);
-          }
-        });
       </script>
   </body>
diff --git a/src/styles/global.css b/src/styles/global.css
--- a/src/styles/global.css
+++ b/src/styles/global.css
@@ -129,20 +129,23 @@ to {
 }
 
-/* No JavaScript: AOS never runs, so its opacity:0 gate must not apply. The .js
-   class is added to <html> by an inline script in the head. */
-html:not(.js) [data-aos] {
-  opacity: 1 !important;
-  transform: none !important;
+/* Scroll reveal, in CSS only. Elements are visible by default; browsers with
+   scroll-driven animations fade them up over the first 240px they travel into
+   view. It animates `translate`, not `transform`, so an element's own rotation
+   survives (the behind-the-scenes notes are tilted). */
+@media screen and (prefers-reduced-motion: no-preference) {
+  @supports (animation-timeline: view()) {
+    [data-aos] {
+      animation: reveal linear both;
+      animation-timeline: view();
+      animation-range: cover 0px cover 240px;
+    }
+  }
+}
+
+@keyframes reveal {
+  from { opacity: 0; translate: 0 60px; }
 }
 
-/* Reduced motion: AOS hides [data-aos] elements (opacity:0) and fades them in
-   on scroll. If the user prefers reduced motion the fade is suppressed, which
-   would leave content permanently invisible. Force everything visible. */
 @media (prefers-reduced-motion: reduce) {
-  [data-aos] {
-    opacity: 1 !important;
-    transform: none !important;
-    transition: none !important;
-  }
   .drop-in-3 { animation: none !important; }
   .scroll-cue { animation: none !important; }
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -96,2 +96,26 @@ test('filmography rows share one right edge and keep titles on one line', async
   expect(rows.every((row) => row.titleHeight < 40 && row.sameLine)).toBe(true);
 });
+
+test.describe('scroll reveal', () => {
+  test.use({ reducedMotion: 'no-preference' });
+
+  test('never leaves content hidden, and keeps the notes tilted', async ({ page }) => {
+    for (const path of ['/', '/projects/burn/', '/behind-the-scenes/']) {
+      await page.goto(path);
+      const hidden = await page.evaluate(async () => {
+        const found: string[] = [];
+        for (let y = 0; y <= document.documentElement.scrollHeight; y += 300) {
+          scrollTo(0, y);
+          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
+          for (const el of document.querySelectorAll('[data-aos]')) {
+            const box = el.getBoundingClientRect();
+            if (box.width && box.bottom > 0 && box.top < innerHeight - 320 && Number(getComputedStyle(el).opacity) < 0.99) found.push(`${y}: ${el.className}`);
+          }
+        }
+        return found;
+      });
+      expect(hidden, path).toEqual([]);
+    }
+    expect(await page.locator('.scrapbook-note').first().evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
+  });
+});
~~~~
<!-- end 8 -->

## Task 9: Behind the Scenes on phones

**Why:** the page is 36,102 px tall on a phone. Two smaller columns bring it to about 12,000 px, and tapping a photo still opens it large. Links at the top jump to each production.

Two columns put many more photos near the screen, and the browser's own lazy loading would fetch about 25 of them at once. `src/lib/photo-queue.ts` loads them one at a time instead, those on screen first. Without JavaScript, the browser's lazy loading still applies.

Two things look like they could be simplified. Leave them:

- The queue measures positions itself. `IntersectionObserver` was tried, and WebKit reports wrong positions for photos at the top of a column, so some never loaded.
- `.polaroid` is `display: inline-block`. As a block, WebKit cuts off the top of the second and third column.

1. Apply patch 9.
2. Run the gate.

**Commit:** `feat: chapter links and two phone columns on Behind the Scenes`

<!-- patch 9 -->
~~~~diff
diff --git a/src/components/Polaroid.astro b/src/components/Polaroid.astro
--- a/src/components/Polaroid.astro
+++ b/src/components/Polaroid.astro
@@ -2,9 +2,14 @@
 import GalleryImage from './GalleryImage.astro';
 import { polaroidSizes } from '../lib/gallery-layout';
+import { resolveImage } from '../utils/images';
 interface Props { image: string; alt: string; caption?: string; }
 const { image, alt, caption } = Astro.props;
+const { width, height } = await resolveImage(image);
 ---
-<figure class="polaroid">
+<figure class="polaroid" style={`--photo-ratio: ${width} / ${height}`}>
   <GalleryImage image={image} alt={alt} caption={caption} sizes={polaroidSizes} widths={[384, 768, 960]} fullWidth={1200} class="polaroid-btn" />
   {caption && <figcaption>{caption}</figcaption>}
 </figure>
+<script>
+  import '../lib/photo-queue';
+</script>
diff --git a/src/components/ScrapbookNote.astro b/src/components/ScrapbookNote.astro
--- a/src/components/ScrapbookNote.astro
+++ b/src/components/ScrapbookNote.astro
@@ -1,7 +1,7 @@
 ---
-interface Props { title: string; subtitle?: string; variant?: string; href?: string; }
-const { title, subtitle, variant, href } = Astro.props;
+interface Props { id?: string; title: string; subtitle?: string; variant?: string; href?: string; }
+const { id, title, subtitle, variant, href } = Astro.props;
 ---
-<figure class={`scrapbook-note ${variant ? 'note-' + variant : ''}`} data-aos="fade-up" data-aos-duration="500">
+<figure id={id} class={`scrapbook-note scroll-mt-28 ${variant ? 'note-' + variant : ''}`} data-aos="fade-up" data-aos-duration="500">
     <h2 class="note-title">
         {title}
diff --git a/src/lib/gallery-layout.ts b/src/lib/gallery-layout.ts
--- a/src/lib/gallery-layout.ts
+++ b/src/lib/gallery-layout.ts
@@ -6,6 +6,6 @@ export const gallerySizes = {
 };
 
-// Match the board's clamped padding, capped columns, 30px gaps and 13px frame.
-export const polaroidSizes = '(max-width: 560px) calc(min(380px, 100vw - max(32px, 10vw)) - 26px), (max-width: 1024px) calc((min(760px, 90vw) - 30px) / 2 - 26px), calc((min(1180px, 90vw) - 60px) / 3 - 26px)';
+// Match the board's clamped padding, capped columns, gaps and frame.
+export const polaroidSizes = '(max-width: 560px) calc((100vw - max(32px, 10vw) - 14px) / 2 - 14px), (max-width: 1024px) calc((min(760px, 90vw) - 30px) / 2 - 26px), calc((min(1180px, 90vw) - 60px) / 3 - 26px)';
 
 /** Widths for full-bleed `object-cover` images. */
diff --git a/src/lib/photo-queue.ts b/src/lib/photo-queue.ts
new file mode 100644
--- /dev/null
+++ b/src/lib/photo-queue.ts
@@ -0,0 +1,48 @@
+/**
+ * Loads the Behind the Scenes photos one at a time, those on screen first.
+ * Chrome's own lazy loading reaches 1,250 px or more past the screen, which on
+ * this dense board meant about 25 photos at once.
+ * polaroid.css keeps a photo unloaded until its polaroid has `data-shown`.
+ *
+ * Positions are measured directly: WebKit's IntersectionObserver misplaces
+ * photos at the top of a CSS column, so some on screen were never reported.
+ */
+let busy = false;
+
+/** The unloaded photo closest to the screen, up to half a screen away. */
+function nextPhoto() {
+  let next: HTMLElement | undefined;
+  let nearest = innerHeight / 2;
+  let highest = Infinity;
+  for (const photo of document.querySelectorAll<HTMLElement>('.polaroid:not([data-shown])')) {
+    const { top, bottom } = photo.getBoundingClientRect();
+    const distance = Math.max(0, top - innerHeight, -bottom);
+    if (distance > nearest || (distance === nearest && top >= highest)) continue;
+    next = photo;
+    nearest = distance;
+    highest = top;
+  }
+  return next;
+}
+
+async function loadPhotos() {
+  if (busy) return;
+  busy = true;
+  for (let photo = nextPhoto(); photo; photo = nextPhoto()) {
+    const image = photo.querySelector('img')!;
+    const settled = new Promise((resolve) => {
+      image.addEventListener('load', resolve, { once: true });
+      image.addEventListener('error', resolve, { once: true });
+      // One stalled photo must not hold up the rest.
+      setTimeout(resolve, 3_000);
+    });
+    image.loading = 'eager';
+    photo.dataset.shown = '';
+    if (!image.complete) await settled;
+  }
+  busy = false;
+}
+
+document.addEventListener('astro:page-load', loadPhotos);
+addEventListener('scroll', loadPhotos, { passive: true });
+addEventListener('resize', loadPhotos);
diff --git a/src/pages/behind-the-scenes.mdx b/src/pages/behind-the-scenes.mdx
--- a/src/pages/behind-the-scenes.mdx
+++ b/src/pages/behind-the-scenes.mdx
@@ -22,5 +22,15 @@ export const meta = {
 <div id="bts-board" class="bts-board scroll-mt-24">
 
-  <ScrapbookNote title="A Long Goodbye" href="/projects/a-long-goodbye/" subtitle="Victor Maes & Kate Voet · 2025" variant="green" />
+  <nav class="bts-chapters" aria-label="Productions">
+    <ul>
+      <li><a href="#a-long-goodbye">A Long Goodbye</a></li>
+      <li><a href="#ever-since-i-have-been-flying">Ever Since, I Have Been Flying</a></li>
+      <li><a href="#moonlight-woman">Moonlight Woman</a></li>
+      <li><a href="#burning-clouds">Burning Clouds</a></li>
+      <li><a href="#bearer-of-bad-news">Bearer of Bad News</a></li>
+    </ul>
+  </nav>
+
+  <ScrapbookNote id="a-long-goodbye" title="A Long Goodbye" href="/projects/a-long-goodbye/" subtitle="Victor Maes & Kate Voet · 2025" variant="green" />
   <div class="bts-scatter">
     <Polaroid image="/img/alonggoodbye/bts/a-long-goodbye-bts-01.jpg" alt="Audience watching a panel beneath a large projection screen at an immersive film festival" />
@@ -62,5 +72,5 @@ export const meta = {
   </div>
 
-  <ScrapbookNote title="Ever Since, I Have Been Flying" href="/projects/ever-since-i-have-been-flying/" subtitle="Aylin Gökmen · 2022 & 2023" />
+  <ScrapbookNote id="ever-since-i-have-been-flying" title="Ever Since, I Have Been Flying" href="/projects/ever-since-i-have-been-flying/" subtitle="Aylin Gökmen · 2022 & 2023" />
   <div class="bts-scatter">
     <Polaroid image="/img/eversinceihavebeenflying/bts/IMG-20230813-WA0116.jpg" caption="Tomris, Turkey, 2022" alt="Tomris, Turkey, 2022 — behind the scenes" />
@@ -75,5 +85,5 @@ export const meta = {
   </div>
 
-  <ScrapbookNote title="Moonlight Woman" href="/projects/moonlight-woman/" subtitle="Griet Elsen · 2023" variant="blue" />
+  <ScrapbookNote id="moonlight-woman" title="Moonlight Woman" href="/projects/moonlight-woman/" subtitle="Griet Elsen · 2023" variant="blue" />
   <div class="bts-scatter">
     <Polaroid image="/img/moonlightwoman/bts/PXL_20230404_093655380.jpg" caption="Breakfast without a knife." alt="Breakfast without a knife. — behind the scenes" />
@@ -88,5 +98,5 @@ export const meta = {
   </div>
 
-  <ScrapbookNote title="Burning Clouds" href="/projects/burning-clouds/" subtitle="Yentl De Baets · 2022" variant="pink" />
+  <ScrapbookNote id="burning-clouds" title="Burning Clouds" href="/projects/burning-clouds/" subtitle="Yentl De Baets · 2022" variant="pink" />
   <div class="bts-scatter">
     <Polaroid image="/img/burningclouds/bts/_23_0667.jpg" alt="Masked Burning Clouds crew members waiting with a camera monitor inside a furnished room" />
@@ -105,5 +115,5 @@ export const meta = {
   </div>
 
-  <ScrapbookNote title="Bearer of Bad News" href="/projects/bearer-of-bad-news/" subtitle="Willkamayu Oomen · 2026" variant="green" />
+  <ScrapbookNote id="bearer-of-bad-news" title="Bearer of Bad News" href="/projects/bearer-of-bad-news/" subtitle="Willkamayu Oomen · 2026" variant="green" />
   <div class="bts-scatter">
     <Polaroid image="/img/bearerofbadnews/bts/bearer-of-bad-news-bts-01.jpeg" alt="Two crew members digging around a performer buried up to the neck in soil beside a rubble pile" />
diff --git a/src/styles/polaroid.css b/src/styles/polaroid.css
--- a/src/styles/polaroid.css
+++ b/src/styles/polaroid.css
@@ -14,15 +14,21 @@
   column-gap: 30px;
   max-width: 1180px;
-  margin: 0 auto;
+  margin: -20px auto 0; /* cancels the first photo's top margin */
 }
 @media (max-width: 1024px) { .bts-scatter { column-count: 2; max-width: 760px; } }
-@media (max-width: 560px)  { .bts-scatter { column-count: 1; max-width: 380px; } }
+/* ---- jump links to each production ---- */
+.bts-chapters ul { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 24px; max-width: 760px; margin: 0 auto; }
+.bts-chapters a { display: inline-flex; min-height: 44px; align-items: center; font-family: var(--font-caveat), cursive; font-size: 23px; color: #eff0f6; text-decoration: underline; text-underline-offset: 5px; text-decoration-color: rgb(239 240 246 / 0.35); }
+.bts-chapters a:hover { color: #f1d74e; }
 
 /* ---- the polaroid ---- */
 .polaroid {
   position: relative;
-  break-inside: avoid;
+  /* Inline blocks keep their top margin at the top of a column. As blocks, WebKit
+     cut off the tilted corner there and left a sliver of the previous photo. */
+  display: inline-block;
+  vertical-align: top;
   width: 100%;
-  margin: 0 auto 46px;
+  margin: 20px 0 26px;
   background: #f4f1ea;
   padding: 13px 13px 14px;
@@ -54,4 +60,11 @@
   filter: saturate(0.97) contrast(1.02);
 }
+/* Photos load one by one (src/lib/photo-queue.ts). A lazy image without a box is
+   never fetched, so hiding it holds it back while the frame keeps its space.
+   Without JavaScript the browser's own lazy loading applies. */
+@media screen and (scripting: enabled) {
+  .polaroid-btn { aspect-ratio: var(--photo-ratio); background: #dcd8cd; }
+  .polaroid:not([data-shown]) img { display: none; }
+}
 .polaroid figcaption {
   font-family: var(--font-caveat), cursive;
@@ -105,4 +118,12 @@
 }
 
+/* ---- two compact columns on phones ---- */
+@media (max-width: 560px) {
+  .bts-scatter { column-gap: 14px; margin-top: -14px; }
+  .bts-scatter .polaroid { margin: 14px 0 12px; padding: 7px 7px 8px; }
+  .bts-scatter .polaroid figcaption { font-size: 18px; margin-top: 8px; }
+  .bts-scatter .polaroid::before { width: 56px; height: 18px; top: -9px; }
+}
+
 /* ---- post-it chapter divider ---- */
 .scrapbook-note {
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -120,2 +120,65 @@ test.describe('scroll reveal', () => {
   });
 });
+
+test('behind the scenes has chapter links and stays compact on phones', async ({ page }) => {
+  await page.goto('/behind-the-scenes/');
+  const targets = await page.locator('.bts-chapters a').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
+  expect(targets).toHaveLength(5);
+  for (const target of targets) await expect(page.locator(target)).toHaveCount(1);
+  if (page.viewportSize()!.width < 560) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(16_000);
+});
+
+test.describe('behind the scenes photos', () => {
+  const isPhoto = (url: string) => /-bts-\d+\./.test(url);
+
+  test('load one at a time, and only near the screen', async ({ page }) => {
+    let active = 0, most = 0, total = 0;
+    await page.route((url) => isPhoto(url.pathname), async (route) => {
+      total++;
+      most = Math.max(most, ++active);
+      await new Promise((resolve) => setTimeout(resolve, 60));
+      active--;
+      await route.continue();
+    });
+    await page.goto('/behind-the-scenes/');
+    await page.waitForTimeout(1_000);
+    expect(total).toBeLessThan(8);
+
+    // Jump down: the photos now on screen load, still one by one.
+    await page.locator('#bearer-of-bad-news').evaluate((note) => note.scrollIntoView({ behavior: 'instant' }));
+    await expect.poll(() => page.locator('.polaroid img').evaluateAll((images) => {
+      const visible = images.filter((image) => {
+        const box = image.parentElement!.getBoundingClientRect();
+        return box.bottom > 0 && box.top < innerHeight;
+      }) as HTMLImageElement[];
+      return visible.length > 0 && visible.every((image) => image.complete && image.naturalWidth > 0 && image.offsetHeight > 0);
+    })).toBe(true);
+    expect(most).toBe(1);
+  });
+
+  test('line up at the top of every column', async ({ page }) => {
+    await page.goto('/behind-the-scenes/');
+    const uneven = await page.locator('.bts-scatter').evaluateAll((boards) => boards.map((board) => {
+      const tops = new Map<number, number>();
+      for (const photo of board.querySelectorAll<HTMLElement>('.polaroid')) tops.set(photo.offsetLeft, Math.min(photo.offsetTop, tops.get(photo.offsetLeft) ?? Infinity));
+      return Math.max(...tops.values()) - Math.min(...tops.values());
+    }).filter((gap) => gap > 2));
+    expect(uneven).toEqual([]);
+  });
+
+  test('carry on after a photo fails', async ({ page }) => {
+    await page.route(/a-long-goodbye-bts-01\./, (route) => route.abort());
+    await page.goto('/behind-the-scenes/');
+    const second = page.locator('.polaroid img').nth(1);
+    await page.locator('.polaroid').nth(1).scrollIntoViewIfNeeded();
+    await expect.poll(() => second.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
+  });
+
+  test.describe('without JavaScript', () => {
+    test.use({ javaScriptEnabled: false });
+    test('still show', async ({ page }) => {
+      await page.goto('/behind-the-scenes/');
+      await expect(page.locator('.polaroid img').first()).toBeVisible();
+    });
+  });
+});
~~~~
<!-- end 9 -->

## Task 10: Photo viewer and next-project transition

**Why:** the viewer now fetches the photo on either side of the open one, except when the visitor has data saving on. The "Next project" image also gets the same transition name as the hero it leads to, so it morphs like the home page cards already do.

Do not clear the viewer's image before loading the next one. That was tried: the image collapses for a moment and the next swipe misses it.

1. Apply patch 10.
2. Run the gate.

**Commit:** `feat: preload neighbouring stills and morph into the next project`

<!-- patch 10 -->
~~~~diff
diff --git a/src/components/NextProject.astro b/src/components/NextProject.astro
--- a/src/components/NextProject.astro
+++ b/src/components/NextProject.astro
@@ -6,4 +6,5 @@ interface Props { title: string; url: string; image: string; imageposition?: str
 const { title, url, image, imageposition } = Astro.props;
 const resolved = await resolveImage(image);
+const slug = url.split('/').filter(Boolean).pop();
 ---
 <a
@@ -13,8 +14,9 @@ const resolved = await resolveImage(image);
   data-aos-duration="600"
 >
+  <div class="absolute inset-0 overflow-hidden" transition:name={`hero-${slug}`}>
   <Image
     src={resolved}
     alt=""
-    class="absolute inset-0 w-full h-full object-cover transition-transform duration-1400 ease-out group-hover:scale-105"
+    class="w-full h-full object-cover transition-transform duration-1400 ease-out group-hover:scale-105"
     style={`object-position: ${imageposition || '50% 50%'}`}
     widths={coverWidths}
@@ -22,4 +24,5 @@ const resolved = await resolveImage(image);
     loading="lazy"
   />
+  </div>
   <div class="absolute inset-0 bg-neutral/55 group-hover:bg-neutral/40 transition-colors duration-500"></div>
   <div class="relative z-10 flex flex-col items-center justify-center text-center px-6 py-20">
diff --git a/src/lib/lightbox.ts b/src/lib/lightbox.ts
--- a/src/lib/lightbox.ts
+++ b/src/lib/lightbox.ts
@@ -26,4 +26,5 @@ function showImage(next: number) {
   image.height = Number(item.dataset.lightboxHeight);
   image.src = item.href;
+  preloadNeighbours();
   caption.textContent = item.dataset.lightboxCaption ?? '';
   caption.hidden = !caption.textContent;
@@ -33,4 +34,17 @@ function showImage(next: number) {
 }
 
+// Fetch the photos either side of the open one, so Next/Previous are instant.
+const preloaded = new Set<string>();
+function preloadNeighbours() {
+  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
+  if (connection?.saveData || items.length < 2) return;
+  for (const offset of [1, -1]) {
+    const { href } = items[(index + offset + items.length) % items.length];
+    if (preloaded.has(href)) continue;
+    preloaded.add(href);
+    new Image().src = href;
+  }
+}
+
 document.addEventListener("click", (event) => {
   if (!(event.target instanceof Element)) return;
diff --git a/tests/browser/design.spec.ts b/tests/browser/design.spec.ts
--- a/tests/browser/design.spec.ts
+++ b/tests/browser/design.spec.ts
@@ -1,3 +1,3 @@
-import { test, expect } from './fixtures';
+import { test, expect, navigate } from './fixtures';
 
 test('full-bleed stills are sharp on a 2x phone', async ({ browser, baseURL }) => {
@@ -183,2 +183,23 @@ test.describe('behind the scenes photos', () => {
   });
 });
+
+test('opening a still fetches its neighbours', async ({ page }) => {
+  const requested: string[] = [];
+  page.on('request', (request) => requested.push(request.url()));
+  await page.goto('/projects/burn/');
+  const stills = page.locator('a[data-lightbox-id]');
+  const next = await stills.nth(1).evaluate((link) => (link as HTMLAnchorElement).href);
+  expect(requested).not.toContain(next);
+  await stills.first().click();
+  await expect.poll(() => requested.includes(next)).toBe(true);
+});
+
+test('the next project still morphs into its hero', async ({ page }) => {
+  await page.goto('/projects/burn/');
+  const next = page.locator('a[href="/projects/moonlight-woman/"]').last();
+  const name = () => page.locator('main div').evaluateAll((els) => els.map((el) => getComputedStyle(el).viewTransitionName).filter((value) => value === 'hero-moonlight-woman').length);
+  expect(await name()).toBe(1);
+  await navigate(page, () => next.click());
+  await expect(page).toHaveURL(/moonlight-woman/);
+  expect(await name()).toBe(1);
+});
~~~~
<!-- end 10 -->

## Task 11: Structured data

**Why:** on the VR project the owner is also a director. That credit now points to the same Person entry as the rest of the site. The patch also fixes one typo in an image description.

1. Apply patch 11.
2. Run the gate.

**Commit:** `seo: connect the owner's director credit to the Person entity`

<!-- patch 11 -->
~~~~diff
diff --git a/src/components/BaseHead.astro b/src/components/BaseHead.astro
--- a/src/components/BaseHead.astro
+++ b/src/components/BaseHead.astro
@@ -153,5 +153,5 @@ if (pageType === 'home') {
   const projectType = schemaType || 'Movie';
   const isMovie = projectType === 'Movie';
-  const directors = director?.split(' & ').map((name) => ({ '@type': 'Person', name }));
+  const directors = director?.split(' & ').map((name) => name === SITE_NAME ? personReference : { '@type': 'Person', name });
 
   // Award strings from the film's own recorded featured award + awards list.
diff --git a/src/content/projects/bearer-of-bad-news.mdx b/src/content/projects/bearer-of-bad-news.mdx
--- a/src/content/projects/bearer-of-bad-news.mdx
+++ b/src/content/projects/bearer-of-bad-news.mdx
@@ -51,5 +51,5 @@ gallery:
   - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-23.jpg", alt: "Bearer of Bad News: overhead close-up of a dirt-streaked forehead and one eye looking up from black gravel" }
   - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-24.jpg", alt: "Bearer of Bad News: low angle of a worker in orange hi-vis holding a pickaxe against a blue sky" }
-  - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-25.jpg", alt: "Bearer of Bad News: Svens head sticks out of black earth as he looks up in fear" }
+  - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-25.jpg", alt: "Bearer of Bad News: Sven's head sticks out of black earth as he looks up in fear" }
   - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-26.jpg", alt: "Bearer of Bad News: ring of construction workers in yellow hard hats looking down from above at night" }
   - { image: "/img/bearerofbadnews/stills/bearer-of-bad-news-27.jpg", alt: "Bearer of Bad News: floodlit construction pit at night with excavators and workers in hi-vis on a ledge" }
diff --git a/tests/seo.test.ts b/tests/seo.test.ts
--- a/tests/seo.test.ts
+++ b/tests/seo.test.ts
@@ -156,4 +156,11 @@ describe("built-site SEO invariants", () => {
 });
 
+describe("owner identity", () => {
+  it("links the owner's director credit to the site's Person entity", () => {
+    const work = jsonLd(html("dist/projects/a-long-goodbye/index.html")).find((e) => e["@type"] === "CreativeWork");
+    expect(work.creator.find((p: any) => p.name === SITE_NAME)["@id"]).toBe("https://victormaes.com/#person");
+  });
+});
+
 describe("sitemap", () => {
   const sitemap = () => readFileSync("dist/sitemap-0.xml", "utf-8");
~~~~
<!-- end 11 -->

## Task 12: Remove daisyUI and dead code

**Why:** daisyUI is only used for `.hero` and `.hero-content`. The patch defines those two classes and the theme colours directly, and removes props and classes nothing uses. The site must look the same.

1. Remove the package first, so its lockfile entry is generated correctly:
   ```bash
   npm uninstall daisyui 2>&1 | tail -3
   ```
2. Apply patch 12. It leaves `package.json` and `package-lock.json` alone.
3. Run the gate.
4. `git grep -il daisyui -- . ':!docs'` prints only `tests/build.test.ts`.

**Commit:** `refactor: replace daisyUI with six theme tokens and two classes`

<!-- patch 12 -->
~~~~diff
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -8,5 +8,5 @@ Live at [victormaes.com](https://victormaes.com).
 
 - **Astro 7** for static site generation, content collections, and view transitions
-- **Tailwind CSS 4** and **DaisyUI 5** for styling
+- **Tailwind CSS 4** for styling
 - **MDX** for authoring project pages as content
 - **Sharp** for build-time image optimization
diff --git a/src/components/ContentPicture.astro b/src/components/ContentPicture.astro
--- a/src/components/ContentPicture.astro
+++ b/src/components/ContentPicture.astro
@@ -1,10 +1,8 @@
 ---
 import GalleryImage from './GalleryImage.astro';
-interface Props { image: string; alt: string; caption?: string; contained?: boolean; sizes?: string; widths?: number[]; }
-const { image, alt, caption, contained = false, sizes, widths = [384, 768, 1152, 1920, 2560] } = Astro.props;
-const displaySizes = sizes ?? (contained ? '(min-width: 1024px) 976px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)' : '100vw');
-const triggerClass = contained ? 'lightbox-trigger w-full max-w-5xl mx-auto px-4 sm:px-6' : 'lightbox-trigger w-full';
+interface Props { image: string; alt: string; caption?: string; sizes?: string; widths?: number[]; }
+const { image, alt, caption, sizes = '100vw', widths = [384, 768, 1152, 1920, 2560] } = Astro.props;
 ---
 <section class="hero" data-aos="fade-up">
-  <GalleryImage image={image} alt={alt} caption={caption} sizes={displaySizes} widths={widths} class={triggerClass} />
+  <GalleryImage image={image} alt={alt} caption={caption} sizes={sizes} widths={widths} />
 </section>
diff --git a/src/components/Header.astro b/src/components/Header.astro
--- a/src/components/Header.astro
+++ b/src/components/Header.astro
@@ -22,5 +22,5 @@ const menuLink = (href?: string) =>
 <site-navigation style="display: contents">
 <nav class="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center bg-black/75 p-2 backdrop-blur-xs" aria-label="Main">
-  <div class="navbar-start flex items-center">
+  <div class="flex items-center">
     <!-- Mobile: hamburger (real disclosure — aria-expanded/controls toggled by script) -->
     <div class="relative lg:hidden" id="menu-dropdown">
@@ -66,5 +66,5 @@ const menuLink = (href?: string) =>
   </div>
 
-  <div class="navbar-end flex items-center justify-end">
+  <div class="flex items-center justify-end">
     <div class="flex items-center gap-1 pr-1 sm:pr-3">
       <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in a new tab)" class="inline-flex items-center justify-center min-h-11 min-w-11 text-base-100/80 hover:text-secondary transition-colors duration-200">
diff --git a/src/layouts/BaseLayout.astro b/src/layouts/BaseLayout.astro
--- a/src/layouts/BaseLayout.astro
+++ b/src/layouts/BaseLayout.astro
@@ -31,5 +31,5 @@ const description = Astro.props.description || Astro.props.frontmatter?.descript
 ---
 <!DOCTYPE html>
-<html lang="en" data-theme="mytheme">
+<html lang="en">
  
   <head>
diff --git a/src/styles/global.css b/src/styles/global.css
--- a/src/styles/global.css
+++ b/src/styles/global.css
@@ -3,30 +3,21 @@
 
 
-@plugin "daisyui" {
-  themes: false;
-  include: hero;
-}
 @theme {
   --font-sans: var(--font-montserrat), sans-serif;
   --font-serif: var(--font-eb-garamond), serif;
-  --font-hand: var(--font-caveat), cursive;
+  --color-neutral: #11131d;
+  --color-base-100: #eff0f6;
+  --color-base-200: #e3e5ee;
+  --color-secondary: #f1d74e;
+  --color-warning: #f1d74e;
   /* 7.3:1 on the neutral page surface; use for small supporting labels. */
   --color-muted: #a1a3aa;
 }
 
-@plugin "daisyui/theme" {
-  name: "mytheme";
-  default: true;
-  color-scheme: dark;
-  --color-secondary: #F1D74E;
-  --color-neutral: #11131d;
-  --color-base-100: #eff0f6;
-  --color-base-200: #e3e5ee;
-  --color-base-300: #d2d4e0;
-  --color-base-content: #11131d;
-  --color-warning: #F1D74E;
-  --color-secondary-content: #11131d;
-  --color-neutral-content: #eff0f6;
-  --color-warning-content: #11131d;
+/* Centred full-width band and its content box. */
+@layer components {
+  .hero { display: grid; width: 100%; place-items: center; }
+  .hero > * { grid-area: 1 / 1; }
+  .hero-content { display: flex; align-items: center; justify-content: center; gap: 1rem; max-width: 80rem; padding: 1rem; isolation: isolate; }
 }
 
diff --git a/tests/build.test.ts b/tests/build.test.ts
--- a/tests/build.test.ts
+++ b/tests/build.test.ts
@@ -115,13 +115,13 @@ describe("built site invariants", () => {
   });
 
-  it("main stylesheet stays small and ships only the daisyUI hero component", async () => {
+  it("main stylesheet stays small and ships no daisyUI", async () => {
     const { gzipSync } = await import("node:zlib");
     const file = readdirSync("dist/_astro").find((f) => /^BaseLayout\..*\.css$/.test(f))!;
     const css = readFileSync(`dist/_astro/${file}`);
-    // Measured 8,391 B after dropping daisyUI navbar/menu/dropdown/button; ceiling = measured + 512.
+    // Measured about 8,400 B; the ceiling leaves about 500 B of headroom.
     const GZIP_CEILING = 8_903;
     expect(gzipSync(css).length).toBeLessThanOrEqual(GZIP_CEILING);
     const text = css.toString("utf-8");
-    for (const selector of [".btn", ".menu", ".dropdown", ".navbar{", ".navbar-"]) {
+    for (const selector of ["daisyui", ".btn", ".menu", ".dropdown", ".navbar{", ".navbar-"]) {
       expect(text, selector).not.toContain(selector);
     }
~~~~
<!-- end 12 -->

## Task 13: Describe the Behind the Scenes photos

**Why:** 24 photos have alt text that repeats the caption. People using a screen reader hear the caption twice and learn nothing about the picture.

This task needs a model that can see images. If you cannot, skip it, leave its box unticked and say so.

1. List the photos:
   ```bash
   grep -n ' — behind the scenes" />' src/pages/behind-the-scenes.mdx
   ```
   Expected: 24 lines.
2. Make small copies to look at. `.astro/` is ignored by Git:
   ```bash
   cat > .astro/alt-previews.mjs <<'EOF'
   import { mkdirSync, readFileSync } from 'node:fs';
   import sharp from 'sharp';
   mkdirSync('.astro/alt', { recursive: true });
   const page = readFileSync('src/pages/behind-the-scenes.mdx', 'utf8');
   const lines = page.split('\n').filter((line) => line.includes(' — behind the scenes" />'));
   for (const [i, line] of lines.entries()) {
     const image = line.split('image="')[1].split('"')[0];
     const file = `.astro/alt/${String(i + 1).padStart(2, '0')}.jpg`;
     await sharp(`src/assets${image}`).rotate().resize({ width: 768 }).jpeg().toFile(file);
     console.log(file, image);
   }
   EOF
   node .astro/alt-previews.mjs
   ```
3. Open each preview with your `read` tool, one at a time. After each one, replace only the text inside `alt="…"` on that photo's line. Leave `image` and `caption` unchanged.

Rules for the text:

- Describe what is visible: who (in general terms), what they are doing, where, and any film equipment.
- 50 to 140 characters. No "Image of", no "behind the scenes", no straight double quotes.
- Use a person's name only if the caption gives it. Do not guess who else is in the photo, or their feelings, job or background.
- If something is unclear, describe less.

Example of the style, from a photo that already has one: `Masked film crew gathered around a camera dolly during a Burning Clouds night shoot`.

4. Add this test inside the last `describe` block of `tests/content.test.ts`, directly after the test named `behind-the-scenes images do not use numbered or placeholder alt text`:
   ```ts
     it("behind-the-scenes alt text describes the photo instead of repeating the caption", () => {
       const source = readFileSync("src/pages/behind-the-scenes.mdx", "utf-8");
       expect(source).not.toMatch(/alt="[^"]* — behind the scenes"/);
     });
   ```
5. Run the gate, then check that only alt text changed:
   ```bash
   git diff --stat
   git diff -U0 src/pages/behind-the-scenes.mdx | grep -c '^+ '
   ```
   Expected: `behind-the-scenes.mdx`, `content.test.ts` and this plan changed; `24`.

List all 24 captions with their new text in your report, so the owner can check them.

**Commit:** `a11y: describe the behind-the-scenes photos`

## Task 14: Final check

1. Clean install and full gate:
   ```bash
   npm ci 2>&1 | tail -3
   npm audit 2>&1 | tail -3
   ```
   Then run the gate.
2. Write `docs/audits/2026-12-24-results.md`, at most 40 lines: the gate results, one line per task (done, adjusted and why, or skipped and why), and anything you noticed but did not change.
3. Commit: `docs: record the 2026-12-24 audit results`
4. Report that the branch `audit-fixes-2026-12-24` is ready for the owner to review and push. Do not push it.
5. Remind the owner to choose another crop or image for the A Long Goodbye card on phones. They asked for this reminder.

Still unverified at that point, so say so: WebKit, which CI runs on Linux when `main` is pushed, and how the site looks on a real phone.
