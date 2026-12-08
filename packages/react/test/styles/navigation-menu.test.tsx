/**
 * A NavigationMenu under the stylesheet: a rail's rows, and the glyph beside a
 * link in a panel. Both are sizes and places the classes decide, which no
 * component test can see.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { NavigationMenu, NavigationMenuItem, NavigationMenuLink } from 'neba';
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

describe('NavigationMenu under the stylesheet', () => {
  // Each row was as wide as its own words, so the wash under the pointer was a
  // different width on every row of the rail.
  it('lays a rail out as rows as wide as the rail, words at the start', async () => {
    const screen = await render(
      <NavigationMenu orientation="vertical" aria-label="Sections" style={{ width: 240 }}>
        <NavigationMenuItem label="Overview" href="#overview" />
        <NavigationMenuItem label="Deployments">
          <NavigationMenuLink href="#production" title="Production" />
        </NavigationMenuItem>
      </NavigationMenu>
    );
    const link = screen.getByRole('link', { name: 'Overview' }).element();
    const trigger = screen.getByRole('button', { name: 'Deployments' }).element();
    const chevron = trigger.querySelector('svg')!;

    for (const row of [link, trigger]) {
      expect(row.getBoundingClientRect().width).toBe(240);
    }

    // The chevron is at the end of its row, and the words of both rows start
    // at the same place. Both within a twentieth of a pixel, since WebKit
    // places what is inside a row a few thousandths of one off the grid it
    // lays the row out on.
    expect(
      trigger.getBoundingClientRect().right - chevron.getBoundingClientRect().right
    ).toBeCloseTo(parseFloat(getComputedStyle(trigger).paddingInlineEnd), 1);

    const start = (row: Element) => {
      const range = document.createRange();

      range.selectNodeContents(row);

      return [...range.getClientRects()][0].left;
    };

    expect(start(trigger)).toBeCloseTo(start(link), 1);
  });

  // The glyph was 1.2em of the page's text, whatever `size` the menu was.
  it("sets a link's glyph at the size of its title", async () => {
    const glyphs = await Promise.all(
      (['xs', 'xl'] as NebaSize[]).map(async (size) => {
        const screen = await render(
          <NavigationMenu size={size} defaultValue="products">
            <NavigationMenuItem label="Products" value="products">
              <NavigationMenuLink
                href="#analytics"
                title={`Analytics ${size}`}
                startIcon={<svg viewBox="0 0 10 10" data-testid={`glyph-${size}`} />}
              />
            </NavigationMenuItem>
          </NavigationMenu>
        );
        const glyph = screen.getByTestId(`glyph-${size}`);

        await expect.element(glyph).toBeInTheDocument();

        const title = screen.getByText(`Analytics ${size}`).element();

        return {
          width: glyph.element().getBoundingClientRect().width,
          title: parseFloat(getComputedStyle(title).fontSize)
        };
      })
    );

    for (const { width, title } of glyphs) {
      expect(width).toBeCloseTo(title * 1.2, 1);
    }

    expect(glyphs[0].width).toBeLessThan(glyphs[1].width);
  });
});
