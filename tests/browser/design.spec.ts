import { test, expect } from './fixtures';

test('full-bleed stills are sharp on a 2x phone', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await context.route('**/*', (route) => new URL(route.request().url()).origin === new URL(baseURL!).origin ? route.continue() : route.abort());
  const page = await context.newPage();
  try {
    for (const [path, selector] of [['/', '.featured-film img'], ['/projects/burn/', 'main img'], ['/about/', 'main img']]) {
      await page.goto(`${baseURL}${path}`);
      const image = page.locator(selector).first();
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
      // Image pixels per CSS pixel, for the size `object-cover` really draws.
      const density = await image.evaluate((el) => {
        const img = el as HTMLImageElement;
        const box = img.getBoundingClientRect();
        const file = img.srcset.split(',').map((value) => value.trim().split(' ')).find(([url]) => new URL(url, location.href).href === img.currentSrc)!;
        return parseInt(file[1], 10) / Math.max(box.width, box.height * (img.naturalWidth / img.naturalHeight));
      });
      expect(density, path).toBeGreaterThan(1.2);
    }
  } finally { await context.close(); }
});
