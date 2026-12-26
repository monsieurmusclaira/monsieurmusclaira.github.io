// Match ProjectPage's 1152px container, 16px side padding and 12px column gap.
export const gallerySizes = {
  grid: '(min-width: 1152px) 554px, (min-width: 768px) calc((100vw - 44px) / 2), calc(100vw - 32px)',
  wide: '(min-width: 928px) 896px, calc(100vw - 32px)',
  full: '(min-width: 1152px) 1152px, (min-width: 768px) 100vw, calc(100vw - 32px)',
};

// Match the board's clamped padding, capped columns, 30px gaps and 13px frame.
export const polaroidSizes = '(max-width: 560px) calc(min(380px, 100vw - max(32px, 10vw)) - 26px), (max-width: 1024px) calc((min(760px, 90vw) - 30px) / 2 - 26px), calc((min(1180px, 90vw) - 60px) / 3 - 26px)';

/** Widths for full-bleed `object-cover` images. */
export const coverWidths = [768, 1080, 1440, 1920, 2560];

/**
 * `sizes` for an image that covers a box as wide as the viewport and `vh` tall.
 * A landscape still in a tall phone box is drawn far wider than the screen, so
 * `100vw` makes the browser pick a file that is then enlarged and looks soft.
 * The 190vw cap trades some of that sharpness for speed on narrow screens.
 */
export function coverSizes(image: { width: number; height: number }, vh: number, phoneVh = vh) {
  const slot = (height: number) => `max(100vw, min(190vw, ${Math.round((height * image.width) / image.height)}vh))`;
  return phoneVh === vh ? slot(vh) : `(max-width: 639px) ${slot(phoneVh)}, ${slot(vh)}`;
}
