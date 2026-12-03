/**
 * Where a Switch's thumb rests, measured with the stylesheet on.
 *
 * The thumb is absolutely positioned inside a track with a hairline, so its
 * travel is worked out against the box inside the hairline. Written against the
 * outer box instead, an "on" thumb stopped two pixels short of the end, which
 * nothing short of a ruler shows and every switch on a page did.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Switch } from 'neba';
import type { NebaSize } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

let sheet: HTMLStyleElement;

beforeAll(() => {
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(() => {
  sheet.remove();
});

const sizes: NebaSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

/** The thumb's distance from the track's start and end edges, in pixels. */
function gaps(root: HTMLElement) {
  const track = root.querySelector('.neba-switch')!.getBoundingClientRect();
  const thumb = root.querySelector('.neba-switch-thumb')!.getBoundingClientRect();
  const rtl = getComputedStyle(root.querySelector('.neba-switch')!).direction === 'rtl';
  const left = thumb.left - track.left;
  const right = track.right - thumb.right;

  return rtl ? { start: right, end: left } : { start: left, end: right };
}

describe('the thumb of a Switch', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    it(`rests as far from the end when on as from the start when off (${dir})`, async () => {
      const screen = await render(
        <div dir={dir}>
          {sizes.map((size) => (
            <div key={size} data-size={size}>
              <span data-state="off">
                <Switch size={size} aria-label={`${size} off`} />
              </span>
              <span data-state="on">
                <Switch size={size} defaultChecked aria-label={`${size} on`} />
              </span>
            </div>
          ))}
        </div>
      );

      for (const size of sizes) {
        const row = screen.container.querySelector<HTMLElement>(`[data-size="${size}"]`)!;
        const off = gaps(row.querySelector<HTMLElement>('[data-state="off"]')!);
        const on = gaps(row.querySelector<HTMLElement>('[data-state="on"]')!);

        // One pixel of hairline and two of inset.
        expect(off.start, `${size} off`).toBeCloseTo(3, 1);
        expect(on.end, `${size} on`).toBeCloseTo(3, 1);
      }
    });
  }
});
