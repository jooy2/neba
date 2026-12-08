/**
 * A Calendar measured with the stylesheet on: its width across months and
 * views, where the grid sits under its header, and the fill of a chosen day.
 *
 * The day view's header is wider than seven cells, and it set the calendar's
 * width, so September widened the calendar, the month view took it back in,
 * and the grid stayed at the start under it. And the calendar on a page wrote
 * a container's slots, which have no fill, so a chosen day was only bolder.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { Calendar } from 'neba';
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

const width = (element: Element) => element.getBoundingClientRect().width;

describe('Calendar', () => {
  it('is as wide in every month and view as in the widest, with the grid centred', async () => {
    const screen = await render(
      <Calendar locale="en-US" defaultMonth={new Date(2026, 4, 1)} data-testid="cal" />
    );
    const root = screen.getByTestId('cal').element();
    const grid = screen.getByRole('grid').element().parentElement as HTMLElement;
    const may = width(root);

    const start = grid.getBoundingClientRect().left - root.getBoundingClientRect().left;
    const end = root.getBoundingClientRect().right - grid.getBoundingClientRect().right;

    expect(start).toBeCloseTo(end, 0);

    for (let step = 0; step < 4; step++) {
      await screen.getByRole('button', { name: 'Next month' }).click();
    }

    await expect.element(screen.getByRole('button', { name: 'September' })).toBeInTheDocument();
    expect(width(root)).toBeCloseTo(may, 1);

    await screen.getByRole('button', { name: 'September' }).click();
    await expect.element(screen.getByRole('button', { name: '2026' })).toBeInTheDocument();
    expect(width(root)).toBeCloseTo(may, 1);

    await screen.getByRole('button', { name: '2026' }).click();
    await expect
      .element(screen.getByRole('button', { name: 'Next month' }))
      .not.toBeInTheDocument();
    expect(width(root)).toBeCloseTo(may, 1);
  });

  it('fills the chosen day on a page, as in a picker', async () => {
    const screen = await render(
      <Calendar locale="en-US" defaultValue={new Date(2026, 6, 15)} data-testid="cal" />
    );
    const day = screen.getByRole('gridcell', { selected: true }).element();
    const fill = getComputedStyle(day.querySelector('button') ?? day).backgroundColor;

    expect(fill).not.toBe('rgba(0, 0, 0, 0)');
  });
});
