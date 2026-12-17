/**
 * A pinned Pill centred between the screen's side insets.
 *
 * The classes that place it are arbitrary values over `env()`, which Tailwind
 * has to have generated for the lozenge to be centred at all: with neither
 * edge set, a fixed box sits where the flow left it.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Pill } from 'neba';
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

describe('safe area', () => {
  it('centres a fixed Pill between the side insets', async () => {
    const screen = await render(
      <div style={{ paddingInlineStart: 40 }}>
        <Pill position="fixed" side="bottom" data-testid="pill">
          Recording
        </Pill>
      </div>
    );
    const element = screen.getByTestId('pill').element();
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();

    // A desktop browser has no inset, so each edge is at the window's.
    expect(style.left).toBe('0px');
    expect(style.right).toBe('0px');
    expect(
      Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2)
    ).toBeLessThan(1);
  });
});
