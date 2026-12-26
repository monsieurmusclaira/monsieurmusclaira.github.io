import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { SITE_NAME } from "../src/config";

const home = "dist/index.html";
const projectSlugs = readdirSync("src/content/projects")
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => f.replace(/\.mdx$/, ""));

function html(path: string) {
  return readFileSync(path, "utf-8");
}

function projectSeoTitle(slug: string) {
  const source = readFileSync(`src/content/projects/${slug}.mdx`, "utf-8");
  const match = source.match(/^seoTitle:\s*["'](.+)["']$/m);
  if (!match) throw new Error(`Missing seoTitle in ${slug}.mdx`);
  return match[1];
}

// Pull every JSON-LD block out of a built page and flatten to a list of entities.
function jsonLd(pageHtml: string): any[] {
  const blocks = [...pageHtml.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
  )];
  const out: any[] = [];
  for (const b of blocks) {
    const parsed = JSON.parse(b[1]);
    if (Array.isArray(parsed)) out.push(...parsed);
    else out.push(parsed);
  }
  return out;
}

describe("built-site SEO invariants", () => {
  beforeAll(() => {
    if (!existsSync(home)) throw new Error("Run `npm run build` before the SEO tests.");
  });

  it("ships no third-party unpkg references", () => {
    for (const s of projectSlugs) {
      expect(html(`dist/projects/${s}/index.html`)).not.toContain("unpkg");
    }
    expect(html(home)).not.toContain("unpkg");
  });

  it("home Person schema declares knowsLanguage", () => {
    const person = jsonLd(html(home)).find((e) => e["@type"] === "Person");
    expect(person).toBeDefined();
    expect(person.knowsLanguage).toEqual(["en", "fr", "nl"]);
  });

  it("uses ProfilePage only for the person-focused About page", () => {
    const homeEntities = jsonLd(html(home));
    const aboutEntities = jsonLd(html("dist/about/index.html"));
    expect(homeEntities.some((e) => e["@type"] === "ProfilePage")).toBe(false);
    expect(homeEntities.some((e) => e["@type"] === "WebPage")).toBe(true);

    const profile = aboutEntities.find((e) => e["@type"] === "ProfilePage");
    expect(profile).toBeDefined();
    expect(profile.mainEntity).toMatchObject({
      "@id": "https://victormaes.com/#person",
      "@type": "Person",
      name: "Victor Maes",
    });
  });

  it("does not attach an ItemList to ProfilePage as an invalid CreativeWork", () => {
    const homeEntities = jsonLd(html(home));
    const list = homeEntities.find((e) => e["@type"] === "ItemList");
    expect(list).toBeDefined();
    expect(list).not.toHaveProperty("mainEntityOfPage");

    const profile = jsonLd(html("dist/about/index.html")).find(
      (e) => e["@type"] === "ProfilePage",
    );
    expect(profile).not.toHaveProperty("hasPart");
  });

  it("renders each curated project SEO title followed by the site name", () => {
    for (const s of projectSlugs) {
      expect(html(`dist/projects/${s}/index.html`)).toContain(
        `<title>${projectSeoTitle(s)} | ${SITE_NAME}</title>`,
      );
    }
  });

  it("shows eight selected projects followed by a complete work index", () => {
    const page = html(home);
    const selected = page.slice(
      page.indexOf('<section id="selected-work"'),
      page.indexOf('<section id="all-work"'),
    );
    const allWork = page.slice(page.indexOf('<section id="all-work"'));
    expect(selected.match(/href="\/projects\//g) ?? []).toHaveLength(8);
    expect(allWork.match(/href="\/projects\//g) ?? []).toHaveLength(projectSlugs.length);
  });

  it("keeps mobile navigation links in the no-script HTML fallback", () => {
    const menu = html(home).match(/<ul id="mobile-menu"[^>]*>/)?.[0];
    expect(menu).toBeDefined();
    expect(menu).not.toMatch(/\bhidden\b/);
  });

  it("the interactive VR piece renders as CreativeWork, others as Movie", () => {
    const vr = jsonLd(html("dist/projects/a-long-goodbye/index.html"));
    expect(vr.some((e) => e["@type"] === "CreativeWork")).toBe(true);
    expect(vr.some((e) => e["@type"] === "Movie")).toBe(false);

    const burn = jsonLd(html("dist/projects/burn/index.html"));
    expect(burn.some((e) => e["@type"] === "Movie")).toBe(true);
  });

  it("award lists in structured data contain no duplicates", () => {
    for (const s of projectSlugs) {
      const work = jsonLd(html(`dist/projects/${s}/index.html`)).find(
        (e) => Array.isArray(e.award),
      );
      if (!work) continue;
      expect(new Set(work.award).size).toBe(work.award.length);
    }
  });

  it("project trailer heading is an h2, never a skipped-level h3", () => {
    for (const s of projectSlugs) {
      const page = html(`dist/projects/${s}/index.html`);
      expect(page).not.toMatch(/<h3[^>]*>\s*Trailer\s*<\/h3>/);
    }
  });

  it("video embedUrls are well-formed", () => {
    for (const s of projectSlugs) {
      const page = html(`dist/projects/${s}/index.html`);
      for (const m of page.matchAll(/"embedUrl":"([^"]*)"/g)) {
        expect(m[1]).toMatch(
          /^https:\/\/(www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]+|player\.vimeo\.com\/video\/\d+)$/,
        );
      }
    }
  });

  it("preloads the two critical local body fonts", () => {
    const links = html(home).match(/<link rel="preload"[^>]*as="font"[^>]*>/g) ?? [];
    expect(links.length).toBe(2);
    expect(html(home)).not.toContain("fonts.google.com");
  });

  it("hero video defers its download (preload none, sources gated behind data-src)", () => {
    const page = html(home);
    expect(page).toContain('preload="none"');
    expect(page).toContain('data-src="/video/seethrough-loop.webm"');
    expect(page).toContain('poster="/video/seethrough.webp"');
    // The heavy sources must NOT be eagerly wired via a plain src on the source tags.
    expect(page).not.toMatch(/<source[^>]*\ssrc="\/video\//);
  });
});

describe("owner identity", () => {
  it("links the owner's director credit to the site's Person entity", () => {
    const work = jsonLd(html("dist/projects/a-long-goodbye/index.html")).find((e) => e["@type"] === "CreativeWork");
    expect(work.creator.find((p: any) => p.name === SITE_NAME)["@id"]).toBe("https://victormaes.com/#person");
  });
});

describe("sitemap", () => {
  const sitemap = () => readFileSync("dist/sitemap-0.xml", "utf-8");
  const entries = () => [...sitemap().matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: m[1].match(/<loc>(.*?)<\/loc>/)![1],
    lastmod: m[1].match(/<lastmod>(.*?)<\/lastmod>/)?.[1],
  }));
  const updatedOf = (slug: string) => readFileSync(`src/content/projects/${slug}.mdx`, "utf-8").match(/^updated:\s*["']?(\d{4}-\d{2}-\d{2})/m)?.[1];

  it("omits changefreq and priority, which search engines ignore", () => {
    expect(sitemap()).not.toMatch(/<changefreq>|<priority>/);
  });

  it("lists no 404 URL", () => {
    expect(entries().filter((e) => e.loc.includes("/404"))).toEqual([]);
  });

  it("emits lastmod only from real project dates", () => {
    const dates: string[] = [];
    for (const { loc, lastmod } of entries()) {
      const slug = loc.match(/\/projects\/([a-z0-9-]+)\/$/)?.[1];
      if (slug) {
        expect(updatedOf(slug), `${slug} needs an updated date`).toBeDefined();
        expect(lastmod!.slice(0, 10), loc).toBe(updatedOf(slug));
        dates.push(lastmod!.slice(0, 10));
      } else if (loc === "https://victormaes.com/") {
        expect(lastmod!.slice(0, 10)).toBe([...dates, ...projectSlugs.map((s) => updatedOf(s)!)].sort().at(-1));
      } else {
        expect(lastmod, `${loc} has no content date`).toBeUndefined();
      }
      if (lastmod) {
        expect(lastmod).toMatch(/^\d{4}-\d{2}-\d{2}/);
        expect(new Date(lastmod).getTime()).toBeLessThanOrEqual(Date.now());
      }
    }
  });
});

describe("structured data and head hygiene", () => {
  const pages = ["dist/index.html", "dist/projects/burn/index.html"];

  it("names the WebSite plainly and keeps the descriptive title as alternateName", () => {
    for (const page of pages) {
      const site = jsonLd(html(page)).find((e) => e["@type"] === "WebSite");
      expect(site.name).toBe("Victor Maes");
      expect(site.alternateName).toBe("Victor Maes — Cinematographer & Director");
    }
  });

  it("gives Person an absolute image and no email", () => {
    for (const page of pages) {
      const person = jsonLd(html(page)).find((e) => e["@type"] === "Person" && e.jobTitle);
      expect(person.image).toMatch(/^https:\/\/victormaes\.com\/_astro\/IMG_2507-unblur\..*\.jpeg$/);
      expect(existsSync(`dist${new URL(person.image).pathname}`)).toBe(true);
      expect(person.email).toBeUndefined();
    }
  });

  it("drops redundant head tags and uses a supported og:locale", () => {
    for (const page of pages) {
      const doc = html(page);
      expect(doc).not.toMatch(/<meta name="title"/);
      expect(doc).not.toMatch(/name="twitter:url"/);
      expect(doc).not.toMatch(/hreflang=/);
      expect(doc).toMatch(/<link rel="canonical"/);
      expect(doc).toContain('<meta property="og:locale" content="en_GB"');
    }
  });
});

describe("search and social metadata (2026-11-09 audit, C1–C7)", () => {
  const allPages = [
    "dist/index.html", "dist/about/index.html", "dist/behind-the-scenes/index.html", "dist/404.html",
    ...projectSlugs.map((s) => `dist/projects/${s}/index.html`),
  ];
  const text = (fragment: string) =>
    fragment.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const meta = (doc: string, property: string) =>
    doc.match(new RegExp(`<meta property="${property}" content="([^"]*)"`))?.[1];
  const frontmatter = (slug: string, key: string) =>
    readFileSync(`src/content/projects/${slug}.mdx`, "utf-8").match(new RegExp(`^${key}:\\s*["']?([^"'\\n]+)["']?\\s*$`, "m"))?.[1];

  it("names the owner in the home h1", () => {
    const h1 = html(home).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1];
    expect(text(h1).startsWith(SITE_NAME)).toBe(true);
  });

  it("ends every project title with the site name and keeps it within 70 characters", () => {
    for (const s of projectSlugs) {
      const title = text(html(`dist/projects/${s}/index.html`).match(/<title>(.*?)<\/title>/)![1]);
      expect(title.endsWith(` | ${SITE_NAME}`), title).toBe(true);
      expect(title.length, title).toBeLessThanOrEqual(70);
    }
  });

  it("uses the plain site name as og:site_name", () => {
    for (const page of allPages) expect(meta(html(page), "og:site_name"), page).toBe(SITE_NAME);
  });

  it("declares og:type website on every page", () => {
    for (const page of allPages) expect(meta(html(page), "og:type"), page).toBe("website");
  });

  it("sizes every social card 1200x630 except the registered home poster", () => {
    for (const page of allPages.filter((p) => !p.endsWith("404.html"))) {
      const size = `${meta(html(page), "og:image:width")}x${meta(html(page), "og:image:height")}`;
      expect(size, page).toBe(page === home ? "1800x800" : "1200x630");
    }
  });

  it("dates project schema only when the project has a year", () => {
    for (const s of projectSlugs) {
      const url = `https://victormaes.com/projects/${s}/`;
      const node = jsonLd(html(`dist/projects/${s}/index.html`)).find((e) => e["@id"] === url);
      const year = frontmatter(s, "year");
      if (year) expect(node.dateCreated, s).toBe(year);
      else expect(node, s).not.toHaveProperty("dateCreated");
    }
  });

  it("names each project breadcrumb with the project title", () => {
    for (const s of projectSlugs) {
      const crumbs = jsonLd(html(`dist/projects/${s}/index.html`)).find((e) => e["@type"] === "BreadcrumbList");
      expect(crumbs.itemListElement[1].name, s).toBe(frontmatter(s, "title"));
    }
  });

  it("titles the behind-the-scenes page in its h1", () => {
    const h1 = html("dist/behind-the-scenes/index.html").match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1];
    expect(text(h1)).toBe("Behind the Scenes");
  });
});
