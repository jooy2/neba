'use client';

import * as React from 'react';
import { Button } from '../button/Button.js';
import {
  Calendar,
  TimeGrid,
  askOnEveryRender,
  usePickerLabels,
  usePickerSamples,
  type PickerLabels
} from '../../internal/calendar.js';
import { CalendarIcon } from '../../internal/icons.js';
import {
  PickerDivider,
  PickerFooter,
  PickerShell,
  stackedPopupBelow,
  type PickerShellProps
} from '../../internal/picker.js';
import {
  clampDate,
  formatDate,
  isDayOutside,
  isHour12,
  isValidDate,
  localeWeekStart,
  mergeDateAndTime,
  startOfDay,
  startOfMonth,
  timeUnitRange,
  toISODateTime,
  toMonthOf,
  today,
  withPlaceholder,
  stepTimeDown,
  withTime,
  type TimeUnit
} from '../../internal/date.js';
import { cx, gapClasses } from '../../internal/styles.js';
import type { NebaWeekday } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale, useMediaQuery, widthBelow } from '../../internal/media.js';

export interface DateTimePickerProps extends PickerShellProps {
  /** The chosen moment. Use with `onValueChange` for a controlled picker. */
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which month the calendar opens on when there is no value. */
  defaultMonth?: Date;
  /**
   * The earliest moment that may be chosen. Unlike DatePicker's, this one is
   * read at full precision: the day it falls on stays available and the clock
   * columns block the hours before it.
   */
  minDate?: Date | null;
  /** The latest moment that may be chosen, likewise at full precision. */
  maxDate?: Date | null;
  shouldDisableDate?: (date: Date) => boolean;
  shouldDisableTime?: (value: Date, unit: TimeUnit) => boolean;
  locale?: string;
  weekStartsOn?: NebaWeekday;
  /**
   * How the trigger writes the chosen moment. Passed straight to `Intl`.
   * @default { dateStyle: 'medium', timeStyle: 'short' }, `timeStyle: 'medium'` with `showSeconds`, and `hour12` when set
   */
  format?: Intl.DateTimeFormatOptions;
  /** A 12-hour dial with an AM/PM column. Defaults to whatever the locale does. */
  hour12?: boolean;
  showSeconds?: boolean;
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  placeholder?: React.ReactNode;
  clearable?: boolean;
  /**
   * Offers the shortcut to this moment in the footer, rounded down to a row
   * of the columns. @default true
   */
  showNowButton?: boolean;
  /**
   * Closes the popup as soon as a day is chosen. `false` here and `true` on
   * DatePicker, because a moment is a day *and* a time and closing on the first
   * of the two would leave the second one unanswered.
   * @default false
   */
  closeOnSelect?: boolean;
  labels?: Partial<PickerLabels>;
  /** Identifies the field when a form is submitted, as `YYYY-MM-DDTHH:MM`. */
  name?: string;
}

/**
 * A day and a time, in one popup.
 *
 * Not a DatePicker that grew a clock and not a TimePicker that grew a calendar:
 * the two panels sit side by side at exactly the same height — seven rows of
 * cells each, which is why the calendar's grid and the clock's columns share the
 * `--n-cell` ladder — so the popup is one rectangle rather than two of different
 * sizes pushed together.
 *
 * The bounds do more work here than anywhere else. `minDate` is read at full
 * precision, so a minimum of 09:30 on the 27th leaves the 27th selectable in the
 * calendar and greys out the morning in the clock. That is the behaviour a
 * "not before now" rule needs, and it is the one a day-granular check cannot give.
 */
export const DateTimePicker = React.forwardRef<HTMLButtonElement, DateTimePickerProps>(
  function DateTimePicker(rawProps, ref) {
    const {
      value: valueProp,
      defaultValue,
      onValueChange,
      open: openProp,
      defaultOpen,
      onOpenChange,
      defaultMonth,
      minDate,
      maxDate,
      shouldDisableDate,
      shouldDisableTime,
      locale,
      weekStartsOn,
      format: formatProp,
      hour12: hour12Prop,
      showSeconds = false,
      hourStep = 1,
      minuteStep = 1,
      secondStep = 1,
      placeholder,
      clearable = false,
      showNowButton = true,
      closeOnSelect = false,
      labels: labelOverrides,
      name,
      size = 'md',
      color = 'primary',
      density = 'default',
      readOnly = false,
      disabled = false,
      startIcon,
      ...shell
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale', 'labelPlacement']);

    const labels = usePickerLabels(labelOverrides, locale);
    const intlLocale = useIntlLocale(locale);
    // Side by side the calendar and the clock are wider than a phone, so on a
    // narrow window the clock goes under the calendar.
    const stacked = useMediaQuery(widthBelow(stackedPopupBelow));
    const firstDay = weekStartsOn ?? localeWeekStart(intlLocale);
    const hour12 = hour12Prop ?? isHour12(intlLocale);
    // On the dial the columns are drawn on, so `hour12={false}` does not leave
    // the trigger saying "9:30 PM" over a 24-hour clock. Only when it was asked
    // for: left to the locale, `Intl` already writes the locale's own clock,
    // and naming it here would size a hydrated trigger's `en-US` samples on the
    // reader's clock instead. `medium` is the same clock with its seconds,
    // which `timeStyle` cannot be given as a field of its own.
    const format = React.useMemo<Intl.DateTimeFormatOptions>(
      () =>
        formatProp ?? {
          dateStyle: 'medium',
          timeStyle: showSeconds ? 'medium' : 'short',
          ...(hour12Prop === undefined ? {} : { hour12: hour12Prop })
        },
      [formatProp, hour12Prop, showSeconds]
    );

    const [uncontrolledValue, setUncontrolledValue] = React.useState<Date | null>(
      defaultValue ?? null
    );
    const value = valueProp !== undefined ? valueProp : uncontrolledValue;

    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
    const open = openProp ?? uncontrolledOpen;

    const [month, setMonth] = React.useState(() =>
      startOfMonth(isValidDate(value) ? value : (defaultMonth ?? today()))
    );

    React.useEffect(() => {
      if (open) {
        setMonth(toMonthOf(isValidDate(value) ? value : (defaultMonth ?? today())));
      }
      // Only when the popup opens — following `value` here would drag the
      // calendar out from under someone typing into a form elsewhere.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const setOpen = (next: boolean) => {
      if (next && (readOnly || disabled)) {
        return;
      }
      if (openProp === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    };

    // Every way of choosing a moment ends here — a day, a clock row, Now — so
    // the bounds are held here. Choosing the day `minDate` falls on used to
    // give midnight, and pressing an hour could give a minute before the
    // bound, both committed as they were.
    const commit = (next: Date | null) => {
      const bounded = next === null ? null : clampDate(next, minDate, maxDate);

      if (valueProp === undefined) {
        setUncontrolledValue(bounded);
      }
      onValueChange?.(bounded);
    };

    /**
     * Blocks a clock row whose whole span falls outside the bounds — the same
     * span test TimePicker makes, moved onto the absolute timeline so that the
     * check knows which day the columns are writing into.
     */
    const isTimeBlocked = React.useCallback(
      (candidate: Date, unit: TimeUnit) => {
        const [from, to] = timeUnitRange(unit, candidate);

        if (isValidDate(minDate) && to.getTime() < minDate.getTime()) {
          return true;
        }
        if (isValidDate(maxDate) && from.getTime() > maxDate.getTime()) {
          return true;
        }
        return shouldDisableTime?.(candidate, unit) ?? false;
      },
      [minDate, maxDate, shouldDisableTime]
    );

    const selectDay = (date: Date) => {
      // The day changes, the clock does not. A picker that reset the time to
      // midnight every time the date was corrected would make choosing a moment
      // an ordered task, and nobody reads a popup in the order it was written.
      const next = isValidDate(value) ? mergeDateAndTime(date, value) : startOfDay(date);
      commit(next);
      setMonth(toMonthOf(next));
      if (closeOnSelect) {
        setOpen(false);
      }
    };

    // On a row of the columns, so Now chooses a moment the reader could have
    // scrolled to.
    const nowMoment = new Date();
    const nowValue = withTime(
      nowMoment,
      stepTimeDown(nowMoment, { hourStep, minuteStep, secondStep, hour12, seconds: showSeconds })
    );
    const nowBlocked =
      isDayOutside(nowValue, minDate, maxDate) ||
      (shouldDisableDate?.(nowValue) ?? false) ||
      // The minute it stands for when the seconds are not shown: its seconds
      // are 0, so a `minDate` of the moment the page drew blocked Now for the
      // rest of that minute.
      isTimeBlocked(nowValue, showSeconds ? 'second' : 'minute');

    // Holds the trigger open at the width of the longest moment it could
    // show, so choosing an earlier one does not shrink the field.
    const samples = withPlaceholder(usePickerSamples(locale, format), placeholder);

    return (
      <PickerShell
        {...shell}
        size={size}
        color={color}
        density={density}
        readOnly={readOnly}
        disabled={disabled}
        triggerRef={ref}
        // The calendar glyph alone, not both: a control cannot say two things at
        // once, and the date is the part a reader scans for.
        startIcon={startIcon ?? <CalendarIcon />}
        display={isValidDate(value) ? formatDate(value, intlLocale, format) : (placeholder ?? '')}
        samples={samples}
        empty={!isValidDate(value)}
        clearable={clearable}
        onClear={() => commit(null)}
        open={open}
        onOpenChange={setOpen}
        clearLabel={labels.clear}
        hiddenValues={
          name
            ? [{ name, value: isValidDate(value) ? toISODateTime(value, showSeconds) : '' }]
            : undefined
        }
      >
        <div className="flex flex-col gap-1.5">
          <div
            className={cx(
              'flex',
              stacked ? 'flex-col items-center' : 'items-stretch',
              gapClasses[size]
            )}
          >
            <Calendar
              size={size}
              color={color}
              locale={locale}
              weekStartsOn={firstDay}
              month={month}
              onMonthChange={setMonth}
              selected={[value]}
              onSelect={selectDay}
              minDate={minDate}
              maxDate={maxDate}
              shouldDisableDate={askOnEveryRender(shouldDisableDate)}
              labels={labels}
              autoFocus
            />

            <PickerDivider horizontal={stacked} />

            <TimeGrid
              size={size}
              density={density}
              locale={locale}
              value={isValidDate(value) ? value : null}
              // With no day chosen yet the clock writes onto today, and picking
              // a day afterwards keeps whatever time was set.
              referenceDate={isValidDate(value) ? value : today()}
              onChange={commit}
              hour12={hour12}
              showSeconds={showSeconds}
              hourStep={hourStep}
              minuteStep={minuteStep}
              secondStep={secondStep}
              shouldDisableTime={isTimeBlocked}
              labels={labels}
            />
          </div>

          <PickerFooter size={size}>
            {clearable ? (
              <Button
                variant="text"
                size={size}
                color={color}
                density="compact"
                onClick={() => {
                  commit(null);
                  setOpen(false);
                }}
              >
                {labels.clear}
              </Button>
            ) : null}
            {showNowButton ? (
              <Button
                variant="text"
                size={size}
                color={color}
                density="compact"
                disabled={nowBlocked}
                onClick={() => {
                  commit(nowValue);
                  setMonth(toMonthOf(nowValue));
                }}
              >
                {labels.now}
              </Button>
            ) : null}
            <Button
              variant="solid"
              size={size}
              color={color}
              density="compact"
              onClick={() => setOpen(false)}
            >
              {labels.done}
            </Button>
          </PickerFooter>
        </div>
      </PickerShell>
    );
  }
);
