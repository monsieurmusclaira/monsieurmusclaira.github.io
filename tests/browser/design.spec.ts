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

test('small film card labels keep 4.5:1 contrast over every still', async ({ page }) => {
  await page.goto('/');
  for (const card of await page.locator('.featured-film').all()) {
    await card.scrollIntoViewIfNeeded();
    await card.locator('img').evaluate((img) => (img as HTMLImageElement).decode());
    for (const label of [card.locator('p').first(), card.locator('p').last()]) {
      await label.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const box = await label.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const { x, y, width, height } = range.getBoundingClientRect();
        return { x, y, width, height };
      });
      const colour = await label.evaluate((el) => getComputedStyle(el).color);
      // Photograph the still behind the label with the text itself hidden.
      await label.evaluate((el) => { (el as HTMLElement).style.visibility = 'hidden'; });
      const shot = (await page.screenshot({ clip: box })).toString('base64');
      await label.evaluate((el) => { (el as HTMLElement).style.visibility = ''; });
      const contrast = await page.evaluate(async ({ shot, colour }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${shot}`;
        await img.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
        const context = canvas.getContext('2d', { willReadFrequently: true })!;
        const read = () => context.getImageData(0, 0, img.width, img.height).data;
        const luminance = (data: Uint8ClampedArray, i: number) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, channel) => {
          const value = data[i + channel] / 255;
          return sum + weight * (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        }, 0);
        context.drawImage(img, 0, 0);
        const behind = read();
        context.fillStyle = colour;
        context.fillRect(0, 0, img.width, img.height);
        const text = read();
        const ratios: number[] = [];
        for (let i = 0; i < behind.length; i += 4) {
          const [low, high] = [luminance(behind, i), luminance(text, i)].sort((a, b) => a - b);
          ratios.push((high + 0.05) / (low + 0.05));
        }
        // Ignore the brightest 5% of film grain.
        return ratios.sort((a, b) => a - b)[Math.floor(ratios.length * 0.05)];
      }, { shot, colour });
      expect(contrast, `${await card.getAttribute('href')}: ${await label.textContent()}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('credit labels fit their column', async ({ page }) => {
  await page.goto('/projects/burn/');
  const overflowing = await page.locator('[data-credit-group] dt').evaluateAll((cells) => cells.filter((cell) => {
    const range = document.createRange();
    range.selectNodeContents(cell.querySelector('span')!);
    return range.getBoundingClientRect().width > cell.getBoundingClientRect().width;
  }).map((cell) => cell.textContent?.trim()));
  expect(overflowing).toEqual([]);
});

test('jumping to the filmography draws no focus line across the page', async ({ page }) => {
  await page.goto('/#all-work');
  await expect(page.locator('#all-work')).toBeFocused();
  expect(await page.locator('#all-work').evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
});

test('filmography rows share one right edge and keep titles on one line', async ({ page }) => {
  test.skip(page.viewportSize()!.width < 640, 'Phones stack each row.');
  await page.goto('/');
  const rows = await page.locator('#work-list a').evaluateAll((links) => links.map((link) => {
    const [title, , meta] = [...link.children].map((el) => el.getBoundingClientRect());
    return { right: Math.round(meta.right), titleHeight: title.height, sameLine: Math.abs(title.bottom - meta.bottom) < 12 };
  }));
  expect(new Set(rows.map((row) => row.right)).size).toBe(1);
  expect(rows.every((row) => row.titleHeight < 40 && row.sameLine)).toBe(true);
});

test.describe('scroll reveal', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('never leaves content hidden, and keeps the notes tilted', async ({ page }) => {
    for (const path of ['/', '/projects/burn/', '/behind-the-scenes/']) {
      await page.goto(path);
      const hidden = await page.evaluate(async () => {
        const found: string[] = [];
        for (let y = 0; y <= document.documentElement.scrollHeight; y += 300) {
          scrollTo(0, y);
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          for (const el of document.querySelectorAll('[data-aos]')) {
            const box = el.getBoundingClientRect();
            if (box.width && box.bottom > 0 && box.top < innerHeight - 320 && Number(getComputedStyle(el).opacity) < 0.99) found.push(`${y}: ${el.className}`);
          }
        }
        return found;
      });
      expect(hidden, path).toEqual([]);
    }
    expect(await page.locator('.scrapbook-note').first().evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
  });
});
