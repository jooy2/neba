'use client';

import * as React from 'react';
import { Button } from '../button/Button.js';
import {
  Calendar,
  askOnEveryRender,
  cellSizes,
  usePickerLabels,
  usePickerSamples,
  type CalendarProps,
  type PickerLabels
} from '../../internal/calendar.js';
import { ArrowRightIcon, CalendarIcon } from '../../internal/icons.js';
import {
  PickerFooter,
  PickerShell,
  stackedPopupBelow,
  type PickerShellProps
} from '../../internal/picker.js';
import { WidthSizer } from '../../internal/sizer.js';
import {
  addMonths,
  compareDay,
  formatDate,
  isDayOutside,
  isValidDate,
  localeWeekStart,
  startOfDay,
  startOfMonth,
  toISODate,
  toMonthOf,
  today,
  withPlaceholder
} from '../../internal/date.js';
import { cx, gapClasses, metaTextClasses } from '../../internal/styles.js';
import type { NebaWeekday } from '../../types.js';
import { useStyleDefaults } from '../../internal/defaults.js';
import { useIntlLocale, useMediaQuery, widthBelow } from '../../internal/media.js';

/**
 * Two ends, either of which may be missing.
 *
 * An object rather than a `[Date, Date]` tuple, and rather than two props. A
 * range is one value — it is chosen in one gesture, cleared in one gesture and
 * validated as a whole — and the two names are what stop a caller writing the
 * end into the start. Half a range is a real state: it is what the picker holds
 * between the first click and the second.
 */
export interface DateRange {
  start: Date | null;
  end: Date | null;
}

/** A named range offered as a shortcut beside the calendars. */
export interface DateRangePreset {
  label: React.ReactNode;
  /**
   * The range it stands for. A function when it depends on today, which is
   * almost always — "the last 7 days" computed at render time is a range that
   * would be wrong for anyone who left the tab open overnight.
   */
  value: DateRange | (() => DateRange);
}

const EMPTY: DateRange = { start: null, end: null };

export interface DateRangePickerProps extends PickerShellProps {
  /** The chosen range. Use with `onValueChange` for a controlled picker. */
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Always called with an object. A cleared range is `{ start: null, end: null }`. */
  onValueChange?: (value: DateRange) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which month the left calendar opens on when there is no value. */
  defaultMonth?: Date;
  minDate?: Date | null;
  maxDate?: Date | null;
  shouldDisableDate?: (date: Date) => boolean;
  locale?: string;
  weekStartsOn?: NebaWeekday;
  /** @default { dateStyle: 'medium' } */
  format?: Intl.DateTimeFormatOptions;
  /**
   * How many months are on screen at once. Two is the default because a range
   * that crosses a month boundary is the ordinary case, not the exception. A
   * window narrower than the `sm` breakpoint shows one whatever this says,
   * since two side by side are wider than a phone.
   * @default 2
   */
  monthCount?: 1 | 2;
  /** Shown in each half of the trigger while that end is unchosen. */
  startPlaceholder?: React.ReactNode;
  endPlaceholder?: React.ReactNode;
  /**
   * Shortcuts listed beside the calendars — "Last 7 days", "This month" — or
   * above the one calendar on a window narrower than the `sm` breakpoint. A
   * preset whose start or end is outside `minDate` and `maxDate`, or a day
   * `shouldDisableDate` blocks, is drawn disabled. Blocked days between the two
   * ends do not disable it.
   */
  presets?: readonly DateRangePreset[];
  clearable?: boolean;
  /** Closes the popup once both ends are chosen. @default true */
  closeOnSelect?: boolean;
  labels?: Partial<PickerLabels>;
  /**
   * Identifies the field when a form is submitted. Two inputs of the same name,
   * so the two ends arrive as `FormData.getAll(name)` — and, inside a `Form`,
   * as a two-item array under `name` in what `onSubmit` is handed.
   */
  name?: string;
}

/** What both panels are handed alike. */
type SharedCalendarProps = Omit<
  CalendarProps,
  'month' | 'onMonthChange' | 'rangeStart' | 'rangeEnd' | 'onPreviewChange'
>;

interface RangeCalendarsProps {
  /** The first of the two clicks, while the second has not landed. */
  anchor: Date | null;
  start: Date | null;
  end: Date | null;
  month: Date;
  onMonthChange: (month: Date) => void;
  twoUp: boolean;
  calendarProps: SharedCalendarProps;
}

/**
 * The panels, and the day the pointer is over while a range is half chosen.
 *
 * The band follows the pointer from cell to cell, which is a render for every
 * cell it enters. The day under the pointer is held here rather than in the
 * picker so that render is the panels' alone: the trigger, the field and the
 * popup around them have nothing that depends on it.
 */
function RangeCalendars({
  anchor,
  start,
  end,
  month,
  onMonthChange,
  twoUp,
  calendarProps
}: RangeCalendarsProps) {
  // Tagged with the anchor it was measured from, so a new first click starts
  // the band at that click rather than at wherever the pointer last was.
  const [hovered, setHovered] = React.useState<{ anchor: Date; day: Date } | null>(null);
  const preview = anchor !== null && hovered?.anchor === anchor ? hovered.day : anchor;
  const secondMonth = React.useMemo(() => addMonths(month, 1), [month]);

  // What the band is drawn between: the finished range, or the anchor and
  // whatever the pointer is currently over.
  const bandStart = anchor ?? start;
  const bandEnd = anchor !== null ? preview : end;

  const onPreviewChange = (date: Date | null) => {
    if (anchor !== null) {
      setHovered(date === null ? null : { anchor, day: date });
    }
  };

  return (
    <>
      <Calendar
        {...calendarProps}
        rangeStart={bandStart}
        rangeEnd={bandEnd}
        onPreviewChange={onPreviewChange}
        month={month}
        onMonthChange={onMonthChange}
        showNextButton={!twoUp}
        autoFocus
      />

      {twoUp ? (
        <Calendar
          {...calendarProps}
          rangeStart={bandStart}
          rangeEnd={bandEnd}
          onPreviewChange={onPreviewChange}
          month={secondMonth}
          // The right panel is a month ahead, so moving it means moving the
          // pair. Both headers drive one number.
          onMonthChange={(next) => onMonthChange(addMonths(next, -1))}
          showPreviousButton={false}
        />
      ) : null}
    </>
  );
}

/**
 * A span between two days.
 *
 * Two months side by side, because a range that crosses a month boundary is the
 * ordinary case and a one-month picker makes it a two-step navigation problem.
 * The two panels are one calendar in two halves: the left one has no forward
 * stepper, the right one has no back stepper, and either header's month and year
 * buttons move both.
 *
 * The band between the ends is drawn as the pointer moves, before the second
 * click lands. That preview is the whole affordance — without it the first click
 * has no visible consequence and the control looks broken for the second or so
 * between the two.
 */
export const DateRangePicker = React.forwardRef<HTMLButtonElement, DateRangePickerProps>(
  function DateRangePicker(rawProps, ref) {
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
      locale,
      weekStartsOn,
      format = { dateStyle: 'medium' },
      monthCount = 2,
      startPlaceholder,
      endPlaceholder,
      presets,
      clearable = false,
      closeOnSelect = true,
      labels: labelOverrides,
      name,
      size = 'md',
      color = 'primary',
      readOnly = false,
      disabled = false,
      startIcon,
      ...shell
    } = useStyleDefaults(rawProps, ['size', 'density', 'variant', 'locale', 'labelPlacement']);

    const labels = usePickerLabels(labelOverrides, locale);
    const intlLocale = useIntlLocale(locale);
    // Two months side by side are wider than a phone, and so is one with the
    // presets beside it, so on a narrow window there is one month and the
    // presets are a row above it.
    const stacked = useMediaQuery(widthBelow(stackedPopupBelow));
    const firstDay = weekStartsOn ?? localeWeekStart(intlLocale);

    const [uncontrolledValue, setUncontrolledValue] = React.useState<DateRange>(
      defaultValue ?? EMPTY
    );
    const value = valueProp !== undefined ? (valueProp ?? EMPTY) : uncontrolledValue;
    const start = isValidDate(value.start) ? value.start : null;
    const end = isValidDate(value.end) ? value.end : null;

    const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
    const open = openProp ?? uncontrolledOpen;

    // The first of the two clicks. Held here rather than in `value` so a
    // controlled caller is never handed a range with only one end — half a
    // selection is this component's business, not the form's.
    const [anchor, setAnchor] = React.useState<Date | null>(null);

    const [month, setMonth] = React.useState(() => startOfMonth(start ?? defaultMonth ?? today()));

    React.useEffect(() => {
      if (open) {
        // The popup is the external system: it follows `open`, and the updater
        // keeps the month it holds when it is already the one wanted, so this
        // settles in one pass.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setMonth(toMonthOf(start ?? defaultMonth ?? today()));
      } else {
        // An abandoned half-selection does not survive the popup closing.
        setAnchor(null);
      }
      // Only when the popup opens — following `start` here would drag the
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

    const commit = (next: DateRange) => {
      if (valueProp === undefined) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
    };

    const select = (date: Date) => {
      const day = startOfDay(date);

      // The first click of a new selection — either there is no anchor, or the
      // range is already complete and this click starts over. It only marks the
      // start. The value is left as it was until the second end is chosen, so
      // closing the popup here keeps the range that was there; committing half
      // a range lost it the moment the first day was pressed.
      if (anchor === null) {
        setAnchor(day);
        return;
      }

      // The second, when it lands before the first: a new start rather than the
      // other end of a range, which is what a Calendar does with the same
      // press. Sorting the two turned a reader's fresh start into an end they
      // had not meant to choose.
      if (compareDay(day, anchor) < 0) {
        setAnchor(day);
        return;
      }

      setAnchor(null);
      commit({ start: anchor, end: day });

      if (closeOnSelect) {
        setOpen(false);
      }
    };

    // An end a reader could not have pressed. Only the ends: a range is a span,
    // and a blocked day inside it is one the span passes over, as it is when
    // the two ends are pressed by hand.
    const blockedEnd = (day: Date | null) =>
      isValidDate(day) &&
      (isDayOutside(day, minDate, maxDate) || (shouldDisableDate?.(startOfDay(day)) ?? false));
    const rangeOf = (preset: DateRangePreset) =>
      typeof preset.value === 'function' ? preset.value() : preset.value;
    const presetBlocked = (range: DateRange) => blockedEnd(range.start) || blockedEnd(range.end);

    const applyPreset = (preset: DateRangePreset) => {
      const range = rangeOf(preset);
      // Worked out again on the press: a range counted from today may have
      // moved past a bound since the popup drew it.
      if (presetBlocked(range)) {
        return;
      }
      setAnchor(null);
      commit(range);
      if (isValidDate(range.start)) {
        setMonth(toMonthOf(range.start));
      }
      if (closeOnSelect) {
        setOpen(false);
      }
    };

    const write = (date: Date | null, fallback: React.ReactNode) =>
      isValidDate(date) ? (
        formatDate(date, intlLocale, format)
      ) : (
        <span className="text-(--neba-muted-fg)">{fallback ?? ''}</span>
      );

    const twoUp = monthCount === 2 && !stacked;

    // Every date either half could show, so neither end of the trigger changes
    // width as the range is filled in.
    const dateSamples = usePickerSamples(locale, format);

    // Which end the next click will fill. The trigger says the same thing with
    // its two halves, but the trigger is behind the popup while the popup is up,
    // so the footer is the only place that can say it where it will be read.
    const hint = anchor !== null ? labels.end : start === null ? labels.start : null;

    const calendarProps: SharedCalendarProps = {
      size,
      color,
      locale,
      weekStartsOn: firstDay,
      selected: [start, end, anchor],
      onSelect: select,
      minDate,
      maxDate,
      shouldDisableDate: askOnEveryRender(shouldDisableDate),
      // With both panels showing six full weeks, the 1st of August is a
      // trailing day of the July panel *and* the first day of the August one.
      // Two cells with the same name in one popup is ambiguous to a pointer and
      // outright broken to a screen reader.
      showOutsideDays: false,
      multiselectable: true,
      labels
    };

    return (
      <PickerShell
        {...shell}
        size={size}
        color={color}
        readOnly={readOnly}
        disabled={disabled}
        triggerRef={ref}
        startIcon={startIcon ?? <CalendarIcon />}
        display={
          // Neither half is `flex-1`. Two equal halves would size the trigger
          // to twice the *shorter* of the two, which truncates a date next to a
          // word like "Check out"; letting each take its own width sizes the
          // control to what it actually has to say.
          //
          // Each half carries its own sizer for the same reason it carries its
          // own width: one sizer across both would reserve the widest of the two
          // twice over, and the trigger would sit wider than anything it can
          // actually hold.
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{write(start, startPlaceholder)}</span>
              <WidthSizer samples={withPlaceholder(dateSamples, startPlaceholder)} />
            </span>
            <span
              aria-hidden="true"
              className="flex shrink-0 items-center text-(--neba-muted-fg) rtl:rotate-180"
            >
              <ArrowRightIcon />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{write(end, endPlaceholder)}</span>
              <WidthSizer samples={withPlaceholder(dateSamples, endPlaceholder)} />
            </span>
          </span>
        }
        empty={start === null && end === null}
        clearable={clearable}
        onClear={() => commit(EMPTY)}
        open={open}
        onOpenChange={setOpen}
        clearLabel={labels.clear}
        hiddenValues={
          name
            ? [
                { name, value: start ? toISODate(start) : '' },
                { name, value: end ? toISODate(end) : '' }
              ]
            : undefined
        }
        repeats
      >
        <div className="flex flex-col gap-1.5">
          <div
            className={cx(
              'flex',
              // As wide as the month, so the presets wrap at its width rather
              // than widening the popup to lay themselves out on one line.
              stacked ? 'w-min flex-col' : 'items-stretch',
              gapClasses[size]
            )}
          >
            {presets && presets.length > 0 ? (
              <div
                className={cx(
                  stacked
                    ? 'flex flex-wrap border-b pb-1.5'
                    : 'flex max-h-[calc(var(--n-cell)*8)] flex-col overflow-y-auto border-e pe-1.5',
                  '[border-color:var(--n-line)]'
                )}
                // The cell is the calendar's, and this column is beside the
                // calendar rather than in it, so it is set here as well: the
                // cap was the fallback's 256 pixels at every size.
                style={{ '--n-cell': cellSizes[size] } as React.CSSProperties}
              >
                {presets.map((preset, index) => (
                  <Button
                    key={index}
                    variant="text"
                    size={size}
                    color={color}
                    density="compact"
                    className="justify-start whitespace-nowrap"
                    disabled={presetBlocked(rangeOf(preset))}
                    onClick={() => applyPreset(preset)}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            ) : null}

            <RangeCalendars
              anchor={anchor}
              start={start}
              end={end}
              month={month}
              onMonthChange={setMonth}
              twoUp={twoUp}
              calendarProps={calendarProps}
            />
          </div>

          {clearable || hint !== null ? (
            <PickerFooter size={size}>
              {hint !== null ? (
                <span className={cx('me-auto text-(--neba-muted-fg)', metaTextClasses[size])}>
                  {hint}
                </span>
              ) : null}
              {clearable ? (
                <Button
                  variant="text"
                  size={size}
                  color={color}
                  density="compact"
                  onClick={() => {
                    setAnchor(null);
                    commit(EMPTY);
                    setOpen(false);
                  }}
                >
                  {labels.clear}
                </Button>
              ) : null}
            </PickerFooter>
          ) : null}
        </div>
      </PickerShell>
    );
  }
);
