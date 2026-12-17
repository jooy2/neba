'use client';

import * as React from 'react';
import { useLayoutEffectOnClient } from './layout-effect.js';
import { Button } from '../components/button/Button.js';
import { ChevronIcon } from './icons.js';
import { inertValue } from './inert.js';
import { WidthSizer } from './sizer.js';
import {
  controlHeightClasses,
  controlTextClasses,
  cx,
  gapClasses,
  metaTextClasses,
  pressTransitionClasses,
  srOnlyClasses,
  transitionClasses
} from './styles.js';
import {
  addDays,
  addMonths,
  addYears,
  calendarWeeks,
  compareDay,
  displaySamples,
  isDayOutside,
  isMonthBeforeYear,
  isSameDay,
  isSameMonth,
  isUnitOutside,
  isValidDate,
  makeDate,
  meridiemLabels,
  monthLabels,
  startOfDay,
  startOfMonth,
  today,
  weekdayLabels,
  withTime,
  YEAR_PAGE_SIZE,
  yearLabel,
  yearPageStart,
  type CalendarView,
  type TimeUnit
} from './date.js';
import { dateFormatter } from './format.js';
import { pickerMessages, useMessages, type PickerMessages } from './i18n.js';
import { HYDRATION_LOCALE, useHydrated, useIntlLocale } from './media.js';
import type {
  NebaColor,
  NebaDateGranularity,
  NebaDensity,
  NebaSize,
  NebaWeekday
} from '../types.js';

/**
 * The calendar grid and the clock columns, written once for the four pickers.
 *
 * They live in `internal/` for the reason `button-group.ts` does: a
 * DateTimePicker is a DatePicker and a TimePicker in one popup, and a
 * DateRangePicker is two calendars, so three components need this and none of
 * them should have to import another. The one thing it reaches *up* for is
 * `Button` — the header's steppers are buttons, they are not a new kind of
 * control, and Pagination already makes that argument. Nothing here is exported
 * from `src/index.ts`.
 *
 * The day cells are deliberately *not* Buttons. A cell has states a Button has
 * no vocabulary for — inside a range, at the end of a range, today, belonging to
 * the month next door — and four of them have to be told apart at a glance in a
 * grid of forty-two.
 */

/* ---------------------------------------------------------------------------
 * Words
 * ------------------------------------------------------------------------- */

/**
 * Every string a picker says that is not a date.
 *
 * The set itself lives in `internal/i18n.ts`, with the other nineteen
 * namespaces and the eighteen translations of each — the name stays here
 * because it is what the `labels` prop is typed against.
 */
export type PickerLabels = PickerMessages;

/**
 * The twenty strings for a locale, with a caller's own wording over the top.
 *
 * `locale` answers the language and `overrides` answers the wording, which is
 * why both are taken: a product in Korean should not have to write out twenty
 * labels to stop a calendar saying "Previous month", and a product that wants
 * "Back" instead of "Previous month" should not have to register a language to
 * say so.
 */
export function usePickerLabels(
  overrides: Partial<PickerLabels> | undefined,
  locale: string | undefined
): PickerLabels {
  const messages = useMessages(pickerMessages, locale);

  return React.useMemo(
    () => (overrides ? { ...messages, ...overrides } : messages),
    [messages, overrides]
  );
}

/**
 * A caller's `shouldDisableDate`, as a new function on every render of the
 * component the caller rendered.
 *
 * The day grid works out which days can be chosen once per month and asks
 * again only when this changes identity, which is what keeps a moving range
 * band from calling it sixty times per cell crossed. Handed the caller's own
 * function, that memo would also stop asking when the caller's tree renders
 * again with the same function reading data that has since changed — a
 * `useCallback` with a dependency missing, or a module-level function over a
 * set the page mutates — and a day that used to grey out on that render would
 * stay choosable. A wrapper made here is new whenever the Calendar or picker
 * renders, so the grid asks exactly as often as it did before it kept the
 * answers, while a band moving inside the popup, which renders below this,
 * leaves it alone.
 */
export function askOnEveryRender(
  check: ((date: Date) => boolean) | undefined
): ((date: Date) => boolean) | undefined {
  return check ? (date) => check(date) : undefined;
}

/**
 * Every string a picker's trigger could show, for the `WidthSizer` that holds
 * it at the widest of them.
 *
 * With no `locale`, the server and the hydrating render write `en-US` and every
 * render after that writes the runtime's language — see `useIntlLocale`. Sized
 * by the second set alone, a trigger that is not `fullWidth` took the width of
 * the first in the server's HTML and gave it up the moment the page hydrated,
 * and everything after it in a row of controls moved sideways. So a picker that
 * came through hydration keeps the `en-US` samples beside the runtime's. It can
 * still grow then, where the reader's language writes a longer date, but it
 * never shrinks. A picker first mounted in the browser never had an `en-US`
 * width to keep, and a named locale is the same on both sides.
 */
export function usePickerSamples(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
): string[] {
  const intlLocale = useIntlLocale(locale);
  const hydrated = useHydrated();
  // Decided by the first render and kept, as `Image` decides `served`.
  const [served] = React.useState(() => !hydrated);
  // Both arrays come out of a cache keyed on the formatter, so they keep their
  // identity from one render to the next and the merge below runs once.
  const samples = displaySamples(intlLocale, options);
  const kept =
    served && hydrated && locale === undefined ? displaySamples(HYDRATION_LOCALE, options) : null;

  return React.useMemo(
    () => (kept === null ? samples : [...new Set([...kept, ...samples])]),
    [kept, samples]
  );
}

/* ---------------------------------------------------------------------------
 * Scale
 * ------------------------------------------------------------------------- */

/**
 * The width of one day cell, as a length rather than as a class.
 *
 * It goes in an inline `--n-cell` slot for the reason the design language gives
 * for every per-instance value: Tailwind only sees class names written out
 * literally, and the grid needs this number in places that are not a `size-*`
 * utility — the panel's own width (`7 × cell`), the height the three views share
 * so switching between them does not resize the popup, and the clock's columns.
 *
 * The numbers are `controlHeightClasses` as lengths: a `md` day cell is 32px,
 * which is a `md` Button, which is a `md` TextField. A calendar dropped beside a
 * form is on the form's grid.
 */
export const cellSizes: Record<NebaSize, string> = {
  xs: '1.375rem',
  sm: '1.625rem',
  md: '2rem',
  lg: '2.5rem',
  xl: '3rem'
};

/** A cell's corner, one step *down* the radius ladder from the popup it sits in. */
const cellRadiusClasses: Record<NebaSize, string> = {
  xs: 'rounded-(--neba-radius-xs)',
  sm: 'rounded-(--neba-radius-xs)',
  md: 'rounded-(--neba-radius-sm)',
  lg: 'rounded-(--neba-radius-md)',
  xl: 'rounded-(--neba-radius-lg)'
};

/** The same corner on one side only, for where a range band stops. */
const cellRadiusStartClasses: Record<NebaSize, string> = {
  xs: 'rounded-s-(--neba-radius-xs)',
  sm: 'rounded-s-(--neba-radius-xs)',
  md: 'rounded-s-(--neba-radius-sm)',
  lg: 'rounded-s-(--neba-radius-md)',
  xl: 'rounded-s-(--neba-radius-lg)'
};

const cellRadiusEndClasses: Record<NebaSize, string> = {
  xs: 'rounded-e-(--neba-radius-xs)',
  sm: 'rounded-e-(--neba-radius-xs)',
  md: 'rounded-e-(--neba-radius-sm)',
  lg: 'rounded-e-(--neba-radius-md)',
  xl: 'rounded-e-(--neba-radius-lg)'
};

/**
 * What every cell in every one of the three views is drawn on.
 *
 * The house signature, unchanged: per-property durations, `:active` zeroing them
 * so a press lands on the frame of the click, and no `transform` anywhere near
 * it. A grid of forty-two cells that each grew a pixel under the pointer would
 * be the single worst place in the library to break that rule.
 *
 * The ring is written as the `outline` shorthand — never `outline-none`, which
 * zeroes the variable Tailwind routes the style through — and pulled *inside*
 * the cell rather than sitting 2px outside it, because a ring drawn outside a
 * cell in a gapless grid is a ring drawn on the neighbours.
 */
const cellBaseClasses =
  // The hook the forced-colours block paints a chosen cell through.
  'neba-calendar-cell relative flex select-none items-center justify-center tabular-nums ' +
  '[-webkit-tap-highlight-color:transparent] [touch-action:manipulation] ' +
  `${transitionClasses} ${pressTransitionClasses} ` +
  'focus-visible:z-10 focus-visible:[outline:2px_solid_var(--n-ring)] ' +
  'focus-visible:[outline-offset:-2px]';

/* ---------------------------------------------------------------------------
 * The cell
 * ------------------------------------------------------------------------- */

/**
 * Where a cell sits in a run of banded days, so the band knows where to stop.
 * `null` is the ordinary case: not in a band at all, so fully rounded.
 */
type RangeEdge = 'start' | 'end' | 'both' | 'middle' | null;

interface CellProps {
  children: React.ReactNode;
  /** What a screen reader hears. Always the full date, never the bare number. */
  label: string;
  selected: boolean;
  /** Between the two ends of a range, or between one end and the pointer. */
  inRange?: boolean;
  rangeEdge?: RangeEdge;
  /** Today, this month, this year — whichever unit the grid is showing. */
  current?: boolean;
  /** Belongs to the month next door. */
  muted?: boolean;
  disabled?: boolean;
  /** The grid's single tab stop. */
  focused?: boolean;
  size: NebaSize;
  className?: string;
  onClick: () => void;
  onPointerEnter?: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}

/**
 * One pressable square in a grid.
 *
 * The state branch is an `if`/`else` chain rather than a stack of Tailwind
 * variants, which the design language asks for by name: two utilities of equal
 * specificity resolve by their order in the generated stylesheet, and "chosen"
 * beating "inside the range" is not something a component may leave to that.
 *
 * The order is the order of importance. Unavailable first — a blocked day still
 * wearing the range's tint would be advertising that it is part of a range it
 * cannot join. Then chosen, then inside the range, then today, then the days
 * belonging to the month next door.
 */
function Cell({
  children,
  label,
  selected,
  inRange = false,
  rangeEdge = null,
  current = false,
  muted = false,
  disabled = false,
  focused = false,
  size,
  className,
  onClick,
  onPointerEnter,
  onKeyDown
}: CellProps) {
  const stateClasses = disabled
    ? 'cursor-not-allowed text-(--neba-disabled-fg)'
    : selected
      ? 'cursor-pointer bg-(--n-fill) font-semibold text-(--n-on-solid) hover:bg-(--n-fill-hover) active:bg-(--n-fill-active)'
      : inRange
        ? 'cursor-pointer bg-(--n-soft) text-(--neba-fg) hover:bg-(--n-soft-hover) active:bg-(--n-soft-press)'
        : current
          ? 'cursor-pointer font-semibold text-(--n-on-tint) hover:bg-(--n-soft) active:bg-(--n-soft-press)'
          : muted
            ? 'cursor-pointer text-(--neba-muted-fg) hover:bg-(--n-soft) active:bg-(--n-soft-press)'
            : 'cursor-pointer text-(--neba-fg) hover:bg-(--n-soft) active:bg-(--n-soft-press)';

  // Square through the middle of a run and rounded where the run stops, so a
  // week of banded days reads as one shape rather than as seven tokens.
  const shapeClasses =
    rangeEdge === 'start'
      ? cellRadiusStartClasses[size]
      : rangeEdge === 'end'
        ? cellRadiusEndClasses[size]
        : rangeEdge === 'middle'
          ? 'rounded-none'
          : cellRadiusClasses[size];

  return (
    <button
      type="button"
      role="gridcell"
      aria-label={label}
      aria-selected={selected}
      aria-current={current ? 'date' : undefined}
      aria-disabled={disabled || undefined}
      // Not the `disabled` attribute. A disabled button leaves the tab order and
      // the grid's arrow-key path with it, so a reader arrowing across a month
      // would fall into a hole at every blocked day.
      tabIndex={focused ? 0 : -1}
      data-focus-target={focused ? 'true' : undefined}
      className={cx(cellBaseClasses, shapeClasses, stateClasses, className)}
      onClick={() => {
        if (!disabled) {
          onClick();
        }
      }}
      onPointerEnter={onPointerEnter}
      onKeyDown={onKeyDown}
    >
      {children}
      {/* Today's mark. A dot rather than a ring, because the ring belongs to the
          focus indicator and two rings in one cell is a cell saying nothing. It
          inherits `currentColor`, so it turns white the moment the cell fills. */}
      {current ? (
        <span
          aria-hidden="true"
          className="absolute bottom-[0.18em] size-[0.22em] rounded-full bg-current"
        />
      ) : null}
    </button>
  );
}

/* ---------------------------------------------------------------------------
 * The header
 * ------------------------------------------------------------------------- */

interface HeaderProps {
  size: NebaSize;
  color: NebaColor;
  view: CalendarView;
  month: Date;
  locale: string | undefined;
  labels: PickerLabels;
  showPreviousButton: boolean;
  showNextButton: boolean;
  /** The id of the caption the grid below is named by. */
  captionId: string;
  /** Read when a button is pressed rather than when the header is drawn. */
  actions: { readonly current: HeaderActions };
  /** Whether the day view is one the calendar can show, so its header is kept room for. */
  reserve: boolean;
}

/** What the header's buttons do. */
interface HeaderActions {
  step: (direction: -1 | 1) => void;
  changeView: (view: CalendarView) => void;
}

/**
 * The two steppers and, between them, the way into the other two views.
 *
 * This is what the component is for. A calendar that only steps a month at a
 * time puts a birthday thirty years back a hundred and eighty clicks away, so
 * the month and the year are each a button that opens a grid of its own: two
 * clicks to any month of the year on screen, three to any year at all.
 *
 * The two buttons are printed in the order the locale writes them — `July 2026`
 * in English, `2026년 7월` in Korean. `Intl` is asked which part comes first
 * rather than being guessed at, because a header in the wrong order reads as
 * broken to exactly the readers it is wrong for.
 *
 * Memoised, and handed its handlers through `actions`, for the reason `DayCell`
 * is: a DateRangePicker draws both of its calendars again for every cell the
 * band reaches, and nothing the header draws changes as it does.
 */
const Header = React.memo(function Header({
  size,
  color,
  view,
  month,
  locale,
  labels,
  showPreviousButton,
  showNextButton,
  captionId,
  actions,
  reserve
}: HeaderProps) {
  const monthName = monthLabels(locale, 'long')[month.getMonth()];
  const yearName = yearLabel(locale, month.getFullYear());
  const monthFirst = isMonthBeforeYear(locale);
  const pageStart = yearPageStart(month.getFullYear());
  const pageName = `${yearLabel(locale, pageStart)}–${yearLabel(locale, pageStart + YEAR_PAGE_SIZE - 1)}`;

  const stepLabels =
    view === 'day'
      ? [labels.previousMonth, labels.nextMonth]
      : view === 'month'
        ? [labels.previousYear, labels.nextYear]
        : [labels.previousYears, labels.nextYears];

  const stepper = (direction: -1 | 1, shown: boolean) =>
    shown ? (
      <Button
        variant="text"
        size={size}
        color={color}
        density="compact"
        aria-label={stepLabels[direction === -1 ? 0 : 1]}
        onClick={() => actions.current.step(direction)}
        startIcon={
          <span
            className={cx(
              'flex items-center',
              direction === -1 ? 'rotate-90 rtl:-rotate-90' : '-rotate-90 rtl:rotate-90'
            )}
          >
            <ChevronIcon />
          </span>
        }
      />
    ) : (
      // A hole the size of the button that is not there, so two panels side by
      // side keep their headings on the same centre line.
      <span aria-hidden="true" className={cx(controlHeightClasses[size], 'w-(--n-cell)')} />
    );

  const disclosure = (open: boolean) => (
    <span
      className={cx(
        'flex items-center text-(--neba-muted-fg)',
        '[transition:rotate_var(--neba-duration)_var(--neba-ease)]',
        open && 'rotate-180'
      )}
    >
      <ChevronIcon />
    </span>
  );

  const monthButton = (
    <Button
      key="month"
      variant="text"
      size={size}
      color={color}
      density="compact"
      // Named by the month it shows, which is what a reader who can see it will
      // call it, and described by what pressing it does.
      aria-describedby={`${captionId}-month`}
      aria-expanded={view === 'month'}
      onClick={() => actions.current.changeView(view === 'month' ? 'day' : 'month')}
      endIcon={disclosure(view === 'month')}
    >
      {monthName}
    </Button>
  );

  const yearButton = (
    <Button
      key="year"
      variant="text"
      size={size}
      color={color}
      density="compact"
      className="tabular-nums"
      aria-describedby={`${captionId}-year`}
      aria-expanded={view === 'year'}
      onClick={() => actions.current.changeView(view === 'year' ? 'day' : 'year')}
      endIcon={disclosure(view === 'year')}
    >
      {yearName}
    </Button>
  );

  /*
   * The widest the header gets: the day view's, with the longest month of the
   * language in it, laid out at no height in the same cell as the header. The
   * day view's header is wider than seven cells at every size in English, and
   * it set the calendar's width, so the calendar grew in September and shrank
   * back in May and in the month and year views, where the header is narrower.
   * Holding it at the widest keeps every month and every view the same width.
   */
  const reserved = reserve ? (
    <div
      aria-hidden="true"
      inert={inertValue(true)}
      className="invisible col-start-1 row-start-1 flex h-0 items-center justify-between gap-1 overflow-hidden"
    >
      <span className="w-(--n-cell) shrink-0" />
      <div className={cx('flex items-center', gapClasses[size])}>
        {(monthFirst ? ['month', 'year'] : ['year', 'month']).map((part) => (
          <Button
            key={part}
            variant="text"
            size={size}
            density="compact"
            tabIndex={-1}
            className={part === 'year' ? 'tabular-nums' : undefined}
            endIcon={disclosure(false)}
          >
            {part === 'year' ? yearName : <WidthSizer samples={monthLabels(locale, 'long')} />}
          </Button>
        ))}
      </div>
      <span className="w-(--n-cell) shrink-0" />
    </div>
  ) : null;

  return (
    <div className="grid">
      {reserved}
      <div className="col-start-1 row-start-1 flex items-center justify-between gap-1">
        {/* What the grid below is showing, said again whenever it changes: a
          stepper press or an arrow key off the edge of the month moves every
          cell at once, and the focused cell's own name does not say that the
          month it is in has changed. It also names the grid. */}
        <span id={captionId} className={srOnlyClasses} aria-live="polite">
          {view === 'day'
            ? dateFormatter(locale, { year: 'numeric', month: 'long' }).format(month)
            : view === 'month'
              ? yearName
              : pageName}
        </span>
        <span id={`${captionId}-month`} hidden>
          {labels.chooseMonth}
        </span>
        <span id={`${captionId}-year`} hidden>
          {labels.chooseYear}
        </span>

        {stepper(-1, showPreviousButton)}

        <div className={cx('flex min-w-0 flex-1 items-center justify-center', gapClasses[size])}>
          {view === 'year' ? (
            // A range, not a control: there is nothing above a page of years to
            // open. It keeps the row's height so switching views never moves it.
            <span
              className={cx(
                'flex items-center font-medium tabular-nums text-(--neba-fg)',
                controlHeightClasses[size],
                controlTextClasses[size]
              )}
            >
              {pageName}
            </span>
          ) : view === 'month' ? (
            yearButton
          ) : monthFirst ? (
            <>
              {monthButton}
              {yearButton}
            </>
          ) : (
            <>
              {yearButton}
              {monthButton}
            </>
          )}
        </div>

        {stepper(1, showNextButton)}
      </div>
    </div>
  );
});

/* ---------------------------------------------------------------------------
 * The calendar
 * ------------------------------------------------------------------------- */

/**
 * The three views, coarse to fine. A calendar opens at its granularity and may
 * climb above it — a month picker still reaches 2019 through the year grid —
 * but never descends below it, which is the whole of what `granularity` means.
 */
const viewRanks: Record<CalendarView, number> = { day: 0, month: 1, year: 2 };

export interface CalendarProps {
  size: NebaSize;
  color: NebaColor;
  locale?: string;
  weekStartsOn: NebaWeekday;
  /** The month on screen. Controlled, so two panels can be kept a month apart. */
  month: Date;
  onMonthChange: (month: Date) => void;
  /** The days drawn filled — one for a single picker, up to two for a range. */
  selected: readonly (Date | null | undefined)[];
  /** The two ends the band is drawn between. Both `null` outside range mode. */
  rangeStart?: Date | null;
  rangeEnd?: Date | null;
  onSelect: (date: Date) => void;
  /**
   * Which grid the reader is allowed to stop on, and therefore what `onSelect`
   * hands back: a day, the 1st of a month, or the 1st of January.
   * @default 'day'
   */
  granularity?: NebaDateGranularity;
  /** The day under the pointer, for a range that is only half chosen. */
  onPreviewChange?: (date: Date | null) => void;
  minDate?: Date | null;
  maxDate?: Date | null;
  shouldDisableDate?: (date: Date) => boolean;
  /**
   * Draws the leading and trailing days that belong to the neighbouring months.
   *
   * On by default, because clicking the 1st of next month from this month's
   * panel is a real shortcut. A two-month range picker turns it *off*, and not
   * as a matter of taste: with both panels showing six full weeks, the 1st of
   * August appears twice — once as a trailing day of July and once as itself —
   * and two cells with the same name in the same popup is ambiguous to a pointer
   * and outright broken to a screen reader.
   * @default true
   */
  showOutsideDays?: boolean;
  /**
   * What a day cell draws under its number — a dot, a count, a bar.
   *
   * A hook rather than a slot: the caller is the only one who knows what a day
   * *has* on it, and the alternative is an `events` prop that would make this
   * file responsible for a data shape it has no opinion about.
   */
  renderDay?: (date: Date) => React.ReactNode;
  /** Takes the focus on mount — the popup has just opened. */
  autoFocus?: boolean;
  /**
   * `month` is the month a server drew, and moves on to the reader's own in
   * the render after hydration ends. An inline Calendar with no month of its
   * own does that; the tab stop waits for the month it moves to rather than
   * settling on the 1st of the one about to leave the screen.
   */
  monthFromClock?: boolean;
  /**
   * More than one cell can be selected at once — a `multiple` calendar or a
   * range — which a screen reader is told on the grid a pick is made in.
   */
  multiselectable?: boolean;
  showPreviousButton?: boolean;
  showNextButton?: boolean;
  labels: PickerLabels;
  className?: string;
}

/**
 * One month, with a way to reach every other one.
 *
 * Three views on the same footprint: the days of a month, the twelve months of a
 * year, twelve years at a time. They are deliberately the same width *and* the
 * same height — the day view is seven rows counting its header, and the other
 * two stretch four rows and three rows across that same height — so switching
 * view never resizes the popup under the pointer that opened it.
 *
 * `granularity` says which of the three the reader may stop on. At `day` the
 * other two are only a way of reaching it; at `month` or `year` the grid that
 * names that unit is where the calendar opens and where a click becomes an
 * answer. Climbing is unaffected — a month picker still reaches 2019 through
 * the year grid — so the coarser settings take a view away and add none.
 *
 * Arrow keys move by one cell, `PageUp`/`PageDown` by a month (a year with
 * Shift), `Home`/`End` to the ends of the week, and running off an edge steps
 * the calendar rather than stopping. One roving tab stop, so `Tab` leaves the
 * grid instead of walking forty-two cells — the pattern the ARIA date-picker
 * practice describes, and the reason none of the cells is a `disabled` button.
 */
export function Calendar({
  size,
  color,
  locale: callerLocale,
  weekStartsOn,
  month,
  onMonthChange,
  selected,
  rangeStart = null,
  rangeEnd = null,
  onSelect,
  granularity = 'day',
  renderDay,
  onPreviewChange,
  minDate,
  maxDate,
  shouldDisableDate,
  showOutsideDays = true,
  autoFocus = false,
  monthFromClock = false,
  multiselectable = false,
  showPreviousButton = true,
  showNextButton = true,
  labels,
  className
}: CalendarProps) {
  const locale = useIntlLocale(callerLocale);
  const captionId = React.useId();
  const [requestedView, setView] = React.useState<CalendarView>(granularity);
  // Clamped rather than kept in step by an effect: a view finer than the
  // granularity is not a view this calendar has, so a `granularity` that
  // changes under a reader takes effect on the next frame with no cascade.
  const view = viewRanks[requestedView] < viewRanks[granularity] ? granularity : requestedView;
  const chosen = React.useMemo(() => selected.filter(isValidDate), [selected]);

  // The one cell that carries the tab stop. It starts on the chosen day, or on
  // today when today is on screen, or on the 1st — never nowhere, because a grid
  // whose tab stop is nowhere cannot be reached by a keyboard at all.
  //
  // Today only past hydration. A server in another time zone has another
  // today, so a calendar it rendered started the stop on a different cell from
  // the one the browser hydrated, and React reported the two disagreeing. The
  // hydrating render starts on the 1st, as the server did, and the effect
  // below moves the stop to today once the clock can be read.
  //
  // A calendar on the month a server drew moves to the reader's month in the
  // render after hydration ends, so for a month apart the stop is placed once
  // that month arrives: the effect that follows the month would otherwise put
  // it on the 1st of the new one, where a calendar mounted in this browser
  // starts on today.
  const hydrated = useHydrated();
  const [focusedDate, setFocusedDate] = React.useState<Date>(() => {
    const preferred = chosen.find((date) => isSameMonth(date, month));
    if (preferred) {
      return startOfDay(preferred);
    }
    return hydrated && isSameMonth(today(), month) ? today() : startOfMonth(month);
  });
  const waitingForToday = React.useRef(!hydrated);
  /** Set when hydration ended on a server's month the clock is about to move on. */
  const waitingForMonth = React.useRef(false);

  React.useEffect(() => {
    if (!hydrated || !waitingForToday.current) {
      return;
    }
    waitingForToday.current = false;
    // Today is not on screen, and the month is about to move to where it is.
    waitingForMonth.current = monthFromClock && !isSameMonth(today(), month);

    // Left alone if the reader has already moved it, or something is chosen.
    setFocusedDate((current) =>
      isSameDay(current, startOfMonth(month)) &&
      isSameMonth(today(), month) &&
      !chosen.some((date) => isSameMonth(date, month))
        ? today()
        : current
    );
    // Once, on the render hydration ends; the month and the choice are read as
    // they are then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // Set only by the interactions that *move* the focus — an arrow key, a view
  // change — so the effect below never yanks focus out from under a pointer user
  // doing something else on the page.
  const pendingFocus = React.useRef(autoFocus);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  // Following the month keeps the tab stop inside the grid the reader is looking
  // at: stepping a month and then pressing an arrow lands somewhere sensible
  // instead of scrolling the panel back where it came from.
  React.useEffect(() => {
    // The month the clock moved a server's calendar on to: the stop starts
    // where it would in a calendar mounted here, on today if today is in it.
    const fromClock = waitingForMonth.current;

    waitingForMonth.current = false;
    // The tab stop follows a prop, and the updater is a no-op unless the month
    // actually changed — so this settles in one pass rather than cascading.
    setFocusedDate((current) =>
      isSameMonth(current, month)
        ? current
        : fromClock && isSameMonth(today(), month)
          ? today()
          : startOfMonth(month)
    );
  }, [month]);

  useLayoutEffectOnClient(() => {
    if (!pendingFocus.current) {
      return;
    }
    pendingFocus.current = false;
    // `preventScroll`, because on the very first pass this runs before the
    // popup has been positioned — it is still at the top-left of the page, and
    // the browser's own "scroll the focused element into view" would drag the
    // document up there with it. The cell is inside a popup that is about to be
    // placed against the trigger, so there is nothing to scroll to anyway.
    rootRef.current
      ?.querySelector<HTMLElement>('[data-focus-target="true"]')
      ?.focus({ preventScroll: true });
  });

  const isDisabled = React.useCallback(
    (date: Date) => isDayOutside(date, minDate, maxDate) || (shouldDisableDate?.(date) ?? false),
    [minDate, maxDate, shouldDisableDate]
  );

  /** Moves the tab stop, pulling the month along when it lands outside. */
  const moveFocus = (next: Date) => {
    pendingFocus.current = true;
    setFocusedDate(next);
    if (!isSameMonth(next, month)) {
      onMonthChange(startOfMonth(next));
    }
  };

  const step = (direction: -1 | 1) => {
    if (view === 'day') {
      onMonthChange(addMonths(month, direction));
    } else if (view === 'month') {
      onMonthChange(addYears(month, direction));
    } else {
      onMonthChange(addYears(month, direction * YEAR_PAGE_SIZE));
    }
  };

  const changeView = (next: CalendarView) => {
    pendingFocus.current = true;
    setView(next);
  };

  /** In month and year view the header's `month` *is* the cursor. */
  const moveCursor = (next: Date) => {
    pendingFocus.current = true;
    onMonthChange(next);
  };

  // The newest handlers, for the header to read when a button is pressed, kept
  // the way the day grid keeps its cells'.
  const headerActions = React.useRef<HeaderActions>({ step, changeView });

  useLayoutEffectOnClient(() => {
    headerActions.current = { step, changeView };
  });

  return (
    <div
      ref={rootRef}
      className={cx('flex flex-col', gapClasses[size], className)}
      style={{ '--n-cell': cellSizes[size] } as React.CSSProperties}
      onPointerLeave={() => onPreviewChange?.(null)}
    >
      <Header
        size={size}
        color={color}
        view={view}
        month={month}
        locale={locale}
        labels={labels}
        showPreviousButton={showPreviousButton}
        showNextButton={showNextButton}
        captionId={captionId}
        actions={headerActions}
        reserve={granularity === 'day'}
      />

      {/* Seven rows of cells, whichever view is drawn into it, centred under
          a header that is wider than they are. */}
      <div className="h-[calc(var(--n-cell)*7)] w-[calc(var(--n-cell)*7)] self-center">
        {view === 'day' ? (
          <DayGrid
            labelledBy={captionId}
            multiselectable={multiselectable && granularity === 'day'}
            size={size}
            locale={locale}
            weekStartsOn={weekStartsOn}
            month={month}
            chosen={chosen}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            focusedDate={focusedDate}
            renderDay={renderDay}
            showOutsideDays={showOutsideDays}
            isDisabled={isDisabled}
            onSelect={(date) => {
              setFocusedDate(date);
              onSelect(date);
            }}
            onPreviewChange={onPreviewChange}
            onMoveFocus={moveFocus}
          />
        ) : view === 'month' ? (
          <MonthGrid
            labelledBy={captionId}
            multiselectable={multiselectable && granularity === 'month'}
            size={size}
            locale={locale}
            month={month}
            chosen={chosen}
            minDate={minDate}
            maxDate={maxDate}
            shouldDisable={granularity === 'month' ? shouldDisableDate : undefined}
            onMoveCursor={moveCursor}
            onPick={(index) => {
              const picked = makeDate(month.getFullYear(), index, 1);
              onMonthChange(picked);
              // The floor is where a pick becomes an answer. Above it, the pick
              // is only a way of reaching the grid below.
              if (granularity === 'month') {
                onSelect(picked);
              } else {
                // The tab stop moves with the pick, in the same render as the
                // view. Left to the effect that follows the month, the day grid
                // would draw its first frame with the stop still in the old
                // month, find nothing to focus, and drop the focus to the page.
                setFocusedDate((current) => (isSameMonth(current, picked) ? current : picked));
                changeView('day');
              }
            }}
          />
        ) : (
          <YearGrid
            labelledBy={captionId}
            multiselectable={multiselectable && granularity === 'year'}
            size={size}
            locale={locale}
            month={month}
            chosen={chosen}
            minDate={minDate}
            maxDate={maxDate}
            shouldDisable={granularity === 'year' ? shouldDisableDate : undefined}
            onMoveCursor={moveCursor}
            onPick={(year) => {
              if (granularity === 'year') {
                const picked = makeDate(year, 0, 1);
                onMonthChange(picked);
                onSelect(picked);
                return;
              }
              onMonthChange(makeDate(year, month.getMonth(), 1));
              changeView('month');
            }}
          />
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * The three grids
 * ------------------------------------------------------------------------- */

/** The two ends of a band, smallest first, whichever way round they arrived. */
function orderedRange(a: Date | null, b: Date | null): [Date, Date] | null {
  if (!isValidDate(a) || !isValidDate(b)) {
    return null;
  }
  return compareDay(a, b) <= 0 ? [a, b] : [b, a];
}

interface DayGridProps {
  /** The caption the header keeps up to date. */
  labelledBy: string;
  /** Set only on the grid a pick is made in. */
  multiselectable: boolean;
  size: NebaSize;
  locale: string | undefined;
  weekStartsOn: NebaWeekday;
  month: Date;
  chosen: Date[];
  rangeStart: Date | null;
  rangeEnd: Date | null;
  focusedDate: Date;
  renderDay?: (date: Date) => React.ReactNode;
  showOutsideDays: boolean;
  isDisabled: (date: Date) => boolean;
  onSelect: (date: Date) => void;
  onPreviewChange?: (date: Date | null) => void;
  onMoveFocus: (date: Date) => void;
}

/** Whether an element is laid out right to left, as the page resolved it. */
function isRtl(element: Element): boolean {
  return getComputedStyle(element).direction === 'rtl';
}

/** What a day cell does when it is pressed, entered or typed at. */
interface DayActions {
  select: (date: Date) => void;
  preview: (date: Date) => void;
  keyDown: (event: React.KeyboardEvent<HTMLButtonElement>, date: Date) => void;
}

interface DayCellProps extends Omit<
  CellProps,
  'children' | 'className' | 'onClick' | 'onPointerEnter' | 'onKeyDown'
> {
  date: Date;
  /** What `renderDay` drew under the number, if anything. */
  extra: React.ReactNode;
  /** Read when something happens rather than when the cell is drawn. */
  actions: { readonly current: DayActions };
}

/**
 * One day of the day grid, drawn again only when something it draws changed.
 *
 * A DateRangePicker moves the band with the pointer, and every cell the
 * pointer entered drew both of its months again, every day on them formatting
 * its full date and asking the caller's `shouldDisableDate` once more. The
 * grid works those answers out once per month, every prop here is a primitive
 * or keeps its identity, and the handlers are read through `actions` when they
 * fire — so a move of the band draws the cells whose state it changed and
 * skips the rest.
 */
const DayCell = React.memo(function DayCell({
  date,
  extra,
  actions,
  label,
  selected,
  inRange,
  rangeEdge,
  current,
  muted,
  disabled,
  focused,
  size
}: DayCellProps) {
  return (
    <Cell
      label={label}
      selected={selected}
      inRange={inRange}
      rangeEdge={rangeEdge}
      current={current}
      muted={muted}
      disabled={disabled}
      focused={focused}
      size={size}
      className={cx('size-(--n-cell)', controlTextClasses[size])}
      onClick={() => actions.current.select(date)}
      onPointerEnter={() => actions.current.preview(date)}
      onKeyDown={(event) => actions.current.keyDown(event, date)}
    >
      {date.getDate()}
      {extra}
    </Cell>
  );
});

function DayGrid({
  labelledBy,
  multiselectable,
  size,
  locale,
  weekStartsOn,
  month,
  chosen,
  rangeStart,
  rangeEnd,
  focusedDate,
  renderDay,
  showOutsideDays,
  isDisabled,
  onSelect,
  onPreviewChange,
  onMoveFocus
}: DayGridProps) {
  const short = weekdayLabels(locale, weekStartsOn, 'short');
  const long = weekdayLabels(locale, weekStartsOn, 'long');
  const band = orderedRange(rangeStart, rangeEnd);
  // Marked only past hydration: a server in another time zone has another
  // today, and a mark the two renders disagree about is a hydration error.
  const now = useHydrated() ? today() : null;

  // What a day says that only the month can change: its name, which month it
  // belongs to, and whether it can be chosen. Keyed on the month's time rather
  // than the object, which a two-month picker builds afresh for its second
  // panel on every render. A hole is a hole, so it is never named or asked.
  const shownMonth = month.getTime();
  const weeks = React.useMemo(() => {
    const fullDate = dateFormatter(locale, { dateStyle: 'full' });
    const shown = new Date(shownMonth);

    return calendarWeeks(shown, weekStartsOn).map((week) =>
      week.map((date) => {
        const outside = !isSameMonth(date, shown);
        const hole = outside && !showOutsideDays;

        return {
          date,
          outside,
          hole,
          label: hole ? '' : fullDate.format(date),
          disabled: hole ? false : isDisabled(date)
        };
      })
    );
  }, [shownMonth, weekStartsOn, locale, showOutsideDays, isDisabled]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, date: Date) => {
    const offsetInWeek = (date.getDay() - weekStartsOn + 7) % 7;
    // The grid is laid out in the reading direction, so under RTL the day to
    // the left is the next one.
    const ahead = isRtl(event.currentTarget) ? -1 : 1;
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(date, -ahead),
      ArrowRight: () => addDays(date, ahead),
      ArrowUp: () => addDays(date, -7),
      ArrowDown: () => addDays(date, 7),
      Home: () => addDays(date, -offsetInWeek),
      End: () => addDays(date, 6 - offsetInWeek),
      PageUp: () => addMonths(date, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(date, event.shiftKey ? 12 : 1)
    };

    const move = moves[event.key];
    if (!move) {
      return;
    }

    event.preventDefault();
    onMoveFocus(move());
  };

  // The newest handlers, for the cells to read when something happens. Written
  // in an effect rather than while rendering, which is the rule `useShortcut`
  // states, and a layout effect so they are in place before any event can be.
  const actions = React.useRef<DayActions>({
    select: onSelect,
    preview: (date) => onPreviewChange?.(date),
    keyDown: onKeyDown
  });

  useLayoutEffectOnClient(() => {
    actions.current = {
      select: onSelect,
      preview: (date) => onPreviewChange?.(date),
      keyDown: onKeyDown
    };
  });

  return (
    <div
      role="grid"
      aria-labelledby={labelledBy}
      aria-multiselectable={multiselectable || undefined}
      className="flex h-full flex-col"
    >
      <div role="row" className="grid grid-cols-7">
        {short.map((label, index) => (
          <span
            key={index}
            role="columnheader"
            aria-label={long[index]}
            className={cx(
              'flex h-(--n-cell) items-center justify-center font-medium text-(--neba-muted-fg) select-none',
              metaTextClasses[size]
            )}
          >
            {label}
          </span>
        ))}
      </div>

      {weeks.map((week, weekIndex) => (
        <div role="row" key={weekIndex} className="grid grid-cols-7">
          {week.map(({ date, outside, hole, label, disabled }) => {
            // A hole the size of a cell rather than a missing one: the grid has
            // to keep its seven columns and six rows whatever month it is on.
            if (hole) {
              return (
                <span
                  key={date.getTime()}
                  role="gridcell"
                  aria-hidden="true"
                  className="size-(--n-cell)"
                />
              );
            }

            const isChosen = chosen.some((entry) => isSameDay(entry, date));
            const within =
              band !== null && compareDay(date, band[0]) >= 0 && compareDay(date, band[1]) <= 0;
            const atStart = band !== null && within && isSameDay(date, band[0]);
            const atEnd = band !== null && within && isSameDay(date, band[1]);

            return (
              <DayCell
                key={date.getTime()}
                date={date}
                size={size}
                label={label}
                selected={isChosen}
                inRange={within && !isChosen}
                rangeEdge={
                  !within
                    ? null
                    : atStart && atEnd
                      ? 'both'
                      : atStart
                        ? 'start'
                        : atEnd
                          ? 'end'
                          : 'middle'
                }
                current={now !== null && isSameDay(date, now)}
                muted={outside}
                disabled={disabled}
                focused={isSameDay(date, focusedDate)}
                extra={renderDay ? renderDay(date) : null}
                actions={actions}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

interface MonthGridProps {
  /** The caption the header keeps up to date. */
  labelledBy: string;
  /** Set only on the grid a pick is made in. */
  multiselectable: boolean;
  size: NebaSize;
  locale: string | undefined;
  month: Date;
  chosen: Date[];
  minDate?: Date | null;
  maxDate?: Date | null;
  /**
   * The caller's own `shouldDisableDate`, but only when a month is what is
   * being chosen. At day granularity a callback that blocks weekends would
   * grey out every month whose 1st happens to fall on a Saturday.
   */
  shouldDisable?: (date: Date) => boolean;
  onMoveCursor: (month: Date) => void;
  onPick: (index: number) => void;
}

/**
 * Twelve months, three across.
 *
 * The tab stop is the header's own month, so moving it *is* moving the header —
 * arrowing right off December lands on January of the next year and the year
 * button follows, which is one fewer thing for the reader to keep track of.
 */
function MonthGrid({
  labelledBy,
  multiselectable,
  size,
  locale,
  month,
  chosen,
  minDate,
  maxDate,
  shouldDisable,
  onMoveCursor,
  onPick
}: MonthGridProps) {
  const short = monthLabels(locale, 'short');
  // A month's name is written the way the locale writes a month of a year —
  // `July 2026`, `2026년 7월` — and not a month name with the year stuck on.
  const monthOfYear = dateFormatter(locale, { year: 'numeric', month: 'long' });
  const year = month.getFullYear();
  const now = useHydrated() ? new Date() : null;

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const ahead = isRtl(event.currentTarget) ? -1 : 1;
    const steps: Record<string, number> = {
      ArrowLeft: -ahead,
      ArrowRight: ahead,
      ArrowUp: -3,
      ArrowDown: 3,
      PageUp: -12,
      PageDown: 12
    };
    const step = steps[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    onMoveCursor(addMonths(startOfMonth(month), step));
  };

  return (
    // The rows are spread over the height the day view occupies rather than
    // stretched to fill it: the popup keeps its size across a view change, and a
    // month cell stays a cell rather than becoming a panel.
    <div
      role="grid"
      aria-labelledby={labelledBy}
      aria-multiselectable={multiselectable || undefined}
      className="flex h-full flex-col justify-evenly"
    >
      {[0, 1, 2, 3].map((row) => (
        <div role="row" key={row} className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((column) => {
            const index = row * 3 + column;
            // A month is out of bounds only when every day in it is: the month a
            // `minDate` falls in is still reachable, it just starts late.
            const first = makeDate(year, index, 1);

            return (
              <Cell
                key={index}
                size={size}
                label={monthOfYear.format(first)}
                selected={chosen.some(
                  (entry) => entry.getFullYear() === year && entry.getMonth() === index
                )}
                current={now !== null && now.getFullYear() === year && now.getMonth() === index}
                disabled={
                  isUnitOutside(first, 'month', minDate, maxDate) ||
                  (shouldDisable?.(first) ?? false)
                }
                focused={index === month.getMonth()}
                className={cx('h-(--n-cell) w-full', controlTextClasses[size])}
                onClick={() => onPick(index)}
                onKeyDown={onKeyDown}
              >
                {short[index]}
              </Cell>
            );
          })}
        </div>
      ))}
    </div>
  );
}

interface YearGridProps {
  /** The caption the header keeps up to date. */
  labelledBy: string;
  /** Set only on the grid a pick is made in. */
  multiselectable: boolean;
  size: NebaSize;
  locale: string | undefined;
  month: Date;
  chosen: Date[];
  minDate?: Date | null;
  maxDate?: Date | null;
  /** As above, and only when a year is what is being chosen. */
  shouldDisable?: (date: Date) => boolean;
  onMoveCursor: (month: Date) => void;
  onPick: (year: number) => void;
}

/** Twelve years, four across, and the same trick with the cursor. */
function YearGrid({
  labelledBy,
  multiselectable,
  size,
  locale,
  month,
  chosen,
  minDate,
  maxDate,
  shouldDisable,
  onMoveCursor,
  onPick
}: YearGridProps) {
  const pageStart = yearPageStart(month.getFullYear());
  const now = useHydrated() ? new Date().getFullYear() : null;

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const ahead = isRtl(event.currentTarget) ? -1 : 1;
    const steps: Record<string, number> = {
      ArrowLeft: -ahead,
      ArrowRight: ahead,
      ArrowUp: -4,
      ArrowDown: 4,
      PageUp: -YEAR_PAGE_SIZE,
      PageDown: YEAR_PAGE_SIZE
    };
    const step = steps[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    onMoveCursor(addYears(startOfMonth(month), step));
  };

  return (
    <div
      role="grid"
      aria-labelledby={labelledBy}
      aria-multiselectable={multiselectable || undefined}
      className="flex h-full flex-col justify-evenly"
    >
      {[0, 1, 2].map((row) => (
        <div role="row" key={row} className="grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((column) => {
            const year = pageStart + row * 4 + column;
            const first = makeDate(year, 0, 1);
            const name = yearLabel(locale, year);

            return (
              <Cell
                key={year}
                size={size}
                label={name}
                selected={chosen.some((entry) => entry.getFullYear() === year)}
                current={year === now}
                disabled={
                  isUnitOutside(first, 'year', minDate, maxDate) ||
                  (shouldDisable?.(first) ?? false)
                }
                focused={year === month.getFullYear()}
                className={cx('h-(--n-cell) w-full', controlTextClasses[size])}
                onClick={() => onPick(year)}
                onKeyDown={onKeyDown}
              >
                {name}
              </Cell>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * The clock
 * ------------------------------------------------------------------------- */

export type { TimeUnit };

export interface TimeGridProps {
  size: NebaSize;
  density: NebaDensity;
  locale?: string;
  /** The time on screen, or `null` while nothing has been chosen. */
  value: Date | null;
  /** The day the columns write into while `value` is still `null`. */
  referenceDate: Date;
  onChange: (value: Date) => void;
  /** A 12-hour dial with an AM/PM column. Defaults to whatever the locale does. */
  hour12: boolean;
  showSeconds: boolean;
  hourStep: number;
  minuteStep: number;
  secondStep: number;
  shouldDisableTime?: (value: Date, unit: TimeUnit) => boolean;
  /** Takes the focus on mount — the popup has just opened. */
  autoFocus?: boolean;
  labels: PickerLabels;
  className?: string;
}

/**
 * Brings a row into view *inside its own column*, and nowhere else.
 *
 * `scrollIntoView` walks every scrollable ancestor up to the document, and the
 * popup this runs in has not been positioned yet when the effect fires — it is
 * still at the top-left of the page. So the browser dutifully scrolled the whole
 * document to the top to reveal a row that was about to move anyway, which is
 * the "clicking a picker jumps the page" bug. Setting `scrollTop` on the column
 * cannot touch anything above it.
 */
function revealInColumn(row: HTMLElement) {
  const column = row.parentElement;
  if (!column) {
    return;
  }

  // Measured rather than read off `offsetTop`, which is relative to whichever
  // ancestor happens to be positioned and not necessarily to the column.
  const rowBox = row.getBoundingClientRect();
  const columnBox = column.getBoundingClientRect();
  const top = rowBox.top - columnBox.top - column.clientTop + column.scrollTop;
  const bottom = top + rowBox.height;

  if (top < column.scrollTop) {
    column.scrollTop = top;
  } else if (bottom > column.scrollTop + column.clientHeight) {
    column.scrollTop = bottom - column.clientHeight;
  }
}

/**
 * Hours, minutes and — when asked for — seconds, as columns you scroll rather
 * than as a dial you drag.
 *
 * Columns because they are the shape that answers what a time picker is actually
 * asked: "half past nine" is two glances, and "any time at all, on the hour" is
 * a column you never touch. A clock face is prettier and needs a `transform` to
 * read, which this library does not have.
 *
 * The chosen row in each column is scrolled into view once, on open. That is the
 * only imperative work here and it is not optional: a column of sixty minutes
 * that opens at `00` while the value is `45` has hidden its own answer.
 */
export function TimeGrid({
  size,
  density,
  locale: callerLocale,
  value,
  referenceDate,
  onChange,
  hour12,
  showSeconds,
  hourStep,
  minuteStep,
  secondStep,
  shouldDisableTime,
  autoFocus = false,
  labels,
  className
}: TimeGridProps) {
  const locale = useIntlLocale(callerLocale);
  const base = value ?? referenceDate;
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const [am, pm] = React.useMemo(() => meridiemLabels(locale), [locale]);

  React.useEffect(() => {
    const root = rootRef.current;
    root?.querySelectorAll<HTMLElement>('[data-chosen="true"]').forEach(revealInColumn);

    if (autoFocus) {
      const first = root?.querySelector<HTMLElement>('[role="listbox"]');
      (
        first?.querySelector<HTMLElement>('[data-chosen="true"]') ??
        first?.querySelector<HTMLElement>('[role="option"]')
      )?.focus({ preventScroll: true });
    }
    // Once, on open. Re-running it on every change would drag a column back
    // under the pointer that is scrolling it.
  }, [autoFocus]);

  const hours = React.useMemo(() => {
    const count = Math.ceil((hour12 ? 12 : 24) / hourStep);
    const raw = Array.from({ length: count }, (_, index) => index * hourStep);
    // 12, 1, 2 … 11 — the order a 12-hour dial is read in, not 0…11.
    return hour12 ? raw.map((hour) => (hour === 0 ? 12 : hour)) : raw;
  }, [hour12, hourStep]);

  const minutes = React.useMemo(
    () => Array.from({ length: Math.ceil(60 / minuteStep) }, (_, index) => index * minuteStep),
    [minuteStep]
  );

  const seconds = React.useMemo(
    () => Array.from({ length: Math.ceil(60 / secondStep) }, (_, index) => index * secondStep),
    [secondStep]
  );

  /** The instant choosing this row would produce. */
  const candidate = (unit: TimeUnit, raw: number): Date => {
    if (unit === 'hour') {
      return withTime(base, {
        hours: hour12 ? (raw % 12) + (base.getHours() >= 12 ? 12 : 0) : raw
      });
    }
    if (unit === 'minute') {
      return withTime(base, { minutes: raw });
    }
    if (unit === 'second') {
      return withTime(base, { seconds: raw });
    }
    // `raw` is 0 for the first half of the day and 1 for the second.
    return withTime(base, { hours: (base.getHours() % 12) + raw * 12 });
  };

  const pad = (raw: number) => String(raw).padStart(2, '0');
  const displayHour = hour12 ? base.getHours() % 12 || 12 : base.getHours();

  /**
   * The arrow keys within a column, and Home and End to its ends.
   *
   * One row per column is a tab stop — the chosen one, or the first — so Tab
   * moves between hours, minutes and seconds rather than through every one of
   * them: a 24-hour clock with a seconds column was a hundred and forty-four
   * presses to get past. The focus moves; choosing is still Enter, Space or a
   * press, so arrowing past a row does not change the time.
   */
  const moveInColumn = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')
    );
    const at = options.indexOf(event.target as HTMLElement);
    if (at < 0) {
      return;
    }

    const next =
      event.key === 'ArrowDown'
        ? at + 1
        : event.key === 'ArrowUp'
          ? at - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? options.length - 1
              : null;
    if (next === null) {
      return;
    }

    event.preventDefault();
    const target = options[Math.min(options.length - 1, Math.max(0, next))];
    target.focus({ preventScroll: true });
    revealInColumn(target);
  };

  const column = (
    unit: TimeUnit,
    name: string,
    rows: number[],
    isChosen: (raw: number) => boolean,
    render: (raw: number) => string
  ) => {
    const stop = Math.max(0, value === null ? 0 : rows.findIndex(isChosen));

    return (
      <div
        key={unit}
        role="listbox"
        aria-label={name}
        onKeyDown={moveInColumn}
        className={cx(
          'flex flex-col gap-0.5 overflow-y-auto overscroll-contain',
          // The same height as the calendar beside it, so a DateTimePicker's popup
          // is one rectangle rather than two of different heights.
          'h-[calc(var(--n-cell)*7)] w-[calc(var(--n-cell)*2)]',
          'scroll-py-0.5 [scrollbar-width:thin]'
        )}
      >
        {rows.map((raw, index) => {
          const at = candidate(unit, raw);
          const chosen = value !== null && isChosen(raw);
          const disabled = shouldDisableTime?.(at, unit) ?? false;

          return (
            <button
              key={raw}
              type="button"
              role="option"
              aria-selected={chosen}
              aria-disabled={disabled || undefined}
              data-chosen={chosen ? 'true' : undefined}
              tabIndex={index === stop ? 0 : -1}
              className={cx(
                cellBaseClasses,
                cellRadiusClasses[size],
                controlHeightClasses[size],
                controlTextClasses[size],
                'w-full shrink-0',
                disabled
                  ? 'cursor-not-allowed text-(--neba-disabled-fg)'
                  : chosen
                    ? 'cursor-pointer bg-(--n-fill) font-semibold text-(--n-on-solid) hover:bg-(--n-fill-hover) active:bg-(--n-fill-active)'
                    : 'cursor-pointer text-(--neba-fg) hover:bg-(--n-soft) active:bg-(--n-soft-press)'
              )}
              onClick={() => {
                if (!disabled) {
                  onChange(at);
                }
              }}
            >
              {render(raw)}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      ref={rootRef}
      className={cx('flex', density === 'compact' ? 'gap-0.5' : 'gap-1', className)}
      style={{ '--n-cell': cellSizes[size] } as React.CSSProperties}
    >
      {column(
        'hour',
        labels.hour,
        hours,
        (raw) => raw === displayHour,
        (raw) => (hour12 ? String(raw) : pad(raw))
      )}
      {column('minute', labels.minute, minutes, (raw) => raw === base.getMinutes(), pad)}
      {showSeconds
        ? column('second', labels.second, seconds, (raw) => raw === base.getSeconds(), pad)
        : null}
      {hour12
        ? column(
            'meridiem',
            labels.meridiem,
            [0, 1],
            (raw) => (base.getHours() >= 12 ? 1 : 0) === raw,
            (raw) => (raw === 0 ? am : pm)
          )
        : null}

      {/* Three unlabelled lists of numbers, to anyone reading the screen rather
          than looking at it. This is the sentence that says what they add up to. */}
      <span className={srOnlyClasses} aria-live="polite">
        {value === null
          ? ''
          : dateFormatter(locale, {
              hour: 'numeric',
              minute: '2-digit',
              ...(showSeconds ? { second: '2-digit' as const } : {}),
              // On the dial the columns are drawn on, or a 24-hour clock is
              // read out as "9:30 PM".
              hour12
            }).format(value)}
      </span>
    </div>
  );
}
