import * as React from 'react';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { page, userEvent } from 'vitest/browser';
import { DateRangePicker } from 'neba';

/*
 * Base UI's button, counting its renders and otherwise untouched. Every Button
 * in the calendars' headers is one, and whether they are drawn again as the
 * pointer moves is what one test below is about; nothing in the document
 * changes when they are.
 */
const buttonRenders = vi.hoisted(() => ({ count: 0 }));

vi.mock('@base-ui/react/button', async (importOriginal) => {
  const original = await importOriginal<typeof import('@base-ui/react/button')>();
  const Button = React.forwardRef<HTMLElement, React.ComponentProps<typeof original.Button>>(
    function Button(props, ref) {
      buttonRenders.count += 1;

      return <original.Button ref={ref} {...props} />;
    }
  );

  return { ...original, Button };
});

const LOCALE = 'en-US';

const JULY = new Date(2026, 6, 1);

/**
 * Wide enough for two months side by side. The runner's own window is a
 * phone's, where the popup shows one month whatever `monthCount` says.
 */
const WIDE = 1024;
const NARROW = 390;

beforeEach(async () => {
  await page.viewport(WIDE, 800);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

describe('DateRangePicker', () => {
  describe('rendering', () => {
    it('renders a button named by its label', async () => {
      const screen = await render(<DateRangePicker locale={LOCALE} label="Stay" />);

      await expect
        .element(screen.getByRole('button', { name: 'Stay', exact: false }))
        .toBeInTheDocument();
    });

    it('shows a placeholder for each end while it is unchosen', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          startPlaceholder="Check in"
          endPlaceholder="Check out"
        />
      );

      await expect.element(screen.getByText('Check in')).toBeInTheDocument();
      await expect.element(screen.getByText('Check out')).toBeInTheDocument();
    });

    it('writes both ends when it has them', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
        />
      );

      await expect.element(screen.getByText('Jul 3, 2026')).toBeInTheDocument();
      await expect.element(screen.getByText('Jul 9, 2026')).toBeInTheDocument();
    });

    it('opens two months side by side', async () => {
      const screen = await render(
        <DateRangePicker locale={LOCALE} label="Stay" defaultMonth={JULY} />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      expect(screen.getByRole('grid').elements()).toHaveLength(2);
      await expect
        .element(screen.getByRole('gridcell', { name: 'Saturday, August 1, 2026' }))
        .toBeInTheDocument();
    });

    it('opens one month when asked for one', async () => {
      const screen = await render(
        <DateRangePicker locale={LOCALE} label="Stay" defaultMonth={JULY} monthCount={1} />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      expect(screen.getByRole('grid').elements()).toHaveLength(1);
    });

    // Two months side by side are wider than a phone at every size but xs.
    it('opens one month on a window narrower than sm', async () => {
      await page.viewport(NARROW, 800);
      const screen = await render(
        <DateRangePicker locale={LOCALE} label="Stay" defaultMonth={JULY} />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      await expect.element(screen.getByRole('grid')).toBeInTheDocument();
      expect(screen.getByRole('grid').elements()).toHaveLength(1);
      // The month has the forward stepper the second panel would otherwise hold.
      await expect.element(screen.getByRole('button', { name: 'Next month' })).toBeInTheDocument();
    });
  });

  describe('choosing a range', () => {
    it('takes the two ends in two clicks and closes', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Friday, July 3, 2026' }).click();

      // Half a range is the picker's own business: nothing is reported yet.
      expect(onValueChange).not.toHaveBeenCalled();
      await expect.element(screen.getByRole('grid').first()).toBeInTheDocument();

      await screen.getByRole('gridcell', { name: 'Thursday, July 9, 2026' }).click();

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0][0]).toEqual({
        start: new Date(2026, 6, 3),
        end: new Date(2026, 6, 9)
      });
      await expect.poll(() => screen.getByRole('grid').query()).toBeNull();
    });

    // The picker sorted a backwards second press into the start of the range,
    // while a Calendar took the same press as a new start.
    it('starts a new range at a day before the start', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Thursday, July 9, 2026' }).click();
      await screen.getByRole('gridcell', { name: 'Friday, July 3, 2026' }).click();

      expect(onValueChange).not.toHaveBeenCalled();
      await expect.element(screen.getByRole('grid').first()).toBeInTheDocument();

      await screen.getByRole('gridcell', { name: 'Tuesday, July 7, 2026' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith({
        start: new Date(2026, 6, 3),
        end: new Date(2026, 6, 7)
      });
    });

    it('spans the two months on screen', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Monday, July 27, 2026' }).click();
      await screen.getByRole('gridcell', { name: 'Monday, August 3, 2026' }).click();

      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange.mock.calls[0][0]).toEqual({
        start: new Date(2026, 6, 27),
        end: new Date(2026, 7, 3)
      });
    });

    it('marks both ends as chosen', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      await expect
        .element(screen.getByRole('gridcell', { name: 'Friday, July 3, 2026' }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(screen.getByRole('gridcell', { name: 'Thursday, July 9, 2026' }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(screen.getByRole('gridcell', { name: 'Monday, July 6, 2026' }))
        .toHaveAttribute('aria-selected', 'false');
    });

    it('starts a new range on the click after a finished one', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          closeOnSelect={false}
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Monday, July 20, 2026' }).click();

      expect(onValueChange).not.toHaveBeenCalled();

      await screen.getByRole('gridcell', { name: 'Wednesday, July 22, 2026' }).click();

      expect(onValueChange).toHaveBeenCalledWith({
        start: new Date(2026, 6, 20),
        end: new Date(2026, 6, 22)
      });
    });

    // The first press committed half a range, so closing the popup there lost
    // the range that had been chosen, although the docs said it was kept.
    it('keeps the previous range when the popup closes after one press', async () => {
      const onValueChange = vi.fn();
      const before = { start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) };
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          defaultValue={before}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Monday, July 20, 2026' }).click();
      await userEvent.keyboard('{Escape}');

      await expect.poll(() => screen.getByRole('grid').query()).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();
      await expect
        .element(screen.getByRole('button', { name: 'Stay', exact: false }))
        .toMatchTextContent(/Jul 3.*Jul 9/);
    });
  });

  describe('the band under the pointer', () => {
    /** Whether a day is drawn inside the band, and not at one of its ends. */
    const inBand = (element: Element) => element.className.split(' ').includes('bg-(--n-soft)');

    it('follows the pointer from the first press, and starts again at a new one', async () => {
      const screen = await render(
        <DateRangePicker locale={LOCALE} label="Stay" defaultMonth={JULY} />
      );
      const day = (name: string) => screen.getByRole('gridcell', { name });

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await day('Friday, July 3, 2026').click();
      await userEvent.hover(day('Thursday, July 9, 2026'));

      await expect.poll(() => inBand(day('Monday, July 6, 2026').element())).toBe(true);
      expect(inBand(day('Sunday, July 12, 2026').element())).toBe(false);

      // Before the start, so a new start: the band is the new press alone.
      await day('Wednesday, July 1, 2026').click();

      await expect.poll(() => inBand(day('Monday, July 6, 2026').element())).toBe(false);
      expect(inBand(day('Thursday, July 2, 2026').element())).toBe(false);
    });

    // Every cell the pointer entered drew both months again, and asked the
    // caller about all sixty-two days on them each time.
    it('does not ask shouldDisableDate again as the pointer moves', async () => {
      const shouldDisableDate = vi.fn(() => false);
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          shouldDisableDate={shouldDisableDate}
        />
      );
      const day = (name: string) => screen.getByRole('gridcell', { name });

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await day('Friday, July 3, 2026').click();
      shouldDisableDate.mockClear();

      await userEvent.hover(day('Thursday, July 9, 2026'));
      await userEvent.hover(day('Monday, August 3, 2026'));

      await expect.poll(() => inBand(day('Friday, July 31, 2026').element())).toBe(true);
      expect(shouldDisableDate).not.toHaveBeenCalled();
    });

    // Both headers were drawn again, every Button in them, for every cell the
    // band reached, though nothing they show depends on it.
    it('does not draw the headers again as the pointer moves', async () => {
      const screen = await render(
        <DateRangePicker locale={LOCALE} label="Stay" defaultMonth={JULY} />
      );
      const day = (name: string) => screen.getByRole('gridcell', { name });

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await day('Friday, July 3, 2026').click();
      await expect.element(screen.getByRole('button', { name: 'Next month' })).toBeVisible();
      buttonRenders.count = 0;

      await userEvent.hover(day('Thursday, July 9, 2026'));
      await userEvent.hover(day('Monday, August 3, 2026'));

      await expect.poll(() => inBand(day('Friday, July 31, 2026').element())).toBe(true);
      expect(buttonRenders.count).toBe(0);

      // And the steppers still step: the pair moves on a month.
      await screen.getByRole('button', { name: 'Next month' }).click();

      await expect
        .element(screen.getByRole('gridcell', { name: 'Monday, September 14, 2026' }))
        .toBeVisible();
    });
  });

  describe('presets', () => {
    it('applies a preset and closes', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          onValueChange={onValueChange}
          presets={[
            {
              label: 'First week',
              value: { start: new Date(2026, 6, 1), end: new Date(2026, 6, 7) }
            }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await screen.getByRole('button', { name: 'First week' }).click();

      expect(onValueChange).toHaveBeenCalledWith({
        start: new Date(2026, 6, 1),
        end: new Date(2026, 6, 7)
      });
    });

    it('works a preset that is a function out again when it is pressed', async () => {
      const onValueChange = vi.fn();
      let first = 1;
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          onValueChange={onValueChange}
          presets={[
            {
              label: 'Last 7 days',
              value: () => ({ start: new Date(2026, 6, first), end: new Date(2026, 6, first + 6) })
            }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await expect.element(screen.getByRole('button', { name: 'Last 7 days' })).toBeEnabled();

      // Today moved on while the popup was open.
      first = 3;
      await screen.getByRole('button', { name: 'Last 7 days' }).click();

      expect(onValueChange).toHaveBeenCalledWith({
        start: new Date(2026, 6, 3),
        end: new Date(2026, 6, 9)
      });
    });

    it('disables a preset that starts or ends outside the bounds or on a blocked day', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          minDate={new Date(2026, 6, 1)}
          maxDate={new Date(2026, 6, 31)}
          shouldDisableDate={(date) => date.getDate() === 15}
          presets={[
            {
              label: 'Late June',
              value: { start: new Date(2026, 5, 25), end: new Date(2026, 6, 2) }
            },
            {
              label: 'Into August',
              value: { start: new Date(2026, 6, 28), end: new Date(2026, 7, 3) }
            },
            {
              label: 'From the 15th',
              value: { start: new Date(2026, 6, 15), end: new Date(2026, 6, 20) }
            },
            {
              label: 'Across the 15th',
              value: { start: new Date(2026, 6, 10), end: new Date(2026, 6, 20) }
            }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      await expect.element(screen.getByRole('button', { name: 'Late June' })).toBeDisabled();
      await expect.element(screen.getByRole('button', { name: 'Into August' })).toBeDisabled();
      await expect.element(screen.getByRole('button', { name: 'From the 15th' })).toBeDisabled();
      // A blocked day between the two ends is passed over, as it is when the
      // ends are pressed by hand.
      await expect.element(screen.getByRole('button', { name: 'Across the 15th' })).toBeEnabled();
    });

    it('applies nothing when a preset has moved past a bound since the popup drew it', async () => {
      const onValueChange = vi.fn();
      let end = 20;
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          maxDate={new Date(2026, 6, 31)}
          onValueChange={onValueChange}
          presets={[
            {
              label: 'Until then',
              value: () => ({ start: new Date(2026, 6, 10), end: new Date(2026, 6, end) })
            }
          ]}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();
      await expect.element(screen.getByRole('button', { name: 'Until then' })).toBeEnabled();

      end = 40;
      await screen.getByRole('button', { name: 'Until then' }).click();

      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('states', () => {
    it('marks days outside the bounds unavailable in both panels', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultMonth={JULY}
          minDate={new Date(2026, 6, 10)}
          maxDate={new Date(2026, 7, 5)}
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      await expect
        .element(screen.getByRole('gridcell', { name: 'Friday, July 3, 2026' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(screen.getByRole('gridcell', { name: 'Monday, August 10, 2026' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(screen.getByRole('gridcell', { name: 'Monday, July 20, 2026' }))
        .not.toHaveAttribute('aria-disabled');
    });

    it('empties both ends through the clear button', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          startPlaceholder="Check in"
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
          clearable
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Clear' }).click();

      expect(onValueChange).toHaveBeenCalledWith({ start: null, end: null });
      await expect.element(screen.getByText('Check in')).toBeInTheDocument();
    });

    it('submits the two ends under one name', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          name="stay"
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
        />
      );

      const values = [
        ...screen.container.querySelectorAll<HTMLInputElement>('input[name="stay"]')
      ].map((input) => input.value);

      expect(values).toEqual(['2026-07-03', '2026-07-09']);
    });

    it('does not open when read-only', async () => {
      const screen = await render(
        <DateRangePicker
          locale={LOCALE}
          label="Stay"
          defaultValue={{ start: new Date(2026, 6, 3), end: new Date(2026, 6, 9) }}
          readOnly
        />
      );

      await screen.getByRole('button', { name: 'Stay', exact: false }).click();

      expect(screen.getByRole('grid').query()).toBeNull();
    });
  });

  describe('forwarded props', () => {
    it('passes an unknown prop to the root', async () => {
      const screen = await render(<DateRangePicker data-analytics="span" />);

      expect(screen.container.querySelector('[data-analytics="span"]')).not.toBeNull();
    });
  });

  describe('label placement', () => {
    it('names the trigger from a notched label', async () => {
      const screen = await render(
        <DateRangePicker locale={LOCALE} labelPlacement="notch" label="Stay" />
      );
      const trigger = screen.getByRole('button', { name: 'Stay', exact: false }).element();

      expect(trigger.parentElement?.querySelector('.neba-notch label')).toHaveTextContent('Stay');
    });
  });
});
