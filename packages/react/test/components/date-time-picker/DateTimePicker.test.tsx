import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { DateTimePicker } from 'neba';

const LOCALE = 'en-US';

const JULY_27_1430 = new Date(2026, 6, 27, 14, 30);

describe('DateTimePicker', () => {
  describe('rendering', () => {
    it('renders a button named by its label', async () => {
      const screen = await render(<DateTimePicker locale={LOCALE} label="Runs at" />);

      await expect
        .element(screen.getByRole('button', { name: 'Runs at', exact: false }))
        .toBeInTheDocument();
    });

    it('writes the day and the time in one string', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} label="Runs at" defaultValue={JULY_27_1430} />
      );

      // Matched loosely because what joins the two halves is not ours to pin:
      // `Intl` takes it from the runtime's CLDR data, and en-US glues a medium
      // date to a short time with `, ` in the ICU that Chromium, Firefox and
      // Playwright's Linux and Windows WebKit builds carry, but with ` at ` in
      // the system ICU that WebKit on macOS reads. Both are correct. The claim
      // this test makes is that the day and the time land in one text node.
      await expect.element(screen.getByText(/Jul 27, 2026.+2:30 PM/)).toBeInTheDocument();
    });

    it('opens a calendar and a clock in the same popup', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} label="Runs at" defaultValue={JULY_27_1430} />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();

      await expect.element(screen.getByRole('grid')).toBeInTheDocument();
      await expect.element(screen.getByRole('listbox', { name: 'Hour' })).toBeInTheDocument();
    });

    // The default format left `hour12` to the locale, so a 24-hour clock in
    // en-US wrote "2:30 PM" over columns that ran to 23.
    it('writes a 24-hour time when hour12 is off', async () => {
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={JULY_27_1430}
          hour12={false}
        />
      );

      await expect.element(screen.getByText(/Jul 27, 2026.+14:30/)).toBeInTheDocument();
    });

    // The default was a short clock whatever `showSeconds` said, so a moment
    // chosen to the second was written to the minute.
    it('writes the seconds when showSeconds is on', async () => {
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={new Date(2026, 6, 27, 14, 30, 45)}
          showSeconds
        />
      );

      await expect.element(screen.getByText(/Jul 27, 2026.+2:30:45 PM/)).toBeInTheDocument();
    });
  });

  describe('choosing', () => {
    it('changes the day and keeps the clock', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={JULY_27_1430}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Wednesday, July 15, 2026' }).click();

      expect(onValueChange.mock.calls[0][0]).toEqual(new Date(2026, 6, 15, 14, 30));
    });

    it('changes the clock and keeps the day', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={JULY_27_1430}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();
      await screen
        .getByRole('listbox', { name: 'Minute' })
        .getByRole('option', { name: '45' })
        .click();

      expect(onValueChange.mock.calls[0][0]).toEqual(new Date(2026, 6, 27, 14, 45));
    });

    it('stays open after a day is chosen, and closes on Done', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} label="Runs at" defaultValue={JULY_27_1430} />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Wednesday, July 15, 2026' }).click();

      // A moment is a day *and* a time. Closing on the first of the two would
      // leave the second one unanswered.
      await expect.element(screen.getByRole('listbox', { name: 'Hour' })).toBeInTheDocument();

      await screen.getByRole('button', { name: 'Done' }).click();

      await expect.poll(() => screen.getByRole('grid').query()).toBeNull();
    });
  });

  describe('Now', () => {
    it('chooses the current moment rounded down to the rows the columns offer', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          minuteStep={15}
          onValueChange={onValueChange}
          defaultOpen
        />
      );

      const before = new Date();
      await screen.getByRole('button', { name: 'Now' }).click();

      const chosen: Date = onValueChange.mock.calls[0][0];

      expect(chosen.getMinutes() % 15).toBe(0);
      expect(chosen.getSeconds()).toBe(0);
      expect(chosen.getTime()).toBeLessThanOrEqual(before.getTime() + 1000);
      expect(before.getTime() - chosen.getTime()).toBeLessThan(16 * 60 * 1000);
    });
  });

  describe('bounds', () => {
    // Now's seconds are 0 when they are not shown, so a `minDate` of the moment
    // the page drew blocked it for the rest of that minute.
    it('lets Now be pressed with minDate set to the moment it drew', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} label="Runs at" minDate={new Date()} defaultOpen />
      );

      await expect.element(screen.getByRole('button', { name: 'Now' })).toBeEnabled();
    });

    // Choosing the day `minDate` falls on gave midnight, before the bound.
    it('moves a moment chosen before minDate up to the bound', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultMonth={new Date(2026, 6, 1)}
          minDate={new Date(2026, 6, 27, 9, 30)}
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();
      await screen.getByRole('gridcell', { name: 'Monday, July 27, 2026' }).click();

      expect(onValueChange).toHaveBeenLastCalledWith(new Date(2026, 6, 27, 9, 30));
    });

    it('reads minDate at full precision', async () => {
      // The boundary day stays selectable and the hours before the minimum grey
      // out — which is the behaviour a "not before 09:30 on the 27th" rule needs
      // and the one a day-granular check cannot give.
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={new Date(2026, 6, 27, 12, 0)}
          minDate={new Date(2026, 6, 27, 9, 30)}
          hour12={false}
        />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();

      await expect
        .element(screen.getByRole('gridcell', { name: 'Monday, July 27, 2026' }))
        .not.toHaveAttribute('aria-disabled');
      await expect
        .element(screen.getByRole('gridcell', { name: 'Sunday, July 26, 2026' }))
        .toHaveAttribute('aria-disabled', 'true');

      const hours = screen.getByRole('listbox', { name: 'Hour' });
      await expect
        .element(hours.getByRole('option', { name: '08' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(hours.getByRole('option', { name: '09' }))
        .not.toHaveAttribute('aria-disabled');
    });

    // A minute ended on the stroke of its last second, so a bound inside that
    // second blocked the minute it was in, and Now with it.
    it('keeps the minute open whose last second minDate falls in', async () => {
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={new Date(2026, 6, 27, 9, 45)}
          minDate={new Date(2026, 6, 27, 9, 30, 59, 500)}
          hour12={false}
          defaultOpen
        />
      );

      const minutes = screen.getByRole('listbox', { name: 'Minute' });
      await expect
        .element(minutes.getByRole('option', { name: '29' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(minutes.getByRole('option', { name: '30' }))
        .not.toHaveAttribute('aria-disabled');
    });

    // On 1 November 2026 the clocks in New York go back an hour, so 09:30 is ten
    // and a half hours after midnight rather than nine and a half. Measuring a
    // row from midnight in fixed hours blocked 09 there. The rows are compared
    // on the wall clock, which gives the same answer in every time zone; run
    // with `TZ=America/New_York` to reach the day that told them apart.
    it('reads minDate on the wall clock on a day the clocks change', async () => {
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          defaultValue={new Date(2026, 10, 1, 12, 0)}
          minDate={new Date(2026, 10, 1, 9, 30)}
          hour12={false}
        />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();

      const hours = screen.getByRole('listbox', { name: 'Hour' });
      await expect
        .element(hours.getByRole('option', { name: '08' }))
        .toHaveAttribute('aria-disabled', 'true');
      await expect
        .element(hours.getByRole('option', { name: '09' }))
        .not.toHaveAttribute('aria-disabled');
    });
  });

  describe('states', () => {
    it('submits the value as a local datetime', async () => {
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          name="runs_at"
          defaultValue={JULY_27_1430}
        />
      );

      expect(screen.container.querySelector<HTMLInputElement>('input[name="runs_at"]')?.value).toBe(
        '2026-07-27T14:30'
      );
    });

    it('empties the value through the clear button', async () => {
      const onValueChange = vi.fn();
      const screen = await render(
        <DateTimePicker
          locale={LOCALE}
          label="Runs at"
          placeholder="Pick a moment"
          defaultValue={JULY_27_1430}
          clearable
          onValueChange={onValueChange}
        />
      );

      await screen.getByRole('button', { name: 'Clear' }).click();

      expect(onValueChange).toHaveBeenCalledWith(null);
      await expect.element(screen.getByText('Pick a moment')).toBeInTheDocument();
    });

    it('does not open when read-only', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} label="Runs at" defaultValue={JULY_27_1430} readOnly />
      );

      await screen.getByRole('button', { name: 'Runs at', exact: false }).click();

      expect(screen.getByRole('grid').query()).toBeNull();
    });
  });

  describe('forwarded props', () => {
    it('passes an unknown prop to the root', async () => {
      const screen = await render(<DateTimePicker data-analytics="runs-at" />);

      expect(screen.container.querySelector('[data-analytics="runs-at"]')).not.toBeNull();
    });
  });

  describe('label placement', () => {
    it('names the trigger from a notched label', async () => {
      const screen = await render(
        <DateTimePicker locale={LOCALE} labelPlacement="notch" label="Runs at" />
      );
      const trigger = screen.getByRole('button', { name: 'Runs at', exact: false }).element();

      expect(trigger.parentElement?.querySelector('.neba-notch label')).toHaveTextContent(
        'Runs at'
      );
    });
  });
});
