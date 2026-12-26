# Working on this repository

Astro 7 static site, deployed to GitHub Pages. `README.md` explains the structure.

## Rules

- Never `git push`, open or merge a pull request, or change GitHub settings. Commit locally; the owner pushes, and a push to `main` deploys.
- Do not run `npm update` or `npm audit fix`. Both change packages nobody asked for, and a newer `@astrojs/language-server` breaks `npm run check`. Install a named package at a named version instead.
- Do not invent facts about films (years, credits, awards, names). Leave them out and report the gap.
- Do not delete files in `src/assets/` or `docs/audits/`.
- Do not weaken or skip a test to make it pass. If a change makes a test wrong on purpose, say so in the commit message.
- Files use LF line endings.
- No AI attribution or `Co-Authored-By` lines in commit messages.

## Checks

Run in this order. Every command must exit 0.

```bash
npm run check 2>&1 | tail -5          # 0 errors, 0 warnings, 0 hints
npm test 2>&1 | tail -15              # builds to dist/, then Vitest
npm run test:browser 2>&1 | tail -15  # Chromium, desktop and phone; needs the build above
```

Do not run `npm run test:browser:all` on Windows: WebKit there lacks AVIF and HEVC, so it always fails. CI runs all three engines on Linux.
