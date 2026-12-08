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
import { page } from 'vitest/browser';
import { DatePicker, DateRangePicker, DateTimePicker, TreeSelect } from 'neba';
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
  afterAll(async () => {
    await page.viewport(414, 896);
  });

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
    // Beside the calendar, which it is only on a window wider than a phone.
    await page.viewport(1024, 800);

    const screen = await render(
      <DateRangePicker label="Stay" size="xs" presets={presets} defaultOpen />
    );
    const first = screen.getByRole('button', { name: 'Preset 1' });
    const height = () => first.element().parentElement!.getBoundingClientRect().height;

    await expect.element(first).toBeInTheDocument();

    const xs = height();

    await screen.rerender(<DateRangePicker label="Stay" size="xl" presets={presets} defaultOpen />);
    await expect.poll(height).toBeGreaterThan(xs);
  });

  describe('on a phone', () => {
    const PHONE = 390;

    // Side by side, a calendar and a clock were about 490 pixels at md, two
    // months 530 and two months with presets 630, against a 390-pixel phone.
    it('puts the clock under the calendar, inside the window', async () => {
      await page.viewport(PHONE, 800);
      const screen = await render(
        <DateTimePicker locale="en-US" label="Runs at" defaultMonth={new Date(2026, 6, 1)} />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();

      const grid = screen.getByRole('grid');
      const hours = screen.getByRole('listbox', { name: 'Hour' });

      await expect.element(hours).toBeInTheDocument();

      const popup = grid.element().closest<HTMLElement>('[role="dialog"]')!.getBoundingClientRect();

      expect(hours.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
        grid.element().getBoundingClientRect().bottom
      );
      expect(popup.left).toBeGreaterThanOrEqual(0);
      expect(popup.right).toBeLessThanOrEqual(PHONE);
    });

    it('shows one month with the presets above it, inside the window', async () => {
      await page.viewport(PHONE, 800);
      const screen = await render(
        <DateRangePicker
          locale="en-US"
          label="Stay"
          defaultMonth={new Date(2026, 6, 1)}
          presets={['Last 7 days', 'Last 30 days', 'This month', 'This quarter'].map((label) => ({
            label,
            value: { start: new Date(2026, 6, 1), end: new Date(2026, 6, 7) }
          }))}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      const grid = screen.getByRole('grid');

      await expect.element(grid).toBeInTheDocument();

      const popup = grid.element().closest<HTMLElement>('[role="dialog"]')!.getBoundingClientRect();
      const presets = screen
        .getByRole('button', { name: /^(Last|This) / })
        .elements()
        .map((one) => one.getBoundingClientRect());

      expect(screen.getByRole('grid').elements()).toHaveLength(1);
      expect(Math.max(...presets.map((one) => one.bottom))).toBeLessThanOrEqual(
        grid.element().getBoundingClientRect().top
      );
      expect(popup.left).toBeGreaterThanOrEqual(0);
      expect(popup.right).toBeLessThanOrEqual(PHONE);
    });
  });
});
