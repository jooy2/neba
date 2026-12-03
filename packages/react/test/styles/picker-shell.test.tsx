/**
 * A picker measured with the stylesheet on: where its popup starts, and its
 * width as a value arrives and leaves.
 *
 * The popup hung off the trigger button inside the field's padding, so it
 * started about 17 pixels in from the field's edge, where a Select's list
 * starts at the edge. And a clearable picker's × sat outside the width sizer,
 * so the field grew by the ×'s width when a value arrived.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { DatePicker, DateRangePicker, TreeSelect } from 'neba';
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

/** The box with the field's edge: the trigger button's parent. */
function shellOf(trigger: Element) {
  return trigger.parentElement as HTMLElement;
}

describe('picker shell', () => {
  it('opens its popup at the edge of the field', async () => {
    const screen = await render(
      <div style={{ padding: 40 }}>
        <DatePicker locale="en-US" label="Ships on" defaultMonth={new Date(2026, 6, 1)} />
      </div>
    );
    const trigger = screen.getByRole('button', { name: 'Ships on', exact: false });

    await trigger.click();

    const grid = screen.getByRole('grid');

    await expect.element(grid).toBeVisible();

    const popup = grid.element().closest('[data-side]') ?? grid.element().parentElement;
    const field = shellOf(trigger.element()).getBoundingClientRect();

    await expect
      .poll(() => (popup as HTMLElement).getBoundingClientRect().left)
      .toBeCloseTo(field.left, 0);
  });

  it('keeps a clearable field one width as its value comes and goes', async () => {
    const screen = await render(
      <DatePicker
        locale="en-US"
        label="Ships on"
        placeholder="Pick a day"
        defaultValue={new Date(2026, 6, 27)}
        clearable
      />
    );
    const trigger = screen.getByRole('button', { name: 'Ships on', exact: false });
    const filled = shellOf(trigger.element()).getBoundingClientRect().width;

    await screen.getByRole('button', { name: 'Clear' }).click();
    await expect.element(screen.getByText('Pick a day')).toBeInTheDocument();

    expect(shellOf(trigger.element()).getBoundingClientRect().width).toBeCloseTo(filled, 1);
  });

  // A TreeSelect gave the shell nothing to measure, so its field was as wide
  // as whichever label it held.
  it('keeps a TreeSelect one width whichever label it holds', async () => {
    const items = [
      { value: 'kr', label: 'Korea' },
      { value: 'uk', label: 'United Kingdom of Great Britain' }
    ];
    const screen = await render(<TreeSelect label="Region" items={items} value={['kr']} />);
    const trigger = screen.getByRole('button', { name: 'Region', exact: false });
    const short = shellOf(trigger.element()).getBoundingClientRect().width;

    await screen.rerender(<TreeSelect label="Region" items={items} value={['uk']} />);

    expect(shellOf(trigger.element()).getBoundingClientRect().width).toBeCloseTo(short, 1);
  });

  // The column read the calendar's cell, which is set on the calendar beside
  // it rather than above it, so it took the fallback and stopped at 256 pixels
  // at every size.
  it("caps a DateRangePicker's presets at eight of its own cells", async () => {
    const presets = Array.from({ length: 20 }, (_, index) => ({
      label: `Preset ${index + 1}`,
      value: { start: new Date(2026, 6, 1), end: new Date(2026, 6, 1 + index) }
    }));
    const heights: number[] = [];

    for (const size of ['xs', 'xl'] as const) {
      const screen = await render(
        <DateRangePicker label="Stay" size={size} presets={presets} defaultOpen />
      );
      const column = (await screen.getByRole('button', { name: 'Preset 1' }).element())
        .parentElement as HTMLElement;

      heights.push(column.getBoundingClientRect().height);
      screen.unmount();
    }

    expect(heights[0]).toBeLessThan(heights[1]);
  });
});
