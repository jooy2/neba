/**
 * Where a Header's slots sit, measured with the stylesheet on.
 *
 * With `align="start"` the middle grows and pushes the actions to the far end.
 * With nothing in the middle, nothing pushed them, and they came straight after
 * the brand.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Header } from 'neba';
import type { NebaAlign } from 'neba';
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

/** How far the last slot stops short of the row's content edge, in pixels. */
function endGap(bar: HTMLElement) {
  const row = bar.firstElementChild as HTMLElement;
  const end = row.lastElementChild as HTMLElement;
  const style = getComputedStyle(row);
  const rtl = style.direction === 'rtl';
  const box = row.getBoundingClientRect();
  const slot = end.getBoundingClientRect();

  return rtl
    ? slot.left - (box.left + parseFloat(style.paddingLeft))
    : box.right - parseFloat(style.paddingRight) - slot.right;
}

describe('the actions of a Header', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const align of ['start', 'center', 'end'] as NebaAlign[]) {
      it(`sit at the far end with no middle (${align}, ${dir})`, async () => {
        const screen = await render(
          <div dir={dir} style={{ width: 640 }}>
            <Header
              position="static"
              align={align}
              brand={<span>Neba</span>}
              actions={<button type="button">Sign in</button>}
            />
          </div>
        );

        expect(endGap(screen.getByRole('banner').element() as HTMLElement)).toBeCloseTo(0, 0);
      });
    }

    it(`still sit at the far end beside a middle (${dir})`, async () => {
      const screen = await render(
        <div dir={dir} style={{ width: 640 }}>
          <Header
            position="static"
            brand={<span>Neba</span>}
            actions={<button type="button">Sign in</button>}
          >
            <a href="/docs">Docs</a>
          </Header>
        </div>
      );

      expect(endGap(screen.getByRole('banner').element() as HTMLElement)).toBeCloseTo(0, 0);
    });
  }
});
