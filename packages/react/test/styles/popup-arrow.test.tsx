/**
 * The wedge a Tooltip, a Popover and a HoverCard point at their trigger with.
 *
 * Base UI places the arrow along the popup's edge and says which side it is on;
 * how far it stands out of that edge is the stylesheet's. The wedge is drawn
 * pointing down and turned to match, so the turned box is what has to be out
 * of the popup: its whole depth past the edge, less the one pixel it overlaps
 * by so no seam shows, and on every side, not only the two it was first drawn
 * for.
 */
import * as React from 'react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import { Button, HoverCard, Popover, TextLink, Tooltip } from 'neba';
import type { NebaSide } from 'neba';
import standaloneCss from '../../src/standalone.css?inline';

let sheet: HTMLStyleElement;

beforeAll(async () => {
  // Wide enough that no popup has to flip to the other side.
  await page.viewport(1280, 900);
  sheet = document.createElement('style');
  sheet.textContent = standaloneCss;
  document.head.append(sheet);
});

afterAll(async () => {
  sheet.remove();
  // The runner's own window, for the files after this one.
  await page.viewport(414, 896);
});

const sides: NebaSide[] = ['top', 'bottom', 'left', 'right'];

/**
 * How far the wedge reaches past the inside of the popup's edge on `side`. A
 * popup with a hairline has the wedge cover it, so the line does not cross the
 * wedge's base, and an absolutely placed child is measured from inside it.
 */
function reach(side: NebaSide, wedge: DOMRect, popup: HTMLElement): number {
  const box = popup.getBoundingClientRect();
  const style = getComputedStyle(popup);

  switch (side) {
    case 'top':
      return wedge.bottom - (box.bottom - parseFloat(style.borderBottomWidth));
    case 'bottom':
      return box.top + parseFloat(style.borderTopWidth) - wedge.top;
    case 'left':
      return wedge.right - (box.right - parseFloat(style.borderRightWidth));
    case 'right':
      return box.left + parseFloat(style.borderLeftWidth) - wedge.left;
  }
}

function frame(children: React.ReactNode) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', width: 1200, height: 800 }}>
      {children}
    </div>
  );
}

const popups: [name: string, draw: (side: NebaSide) => React.ReactNode][] = [
  [
    'Tooltip',
    (side) => (
      <Tooltip content="Copy" side={side} open>
        <Button>Copy</Button>
      </Tooltip>
    )
  ],
  [
    'Popover',
    (side) => (
      <Popover trigger={<Button>Share</Button>} title="Share" side={side} arrow defaultOpen />
    )
  ],
  [
    'HoverCard',
    (side) => (
      <HoverCard
        trigger={<TextLink href="#neba">neba</TextLink>}
        title="Neba"
        side={side}
        arrow
        open
        onOpenChange={() => {}}
      />
    )
  ]
];

describe('a popup arrow', () => {
  for (const [name, draw] of popups) {
    for (const side of sides) {
      it(`stands out of a ${name} on its ${side}`, async () => {
        await render(frame(draw(side)));

        const svg = await expect
          .poll(() => document.querySelector('[data-side] > svg[aria-hidden="true"]'))
          .toBeTruthy()
          .then(() => document.querySelector('[data-side] > svg[aria-hidden="true"]')!);
        const arrow = svg.parentElement!;
        const popup = arrow.parentElement!;

        expect(arrow.getAttribute('data-side')).toBe(side);

        const wedge = svg.getBoundingClientRect();
        const depth = Math.min(wedge.width, wedge.height);

        // At rest, past every transition the popup arrives with.
        await expect
          .poll(() => reach(side, svg.getBoundingClientRect(), popup))
          .toBeGreaterThanOrEqual(depth - 1.5);
      });
    }
  }
});
