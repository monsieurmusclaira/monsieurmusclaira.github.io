import { test, expect, navigate } from './fixtures';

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

  test('fades content in as it scrolls into view', async ({ page }) => {
    for (const path of ['/', '/projects/burn/', '/behind-the-scenes/']) {
      await page.goto(path);
      if (!await page.evaluate(() => CSS.supports('animation-timeline: view()'))) return;
      const opacities = await page.evaluate(async () => {
        const el = [...document.querySelectorAll<HTMLElement>('[data-aos]')].find((item) => item.getBoundingClientRect().top > innerHeight * 1.5)!;
        const seen: number[] = [];
        for (const depth of [60, 120, 300]) {
          let top = 0;
          for (let box: HTMLElement | null = el; box; box = box.offsetParent as HTMLElement | null) top += box.offsetTop;
          scrollTo({ top: top - innerHeight + depth, behavior: 'instant' });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          seen.push(Number(getComputedStyle(el).opacity));
        }
        return seen;
      });
      expect(opacities[0], path).toBeLessThan(0.5);
      expect(opacities[1], path).toBeGreaterThan(opacities[0]);
      expect(opacities[2], path).toBe(1);
    }
  });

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

test('behind the scenes has chapter links and stays compact on phones', async ({ page }) => {
  await page.goto('/behind-the-scenes/');
  const targets = await page.locator('.bts-chapters a').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(targets).toHaveLength(5);
  for (const target of targets) await expect(page.locator(target)).toHaveCount(1);
  if (page.viewportSize()!.width < 560) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(16_000);
});

test.describe('behind the scenes photos', () => {
  const isPhoto = (url: string) => /-bts-\d+\./.test(url);

  test('load one at a time, and only near the screen', async ({ page }) => {
    let active = 0, most = 0, total = 0;
    await page.route((url) => isPhoto(url.pathname), async (route) => {
      total++;
      most = Math.max(most, ++active);
      await new Promise((resolve) => setTimeout(resolve, 60));
      active--;
      await route.continue();
    });
    await page.goto('/behind-the-scenes/');
    await page.waitForTimeout(1_000);
    expect(total).toBeLessThan(8);

    // Jump down: the photos now on screen load, still one by one.
    await page.locator('#bearer-of-bad-news').evaluate((note) => note.scrollIntoView({ behavior: 'instant' }));
    await expect.poll(() => page.locator('.polaroid img').evaluateAll((images) => {
      const visible = images.filter((image) => {
        const box = image.parentElement!.getBoundingClientRect();
        return box.bottom > 0 && box.top < innerHeight;
      }) as HTMLImageElement[];
      return visible.length > 0 && visible.every((image) => image.complete && image.naturalWidth > 0 && image.offsetHeight > 0);
    })).toBe(true);
    expect(most).toBe(1);
  });

  test('line up at the top of every column', async ({ page }) => {
    await page.goto('/behind-the-scenes/');
    const uneven = await page.locator('.bts-scatter').evaluateAll((boards) => boards.map((board) => {
      const tops = new Map<number, number>();
      for (const photo of board.querySelectorAll<HTMLElement>('.polaroid')) tops.set(photo.offsetLeft, Math.min(photo.offsetTop, tops.get(photo.offsetLeft) ?? Infinity));
      return Math.max(...tops.values()) - Math.min(...tops.values());
    }).filter((gap) => gap > 2));
    expect(uneven).toEqual([]);
  });

  test('carry on after a photo fails', async ({ page }) => {
    await page.route(/a-long-goodbye-bts-01\./, (route) => route.abort());
    await page.goto('/behind-the-scenes/');
    const second = page.locator('.polaroid img').nth(1);
    await page.locator('.polaroid').nth(1).scrollIntoViewIfNeeded();
    await expect.poll(() => second.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('still show', async ({ page }) => {
      await page.goto('/behind-the-scenes/');
      await expect(page.locator('.polaroid img').first()).toBeVisible();
    });
  });
});

test('opening a still fetches its neighbours', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  await page.goto('/projects/burn/');
  const stills = page.locator('a[data-lightbox-id]');
  const next = await stills.nth(1).evaluate((link) => (link as HTMLAnchorElement).href);
  expect(requested).not.toContain(next);
  await stills.first().click();
  await expect.poll(() => requested.includes(next)).toBe(true);
});

test('the next project still morphs into its hero', async ({ page }) => {
  await page.goto('/projects/burn/');
  const next = page.locator('a[href="/projects/moonlight-woman/"]').last();
  const name = () => page.locator('main div').evaluateAll((els) => els.map((el) => getComputedStyle(el).viewTransitionName).filter((value) => value === 'hero-moonlight-woman').length);
  expect(await name()).toBe(1);
  await navigate(page, () => next.click());
  await expect(page).toHaveURL(/moonlight-woman/);
  expect(await name()).toBe(1);
});
