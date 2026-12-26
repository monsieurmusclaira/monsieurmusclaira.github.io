/**
 * Loads the Behind the Scenes photos one at a time, those on screen first.
 * Chrome's own lazy loading reaches 1,250 px or more past the screen, which on
 * this dense board meant about 25 photos at once.
 * polaroid.css keeps a photo unloaded until its polaroid has `data-shown`.
 *
 * Positions are measured directly: WebKit's IntersectionObserver misplaces
 * photos at the top of a CSS column, so some on screen were never reported.
 */
let busy = false;

/** The unloaded photo closest to the screen, up to half a screen away. */
function nextPhoto() {
  let next: HTMLElement | undefined;
  let nearest = innerHeight / 2;
  let highest = Infinity;
  for (const photo of document.querySelectorAll<HTMLElement>('.polaroid:not([data-shown])')) {
    const { top, bottom } = photo.getBoundingClientRect();
    const distance = Math.max(0, top - innerHeight, -bottom);
    if (distance > nearest || (distance === nearest && top >= highest)) continue;
    next = photo;
    nearest = distance;
    highest = top;
  }
  return next;
}

async function loadPhotos() {
  if (busy) return;
  busy = true;
  for (let photo = nextPhoto(); photo; photo = nextPhoto()) {
    const image = photo.querySelector('img')!;
    const settled = new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
      // One stalled photo must not hold up the rest.
      setTimeout(resolve, 3_000);
    });
    image.loading = 'eager';
    photo.dataset.shown = '';
    if (!image.complete) await settled;
  }
  busy = false;
}

document.addEventListener('astro:page-load', loadPhotos);
addEventListener('scroll', loadPhotos, { passive: true });
addEventListener('resize', loadPhotos);
