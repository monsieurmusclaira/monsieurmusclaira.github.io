import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { projectSchema } from "../src/lib/project-schema";
import { SITE_NAME } from "../src/config";

const DIR = "src/content/projects";

it('project bodies contain prose or components, not layout wrappers', () => {
  for (const file of readdirSync(DIR).filter((file) => file.endsWith('.mdx'))) {
    const body = readFileSync(join(DIR, file), 'utf8').split(/^---\s*$/m).slice(2).join('---');
    expect(body, file).not.toContain('<section');
    expect(body, file).not.toContain('class="hero');
  }
});

function loadData(slug: string) {
  const text = readFileSync(join(DIR, `${slug}.mdx`), "utf-8");
  const fm = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fm) throw new Error(`No frontmatter in ${slug}.mdx`);
  return projectSchema.parse(parse(fm[1]));
}

const slugs = readdirSync(DIR)
  .filter((f) => f.endsWith(".mdx"))
  .map((f) => f.replace(/\.mdx$/, ""));

describe("project frontmatter SEO invariants", () => {
  for (const slug of slugs) {
    const data = loadData(slug);

    it(`${slug} meta description fits the ~160 char search snippet`, () => {
      expect(data.description.length).toBeGreaterThan(0);
      expect(data.description.length).toBeLessThanOrEqual(160);
    });

    it(`${slug} has a non-empty seoTitle and hero alt text`, () => {
      // The page title is `${seoTitle} | ${SITE_NAME}`, capped at 70 characters.
      expect(data.seoTitle.length).toBeGreaterThan(0);
      expect(`${data.seoTitle} | ${SITE_NAME}`.length).toBeLessThanOrEqual(70);
      expect(data.hero.alt.length).toBeGreaterThan(0);
    });

    it(`${slug} gallery and laurel images all carry alt text`, () => {
      for (const g of data.gallery || []) expect(g.alt.length).toBeGreaterThan(0);
      for (const l of data.laurels || []) expect(l.alt.length).toBeGreaterThan(0);
    });
  }

  it("the interactive VR piece is typed as CreativeWork, not Movie", () => {
    expect(loadData("a-long-goodbye").schemaType).toBe("CreativeWork");
  });

  it("behind-the-scenes images do not use numbered or placeholder alt text", () => {
    const source = readFileSync("src/pages/behind-the-scenes.mdx", "utf-8");
    expect(source).not.toMatch(/alt="[^"]*behind[\s\p{P}]*the[\s\p{P}]*scenes[\s\p{P}]*(?:photo[\s\p{P}]*)?\d+/iu);
    expect(source).not.toMatch(/behind-the-scenes (set still|portrait-format still)/i);
  });

  it("behind-the-scenes alt text describes the photo instead of repeating the caption", () => {
    const source = readFileSync("src/pages/behind-the-scenes.mdx", "utf-8");
    expect(source).not.toMatch(/alt="[^"]* — behind the scenes"/);
  });
});
