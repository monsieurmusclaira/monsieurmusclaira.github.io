import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const slugs = readdirSync("src/content/projects").filter((f) => f.endsWith(".mdx")).map((f) => f.replace(/\.mdx$/, ""));
const home = "dist/index.html";

describe("built site invariants", () => {
  beforeAll(() => {
    if (!existsSync(home)) throw new Error("Run `npm run build` before the build tests.");
  });

  it("homepage links every film", () => {
    const html = readFileSync(home, "utf-8");
    for (const s of slugs) expect(html).toContain(`/projects/${s}/`);
  });

  it("project editorial copy is wrapped for readable dark-theme styling", () => {
    const html = readFileSync("dist/projects/a-long-goodbye/index.html", "utf-8");
    expect(html).toContain('<div class="project-copy">');
    expect(html).toContain("co-written and co-directed by Kate Voet");
  });

  for (const s of slugs) {
    it(`${s} page exists, is non-empty, and links a next film`, () => {
      const file = `dist/projects/${s}/index.html`;
      expect(existsSync(file)).toBe(true);
      const html = readFileSync(file, "utf-8");
      expect(html.length).toBeGreaterThan(1000);
      const nextLinks = [...html.matchAll(/\/projects\/([a-z0-9-]+)\//g)].map((m) => m[1]);
      const others = nextLinks.filter((x) => x !== s);
      expect(others.length).toBeGreaterThan(0);
      for (const o of others) expect(slugs).toContain(o);
    });
  }

  // Each department is one semantic group: a visible term paired with a list
  // of names. This prevents continuation names from slipping into the label
  // column when CSS Grid auto-placement runs.
  it("credits columns preserve labelled department groups", () => {
    const columnRe =
      /<dl data-credit-column class="[^"]*">([\s\S]*?)<\/dl>/g;
    let checked = 0;
    for (const s of slugs) {
      const html = readFileSync(`dist/projects/${s}/index.html`, "utf-8");
      for (const m of html.matchAll(columnRe)) {
        const column = m[1].trim();
        if (!column) continue;
        checked++;
        const groups = [...column.matchAll(
          /<div data-credit-group class="[^"]*">([\s\S]*?)<\/div>/g,
        )];
        expect(groups.length).toBeGreaterThan(0);
        for (const group of groups) {
          expect(group[1].match(/<dt\b/g) ?? []).toHaveLength(1);
          expect(group[1].match(/<dd\b/g) ?? []).toHaveLength(1);
          expect(group[1].match(/<li\b/g)?.length ?? 0).toBeGreaterThan(0);
          expect(group[1]).not.toMatch(/\bsr-only\b/);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("specs preserve labelled groups with consistently aligned values", () => {
    let checked = 0;
    for (const s of slugs) {
      const html = readFileSync(`dist/projects/${s}/index.html`, "utf-8");
      const list = html.match(
        /<dl id="specs" data-spec-list class="[^"]*"[^>]*>([\s\S]*?)<\/dl>/,
      );
      if (!list) continue;
      checked++;
      const groups = [...list[1].matchAll(
        /<div data-spec-group class="[^"]*">([\s\S]*?)<\/div>/g,
      )];
      expect(groups.length).toBeGreaterThan(0);
      for (const group of groups) {
        expect(group[1].match(/<dt\b/g) ?? []).toHaveLength(1);
        expect(group[1].match(/<dd\b/g) ?? []).toHaveLength(1);
        expect(group[1].match(/<li\b/g)?.length ?? 0).toBeGreaterThan(0);
        expect(group[1]).not.toMatch(/\bsr-only\b/);
      }
    }
    expect(checked).toBe(3);
  });

  it("YouTube trailers use a centered player-width frame", () => {
    for (const slug of ["burn", "ever-since-i-have-been-flying"]) {
      const html = readFileSync(`dist/projects/${slug}/index.html`, "utf-8");
      expect(html).toMatch(/data-youtube-frame(?:="true")? class="w-full max-w-\[720px\] mx-auto overflow-hidden"/);
    }
  });

  it("lightboxes expose names and triggers reference existing dialogs", () => {
    const pages = [
      "dist/behind-the-scenes/index.html",
      ...slugs.map((s) => `dist/projects/${s}/index.html`),
    ];
    let checked = 0;
    for (const file of pages) {
      const html = readFileSync(file, "utf-8");
      expect([...html.matchAll(/<dialog\b/g)], file).toHaveLength(1);
      for (const match of html.matchAll(/<dialog\b[^>]*class="lightbox"[^>]*>/g)) {
        checked++;
        expect(match[0]).toMatch(/aria-label="[^"]+"/);
      }
      const dialogIds = new Set([...html.matchAll(/<dialog\b[^>]*id="([^"]+)"/g)].map((match) => match[1]));
      const triggerIds = [...html.matchAll(/<a\b[^>]*id="(gallery-trigger-[^"]+)"/g)].map((match) => match[1]);
      expect(new Set(triggerIds).size, file).toBe(triggerIds.length);
      for (const match of html.matchAll(/data-lightbox-id="([^"]+)"/g)) {
        expect(dialogIds.has(match[1]), `${file}: missing dialog ${match[1]}`).toBe(true);
      }
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("main stylesheet stays small and ships only the daisyUI hero component", async () => {
    const { gzipSync } = await import("node:zlib");
    const file = readdirSync("dist/_astro").find((f) => /^BaseLayout\..*\.css$/.test(f))!;
    const css = readFileSync(`dist/_astro/${file}`);
    // Measured 8,391 B after dropping daisyUI navbar/menu/dropdown/button; ceiling = measured + 512.
    const GZIP_CEILING = 8_903;
    expect(gzipSync(css).length).toBeLessThanOrEqual(GZIP_CEILING);
    const text = css.toString("utf-8");
    for (const selector of [".btn", ".menu", ".dropdown", ".navbar{", ".navbar-"]) {
      expect(text, selector).not.toContain(selector);
    }
    expect(text).toContain(".hero-content");
  });
});

describe("typed analytics environment (astro:env)", () => {
  async function build(value: string | undefined) {
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const { mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const outDir = mkdtempSync(join(tmpdir(), "portfolio-env-"));
    // Vitest leaks PROD/DEV/MODE variables that would change the build. Drop those
    // and keep the rest: Windows cannot start Node without SystemRoot, TEMP, etc.
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production" };
    for (const name of ["PROD", "DEV", "MODE", "SSR", "BASE_URL", "TEST", "VITEST", "PORTFOLIO_ANALYTICS_DISABLED"]) delete env[name];
    if (value !== undefined) env.PORTFOLIO_ANALYTICS_DISABLED = value;
    try {
      // Async so Vitest's timeout can fire; generous buffer so a cold image cache's verbose log cannot ENOBUFS.
      await promisify(execFile)(process.execPath, ["node_modules/astro/bin/astro.mjs", "build", "--outDir", outDir], { env, maxBuffer: 64 * 1024 * 1024 });
    } catch (error: any) {
      throw new Error(`astro build failed: ${error.stderr ?? error.message}${error.stdout ?? ""}`);
    }
    const page = readFileSync(join(outDir, "index.html"), "utf-8");
    return page;
  }
  const flag = (page: string) => page.match(/id="analytics-config"[^>]*data-production="(true|false)"/)?.[1];

  it("a default build enables production analytics", () => {
    // `npm test` builds with a default environment first; reusing dist avoids a third full build
    // (a cold image cache made that build the slow, failure-prone one).
    expect(flag(readFileSync(home, "utf-8"))).toBe("true");
  });

  it("PORTFOLIO_ANALYTICS_DISABLED=true disables it", async () => {
    expect(flag(await build("true"))).toBe("false");
  }, 180_000);

  it("rejects a malformed PORTFOLIO_ANALYTICS_DISABLED value instead of silently ignoring it", async () => {
    await expect(build("banana")).rejects.toThrow(/PORTFOLIO_ANALYTICS_DISABLED/);
  }, 180_000);
});
