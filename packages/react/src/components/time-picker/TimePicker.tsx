'use client';

import * as React from 'react';
import { Button } from '../button/Button.js';
import {
  TimeGrid,
  usePickerLabels,
  usePickerSamples,
  type PickerLabels,
  type TimeUnit
} from '../../internal/calendar.js';
import { ClockIcon } from '../../internal/icons.js';
import { PickerFooter, PickerShell, type PickerShellProps } from '../../internal/picker.js';
import {
  formatDate,
  clampDate,
  isHour12,
  isValidDate,
  secondsOfDay,
  startOfDay,
  timeUnitSpan,
  toISOTime,
  withPlaceholder,
  stepTimeDown,
  withTime
} from '../../internal/date.js';
import { cx } from '../../internal/styles.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale } from '../../internal/media.js';

/**
 * Which column of the clock a row belongs to. Re-exported so a caller writing a
 * `shouldDisableTime` rule can name the argument it is handed.
 */
export type { TimeUnit };

export interface TimePickerProps extends PickerShellProps {
  /** The chosen time. A `Date`, so it carries a day as well — see `referenceDate`. */
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * The day a chosen time is written onto while there is no value yet.
   * @default today
   */
  referenceDate?: Date;
  /** The earliest time of day that may be chosen. Only the clock is read. */
  minTime?: Date | null;
  /** The latest time of day that may be chosen. */
  maxTime?: Date | null;
  /**
   * Blocks individual rows. Called once per row per column with the instant that
   * row would produce and the column it is in, so a rule may be as coarse as
   * "no afternoons" or as fine as one minute.
   */
  shouldDisableTime?: (value: Date, unit: TimeUnit) => boolean;
  /** A 12-hour dial with an AM/PM column. Defaults to whatever the locale does. */
  hour12?: boolean;
  /** Adds the seconds column. @default false */
  showSeconds?: boolean;
  /** How far apart the rows of each column are. @default 1 */
  hourStep?: number;
  minuteStep?: number;
  secondStep?: number;
  locale?: string;
  /**
   * How the trigger writes the chosen time. Passed straight to `Intl`.
   * @default { hour: 'numeric', minute: '2-digit' }, plus seconds when shown and `hour12` when set
   */
  format?: Intl.DateTimeFormatOptions;
  placeholder?: React.ReactNode;
  clearable?: boolean;
  /**
   * Offers the shortcut to the current time in the footer, rounded down to a
   * row of the columns. @default true
   */
  showNowButton?: boolean;
  /**
   * Closes the popup as soon as any column is touched. `false` by default and
   * unlike DatePicker, because a time is two answers and closing after the first
   * one would make choosing 9:30 a matter of opening the popup twice.
   * @default false
   */
  closeOnSelect?: boolean;
  labels?: Partial<PickerLabels>;
  /** Identifies the field when a form is submitted, as `HH:MM` (`HH:MM:SS`). */
  name?: string;
}

/**
 * A time of day, chosen from columns.
 *
 * The bounds are checked at the granularity of the column being drawn, which is
 * the detail that separates a working time picker from a frustrating one. With a
 * `minTime` of 09:30, the hour `9` stays available — the hour *contains* allowed
 * minutes — and it is the minute column that greys out `00` through `25`. The
 * naive check compares the whole candidate instant and hides the 9 entirely,
 * which makes half past nine unreachable.
 *
 * The value is a `Date` rather than a string or a number of minutes, because
 * everything else in this library that carries a moment is one, and because a
 * time on its own has nowhere to record that it crossed a DST boundary.
 * `referenceDate` is the day a bare time is written onto.
 */
export const TimePicker = React.forwardRef<HTMLButtonElement, TimePickerProps>(
  function TimePicker(rawProps, ref) {
    const {
      value: valueProp,
      defaultValue,
      onValueChange,
      open: openProp,
      defaultOpen,
      onOpenChange,
      referenceDate,
      minTime,
      maxTime,
      shouldDisableTime,
      hour12: hour12Prop,
      showSeconds = false,
      hourStep = 1,
      minuteStep = 1,
      secondStep = 1,
      locale,
      format,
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
    const hour12 = hour12Prop ?? isHour12(intlLocale);

    const [uncontrolledValue, setUncontrolledValue] = React.useState<Date | null>(
      defaultValue ?? null
    );
    const value = valueProp !== undefined ? valueProp : uncontrolledValue;

    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
    const open = openProp ?? uncontrolledOpen;

    // Held still for as long as the picker is mounted, so a popup left open across
    // midnight does not quietly move the value it is writing onto a new day. The
    // start of the day rather than this instant: the hour pressed on an empty
    // picker is that hour on the dot, not that hour with the minutes and seconds
    // the page happened to be loaded at.
    const [fallbackDay] = React.useState(() => referenceDate ?? startOfDay(new Date()));

    const setOpen = (next: boolean) => {
      if (next && (readOnly || disabled)) {
        return;
      }
      if (openProp === undefined) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    };

    // The bounds are times of day, so they are put on the value's own day
    // before it is held to them. A row whose span only overlaps the bounds
    // stays pressable, and pressing it gave a time outside them: with a
    // minimum of 09:30, the hour `9` on 10:15 gave 09:15.
    const onDayOf = (date: Date, time: Date | null | undefined) =>
      isValidDate(time)
        ? withTime(date, {
            hours: time.getHours(),
            minutes: time.getMinutes(),
            seconds: time.getSeconds()
          })
        : null;

    const commit = (next: Date | null) => {
      const bounded =
        next === null ? null : clampDate(next, onDayOf(next, minTime), onDayOf(next, maxTime));

      if (valueProp === undefined) {
        setUncontrolledValue(bounded);
      }
      onValueChange?.(bounded);
    };

    const isBlocked = React.useCallback(
      (candidate: Date, unit: TimeUnit) => {
        const [from, to] = timeUnitSpan(unit, candidate);
        if (isValidDate(minTime) && to < secondsOfDay(minTime)) {
          return true;
        }
        if (isValidDate(maxTime) && from > secondsOfDay(maxTime)) {
          return true;
        }
        return shouldDisableTime?.(candidate, unit) ?? false;
      },
      [minTime, maxTime, shouldDisableTime]
    );

    /* Memoised because `samples` below is keyed on it, and the fallback is a
     fresh object every render — which is the case that runs by default, since
     `format` is optional. Left bare, the sizer re-formatted all twenty-four
     sample instants on every keystroke the picker saw. */
    const displayFormat = React.useMemo<Intl.DateTimeFormatOptions>(
      () =>
        format ?? {
          hour: 'numeric',
          minute: '2-digit',
          ...(showSeconds ? { second: '2-digit' as const } : {}),
          // On the dial the columns are drawn on, so `hour12={false}` does not
          // leave the trigger saying "9:30 PM" over a 24-hour clock. Only when
          // it was asked for: left to the locale, `Intl` already writes the
          // locale's own clock, and naming it here would size a hydrated
          // trigger's `en-US` samples on the reader's clock instead.
          ...(hour12Prop === undefined ? {} : { hour12: hour12Prop })
        },
      [format, showSeconds, hour12Prop]
    );

    // On a row of the columns, so Now chooses a time the reader could have
    // scrolled to.
    const nowValue = withTime(
      referenceDate ?? fallbackDay,
      stepTimeDown(new Date(), { hourStep, minuteStep, secondStep, hour12, seconds: showSeconds })
    );
    const hasFooter = showNowButton || clearable || !closeOnSelect;

    // Holds the trigger open at the width of the longest time it could show.
    const timeSamples = usePickerSamples(locale, displayFormat);
    const samples = React.useMemo(
      () => withPlaceholder(timeSamples, placeholder),
      [timeSamples, placeholder]
    );

    return (
      <PickerShell
        {...shell}
        size={size}
        color={color}
        density={density}
        readOnly={readOnly}
        disabled={disabled}
        triggerRef={ref}
        startIcon={startIcon ?? <ClockIcon />}
        display={
          isValidDate(value) ? formatDate(value, intlLocale, displayFormat) : (placeholder ?? '')
        }
        samples={samples}
        empty={!isValidDate(value)}
        clearable={clearable}
        onClear={() => commit(null)}
        open={open}
        onOpenChange={setOpen}
        clearLabel={labels.clear}
        hiddenValues={
          name
            ? [{ name, value: isValidDate(value) ? toISOTime(value, showSeconds) : '' }]
            : undefined
        }
      >
        <div className={cx('flex flex-col', hasFooter && 'gap-1.5')}>
          <TimeGrid
            size={size}
            density={density}
            locale={locale}
            value={isValidDate(value) ? value : null}
            referenceDate={referenceDate ?? fallbackDay}
            onChange={(next) => {
              commit(next);
              if (closeOnSelect) {
                setOpen(false);
              }
            }}
            hour12={hour12}
            showSeconds={showSeconds}
            hourStep={hourStep}
            minuteStep={minuteStep}
            secondStep={secondStep}
            shouldDisableTime={isBlocked}
            labels={labels}
            autoFocus
          />

          {hasFooter ? (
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
                  // The minute it stands for when the seconds are not shown: its
                  // seconds are 0, so a `minTime` of the moment the page drew
                  // blocked Now for the rest of that minute.
                  disabled={isBlocked(nowValue, showSeconds ? 'second' : 'minute')}
                  onClick={() => {
                    commit(nowValue);
                    setOpen(false);
                  }}
                >
                  {labels.now}
                </Button>
              ) : null}
              {/* The popup stays open while the columns are being read, so there
                has to be something to press that means "that is the one". */}
              {!closeOnSelect ? (
                <Button
                  variant="solid"
                  size={size}
                  color={color}
                  density="compact"
                  onClick={() => setOpen(false)}
                >
                  {labels.done}
                </Button>
              ) : null}
            </PickerFooter>
          ) : null}
        </div>
      </PickerShell>
    );
  }
);
