/**
 * The arithmetic and the naming the four pickers share.
 *
 * No date library under it, deliberately. A component library that quietly adds
 * `date-fns` — or worse, picks a side in the dayjs/luxon/Temporal argument on
 * its consumer's behalf — has made a decision that was not its to make. Everything here is either `Date`
 * arithmetic, which is a dozen lines, or `Intl`, which the platform already
 * ships and which knows more about month names in more languages than any
 * bundled table ever will.
 *
 * Two rules hold everywhere below:
 *
 * - **Local time, always.** A calendar day is a thing a person is looking at on
 *   a wall, not an instant on a line. `new Date(2026, 6, 27)` is midnight local
 *   and every comparison here is made on the local Y/M/D triple, so a picker in
 *   Seoul and a picker in São Paulo both light up the cell that says 27.
 * - **Nothing is mutated.** `Date` is mutable and every method on it that sounds
 *   like a question is actually a command. Each function here copies first, so a
 *   `value` handed in by a caller is never the object that comes back out.
 */

import { memoise } from './cache.js';
import { dateFormatter } from './format.js';
import type { NebaDateGranularity, NebaWeekday } from '../types.js';

/** Which unit the calendar is currently letting you pick. */
export type CalendarView = 'day' | 'month' | 'year';

/** How many years one page of the year grid holds. Four columns of three. */
export const YEAR_PAGE_SIZE = 12;

/* ---------------------------------------------------------------------------
 * Construction
 * ------------------------------------------------------------------------- */

/**
 * A local midnight on the given Y/M/D, with out-of-range parts normalised —
 * month `12` rolls into January, day `0` into the last day of the month before.
 *
 * Built through `setFullYear` rather than `new Date(year, month, day)` because
 * the two-argument constructor maps years 0–99 onto 1900–1999. Nobody is going
 * to pick a date in the year 47, but a component that silently rewrites the year
 * it was handed is a component that will eventually be blamed for something else.
 */
export function makeDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setFullYear(year, month, day);
  date.setHours(0, 0, 0, 0);
  return date;
}

/** Is this a `Date` that stands for a real instant? `new Date('nope')` is not. */
export function isValidDate(value: unknown): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

/** The same day with the clock wound back to midnight. */
export function startOfDay(date: Date): Date {
  const next = new Date(date.getTime());
  next.setHours(0, 0, 0, 0);
  return next;
}

/** The first day of the month this date is in, at midnight. */
export function startOfMonth(date: Date): Date {
  return makeDate(date.getFullYear(), date.getMonth(), 1);
}

/** The first day of the year this date is in, at midnight. */
export function startOfYear(date: Date): Date {
  return makeDate(date.getFullYear(), 0, 1);
}

/**
 * The first instant of the unit this date falls in — the day, the month, the
 * year — which is exactly what a picker of that granularity reports.
 *
 * One function rather than a branch at each call site because there are four:
 * the cell that was clicked, the footer's shortcut, the bound checks below, and
 * the caller's own `shouldDisableDate`. All four have to agree on what "the
 * value stands for a whole month" means, or a month is blocked on the strength
 * of a day the picker would never hand back.
 */
export function startOfUnit(date: Date, granularity: NebaDateGranularity): Date {
  return granularity === 'year'
    ? startOfYear(date)
    : granularity === 'month'
      ? startOfMonth(date)
      : startOfDay(date);
}

/** The last day of that same unit. */
export function endOfUnit(date: Date, granularity: NebaDateGranularity): Date {
  const year = date.getFullYear();
  return granularity === 'year'
    ? makeDate(year, 11, 31)
    : granularity === 'month'
      ? makeDate(year, date.getMonth(), daysInMonth(year, date.getMonth()))
      : startOfDay(date);
}

/** How many days a month has, leap years included. */
export function daysInMonth(year: number, month: number): number {
  return makeDate(year, month + 1, 0).getDate();
}

/** Today, at midnight. The one place the pickers read the clock for a *date*. */
export function today(): Date {
  return startOfDay(new Date());
}

/* ---------------------------------------------------------------------------
 * Arithmetic
 * ------------------------------------------------------------------------- */

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + amount);
  return next;
}

/**
 * Months, with the day of the month clamped rather than allowed to overflow.
 *
 * 31 January plus one month is 28 February, not 3 March. The naive
 * `setMonth(getMonth() + 1)` gives the second answer, which is why stepping a
 * calendar forward from a 31st with it skips February entirely.
 */
export function addMonths(date: Date, amount: number): Date {
  const year = date.getFullYear();
  const month = date.getMonth() + amount;
  const next = new Date(date.getTime());
  // Normalised through a first-of-month so the day never carries the overflow.
  const target = makeDate(year, month, 1);
  next.setFullYear(
    target.getFullYear(),
    target.getMonth(),
    Math.min(date.getDate(), daysInMonth(target.getFullYear(), target.getMonth()))
  );
  return next;
}

export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

/* ---------------------------------------------------------------------------
 * Comparison
 *
 * All of it on the local Y/M/D triple, never on `getTime()`. Two `Date`s that
 * are the same calendar day differ by milliseconds far more often than not — a
 * value carrying a time of day, a `min` built at noon — and every one of those
 * comparisons has to come out `true`.
 * ------------------------------------------------------------------------- */

/** Negative, zero or positive, the way a sort comparator wants it. */
export function compareDay(a: Date, b: Date): number {
  return startOfDay(a).getTime() - startOfDay(b).getTime();
}

export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return isValidDate(a) && isValidDate(b) && compareDay(a, b) === 0;
}

export function isSameMonth(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return (
    isValidDate(a) &&
    isValidDate(b) &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth()
  );
}

/**
 * A state updater that moves a held month to the one `date` is in, and keeps
 * the object it already holds when that is the same month.
 *
 * Every picker puts its calendar back on the chosen month when the popup
 * opens, from an effect on `open`. Handed a fresh `Date` there, React saw a
 * new state on every open and drew the trigger, its sizer and the field
 * around it a second time to arrive at the month it was already holding.
 */
export function toMonthOf(date: Date): (current: Date) => Date {
  return (current) => (isSameMonth(current, date) ? current : startOfMonth(date));
}

/** Holds a date inside `[min, max]`, at whatever precision the bounds carry. */
export function clampDate(date: Date, min?: Date | null, max?: Date | null): Date {
  if (isValidDate(min) && date.getTime() < min.getTime()) {
    return new Date(min.getTime());
  }
  if (isValidDate(max) && date.getTime() > max.getTime()) {
    return new Date(max.getTime());
  }
  return date;
}

/**
 * Is this calendar *day* outside the allowed span?
 *
 * Day-granular on purpose. A `maxDate` of 27 July at 09:00 still leaves the 27th
 * pickable — the bound is about which days exist, and the time of day is the
 * time picker's problem. `DateTimePicker` re-checks at full precision once an
 * hour has been chosen.
 */
export function isDayOutside(date: Date, min?: Date | null, max?: Date | null): boolean {
  if (isValidDate(min) && compareDay(date, min) < 0) {
    return true;
  }
  return isValidDate(max) && compareDay(date, max) > 0;
}

/**
 * Is the *whole unit* this date falls in outside the allowed span?
 *
 * The generalisation of `isDayOutside`, and the reason it is a separate
 * function rather than a wider one: a bound has to be checked against the span
 * a cell stands for, not against one instant inside it. The month grid has
 * always said so — a `minDate` of 15 March leaves March pickable, it just
 * starts late — and a picker whose granularity is `month` reports March for
 * that cell, so the same comparison has to decide both.
 *
 * At `day` granularity this is `isDayOutside` exactly.
 */
export function isUnitOutside(
  date: Date,
  granularity: NebaDateGranularity,
  min?: Date | null,
  max?: Date | null
): boolean {
  if (isValidDate(min) && compareDay(endOfUnit(date, granularity), min) < 0) {
    return true;
  }
  return isValidDate(max) && compareDay(startOfUnit(date, granularity), max) > 0;
}

/* ---------------------------------------------------------------------------
 * Time of day
 * ------------------------------------------------------------------------- */

/** Seconds since local midnight, for the pickers that show a seconds column. */
export function secondsOfDay(date: Date): number {
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

/** Which column of a clock a candidate time is being offered for. */
export type TimeUnit = 'hour' | 'minute' | 'second' | 'meridiem';

/**
 * The span of the day one row of one column covers, in seconds since midnight.
 *
 * This is the detail that separates a working time picker from a frustrating
 * one. A bound has to be checked against the *span* a row stands for, not
 * against one instant inside it: with a `minTime` of 09:30, the hour `9` covers
 * 09:00:00–09:59:59, which overlaps what is allowed, so it stays available and
 * the minute column is where `00` through `25` grey out. Comparing the whole
 * candidate instead hides the 9 and makes half past nine unreachable.
 */
export function timeUnitSpan(unit: TimeUnit, at: Date): [number, number] {
  const seconds = secondsOfDay(at);

  if (unit === 'hour') {
    const start = Math.floor(seconds / 3600) * 3600;
    return [start, start + 3599];
  }
  if (unit === 'minute') {
    const start = Math.floor(seconds / 60) * 60;
    return [start, start + 59];
  }
  if (unit === 'second') {
    return [seconds, seconds];
  }

  const start = at.getHours() < 12 ? 0 : 12 * 3600;
  return [start, start + 12 * 3600 - 1];
}

/**
 * The same span as `timeUnitSpan`, as the two instants on `at`'s day.
 *
 * A picker comparing a row with a bound that carries a date has to leave seconds
 * of the day behind, and the step that looks equivalent — midnight plus that
 * many seconds — is an hour out on a day the clocks change, because that day is
 * 23 or 25 hours long. Setting the clock fields lands on the wall-clock time the
 * row is labelled with.
 *
 * The second instant is the last millisecond of the row's last second. A bound
 * of `new Date()` has milliseconds of its own, and a row that ended on the
 * stroke of that second was blocked by a bound inside it.
 */
export function timeUnitRange(unit: TimeUnit, at: Date): [Date, Date] {
  const [from, to] = timeUnitSpan(unit, at);
  const instant = (seconds: number) =>
    withTime(at, {
      hours: Math.floor(seconds / 3600),
      minutes: Math.floor((seconds % 3600) / 60),
      seconds: seconds % 60
    });

  const last = instant(to);
  last.setMilliseconds(999);

  return [instant(from), last];
}

/** The same instant with one or more clock fields replaced. */
export function withTime(
  date: Date,
  parts: { hours?: number; minutes?: number; seconds?: number }
): Date {
  const next = new Date(date.getTime());
  next.setHours(
    parts.hours ?? next.getHours(),
    parts.minutes ?? next.getMinutes(),
    parts.seconds ?? next.getSeconds(),
    0
  );
  return next;
}

/**
 * `date`'s time of day rounded down to a row of a picker's columns, as the
 * fields `withTime` takes. Down rather than to the nearest, so a shortcut to
 * now never lands in the future or past an upper bound. The hours are stepped
 * within each half of a 12-hour dial, since that dial offers the same rows in
 * the morning and in the afternoon; without `seconds` they are `0`.
 */
export function stepTimeDown(
  date: Date,
  steps: {
    hourStep: number;
    minuteStep: number;
    secondStep: number;
    hour12: boolean;
    seconds: boolean;
  }
): { hours: number; minutes: number; seconds: number } {
  const floorTo = (value: number, step: number) => (step > 1 ? value - (value % step) : value);
  const half = steps.hour12 && date.getHours() >= 12 ? 12 : 0;

  return {
    hours: floorTo(date.getHours() - half, steps.hourStep) + half,
    minutes: floorTo(date.getMinutes(), steps.minuteStep),
    seconds: steps.seconds ? floorTo(date.getSeconds(), steps.secondStep) : 0
  };
}

/** `date`'s calendar day wearing `time`'s clock. */
export function mergeDateAndTime(date: Date, time: Date): Date {
  return withTime(startOfDay(date), {
    hours: time.getHours(),
    minutes: time.getMinutes(),
    seconds: time.getSeconds()
  });
}

/* ---------------------------------------------------------------------------
 * The grid
 * ------------------------------------------------------------------------- */

/**
 * Six weeks of seven days, always — including the leading and trailing days that
 * belong to the neighbouring months.
 *
 * Six rows whatever the month, and that is the whole point. A February that
 * starts on a Sunday needs four rows and a 31-day month starting on a Saturday
 * needs six; a grid that renders only the rows it needs is a grid that changes
 * height when you step a month forward, moving every cell out from under the
 * pointer that just pressed one. The same reason Pagination pins its slot count.
 */
export function calendarWeeks(month: Date, weekStartsOn: NebaWeekday): Date[][] {
  const first = startOfMonth(month);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const origin = addDays(first, -lead);

  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(origin, week * 7 + day))
  );
}

/** The first year on the page a given year falls on. 2026 → 2016 at 12 a page. */
export function yearPageStart(year: number): number {
  return year - (((year % YEAR_PAGE_SIZE) + YEAR_PAGE_SIZE) % YEAR_PAGE_SIZE);
}

/* ---------------------------------------------------------------------------
 * Naming
 *
 * Every string a picker draws that is not a number comes from `Intl`, through
 * the memoised formatters in `internal/format.ts` — constructing one is the
 * expensive half of using one, and a calendar builds seven weekday names and
 * twelve month names on every render of the month view.
 * ------------------------------------------------------------------------- */

/** Formats a date, tolerating the `null` a cleared picker holds. */
export function formatDate(
  date: Date | null | undefined,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
): string {
  return isValidDate(date) ? dateFormatter(locale, options).format(date) : '';
}

/**
 * Twenty-four instants that between them exercise everything a picker's display
 * can vary by: all twelve month names, a two-digit day, every hour of the clock
 * and a two-digit minute and second.
 *
 * They exist to be measured, not read. A picker's trigger is sized by its
 * content, so `Jul 1, 2026` and `Sep 28, 2026` are different widths and the
 * field jumped every time a date was chosen — with the whole row of controls
 * beside it shuffling along. Rendering all of these invisibly pins the trigger
 * to the widest thing it could ever say.
 *
 * `i % 12` walks the months and `i` the hours. The day moves too, through
 * 21…27, which keeps it two digits; it does not reach every weekday, and these
 * twenty-four land on no Friday at all, which is what the list below is for.
 */
const DISPLAY_SAMPLES: Date[] = Array.from(
  { length: 24 },
  (_, index) => new Date(2027, index % 12, 21 + (index % 7), index, 58, 58)
);

/**
 * Every month against every weekday, for a format that writes a weekday.
 *
 * A weekday and a month are both words, so the widest string is the widest of
 * each in one date: `Παρασκευή 26 Φεβρουαρίου 2027` is two characters longer
 * than anything the twenty-four reach in Greek. Each of the eighty-four pairs
 * takes the day in 21…27 that falls on it. The list is kept apart because its
 * days differ, and a format with no weekday would write eighty-four strings
 * where twenty-four measure the same.
 */
const WEEKDAY_SAMPLES: Date[] = Array.from({ length: 84 }, (_, index) => {
  const month = Math.floor(index / 7);
  const first = new Date(2027, month, 21).getDay();

  return new Date(2027, month, 21 + ((index - first + 7) % 7), index % 24, 58, 58);
});

// Keyed on the formatter, which `dateFormatter` holds one of per locale and
// options, so an entry goes when its formatter does.
const samplesByFormatter = new WeakMap<Intl.DateTimeFormat, string[]>();

/**
 * Every distinct string those instants format to. Deduplicated, because a
 * date-only format collapses the samples into a handful. Built once per
 * formatter, since a picker asks on every render.
 */
export function displaySamples(
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions
): string[] {
  const formatter = dateFormatter(locale, options);
  const known = samplesByFormatter.get(formatter);

  if (known) {
    return known;
  }

  const writesWeekday = formatter
    .formatToParts(DISPLAY_SAMPLES[0])
    .some((part) => part.type === 'weekday');
  const instants = writesWeekday ? WEEKDAY_SAMPLES : DISPLAY_SAMPLES;
  const samples = [...new Set(instants.map((date) => formatter.format(date)))];

  samplesByFormatter.set(formatter, samples);

  return samples;
}

/**
 * The samples plus the placeholder, when the placeholder is a string.
 *
 * An empty picker shows the placeholder, which can easily be longer than any
 * date — "Pick a departure date" against "3 Aug 2026" — and a trigger that
 * shrinks the moment the first date is chosen is the same jump from the other
 * direction. A `ReactNode` placeholder is left out: there is nothing to measure
 * without rendering it twice.
 */
export function withPlaceholder(samples: string[], placeholder: unknown): string[] {
  return typeof placeholder === 'string' && placeholder !== ''
    ? [...samples, placeholder]
    : samples;
}

/**
 * The three machine-readable spellings, for the hidden input that makes a picker
 * submit with a form.
 *
 * Local, not UTC, and that is the whole point: `toISOString()` on a `Date`
 * standing for 27 July in Seoul gives `2026-07-26T15:00:00Z`, and a form field
 * that quietly reports the day before the one on screen is the single most
 * expensive bug a date picker can ship. The shapes are the ones the native
 * `<input type="date">`, `type="time"` and `type="datetime-local"` submit, so a
 * server that already parses those needs no new code.
 */
export function toISODate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * The same date at a coarser granularity: `2026-03` and `2026`.
 *
 * `YYYY-MM` is what a native `<input type="month">` submits, which is the
 * standard this file already follows. A picker asked for a month has to say
 * `2026-03` rather than `2026-03-01`: the second invents a day, and a server
 * parsing it as one would be parsing a day nobody chose.
 */
export function toISOMonth(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function toISOYear(date: Date): string {
  return String(date.getFullYear()).padStart(4, '0');
}

export function toISOTime(date: Date, withSeconds = false): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const base = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return withSeconds ? `${base}:${pad(date.getSeconds())}` : base;
}

export function toISODateTime(date: Date, withSeconds = false): string {
  return `${toISODate(date)}T${toISOTime(date, withSeconds)}`;
}

/** A Sunday, used as the origin for every weekday name below. 1 Aug 2021. */
const WEEKDAY_ORIGIN = makeDate(2021, 7, 1);

/**
 * The seven column headers, rotated so the first one is `weekStartsOn`.
 *
 * `short` rather than `narrow`: narrow gives `S`, `M`, `T`, `W`, `T`, `F`, `S`
 * in English, where two pairs are indistinguishable. The full name goes on the
 * header's `aria-label` so a screen reader hears "Monday" rather than "Mon".
 */
export function weekdayLabels(
  locale: string | undefined,
  weekStartsOn: NebaWeekday,
  weekday: 'narrow' | 'short' | 'long' = 'short'
): string[] {
  const formatter = dateFormatter(locale, { weekday });
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(addDays(WEEKDAY_ORIGIN, (weekStartsOn + index) % 7))
  );
}

/**
 * A year as the language writes it in a date.
 *
 * Thai counts its years from the Buddhist era, so Gregorian 2026 is 2569 there,
 * and a calendar that wrote the year it computes with put 2026 on its year
 * button over a trigger that said 2569. Every other language the library ships
 * writes the year as it is. Read off `formatToParts` rather than kept as a
 * table, so a locale that names a calendar of its own is written in it too, at
 * the middle of the year, which is the year that calendar gives most of its
 * days. The digits stay Latin, as the day cells' do.
 */
export function yearLabel(locale: string | undefined, year: number): string {
  const part = dateFormatter(locale, { year: 'numeric', numberingSystem: 'latn' })
    .formatToParts(makeDate(year, 6, 1))
    .find((one) => one.type === 'year');

  return part?.value ?? String(year);
}

/** The twelve month names, January first, in the locale's own words. */
export function monthLabels(
  locale: string | undefined,
  month: 'short' | 'long' = 'short'
): string[] {
  const formatter = dateFormatter(locale, { month });
  return Array.from({ length: 12 }, (_, index) => formatter.format(makeDate(2021, index, 1)));
}

/**
 * Does this locale write the month before the year?
 *
 * The calendar's header is two separate buttons — one that opens the month grid
 * and one that opens the year grid — so it cannot just print what `Intl` gives
 * it. Asking `formatToParts` which part came first is how the two buttons end up
 * in the order the reader expects: `July 2026` in English, `2026년 7월` in
 * Korean. Getting this wrong is subtle and reads as broken to exactly the people
 * it is wrong for.
 */
export function isMonthBeforeYear(locale: string | undefined): boolean {
  const parts = dateFormatter(locale, { year: 'numeric', month: 'long' }).formatToParts(
    WEEKDAY_ORIGIN
  );
  return (
    parts.findIndex((part) => part.type === 'month') <
    parts.findIndex((part) => part.type === 'year')
  );
}

/** Does this locale put a clock on a 12-hour dial? */
export function isHour12(locale: string | undefined): boolean {
  const resolved = dateFormatter(locale, { hour: 'numeric' }).resolvedOptions();
  if (resolved.hourCycle) {
    return resolved.hourCycle === 'h11' || resolved.hourCycle === 'h12';
  }
  return resolved.hour12 === true;
}

/** What this locale calls AM and PM. */
export function meridiemLabels(locale: string | undefined): [string, string] {
  const formatter = dateFormatter(locale, { hour: 'numeric', hour12: true });
  const read = (hours: number) => {
    const part = formatter
      .formatToParts(withTime(WEEKDAY_ORIGIN, { hours }))
      .find((entry) => entry.type === 'dayPeriod');
    return part?.value ?? (hours < 12 ? 'AM' : 'PM');
  };
  return [read(9), read(21)];
}

/**
 * Which day the week starts on here — Sunday in the US and Korea, Monday across
 * most of Europe, Saturday in much of the Middle East.
 *
 * `Intl.Locale`'s week info is the right source and is also the least evenly
 * implemented corner of `Intl`: it is a getter in some engines, a method in
 * others, and absent in the rest. All three are handled, and the fallback is
 * Sunday rather than a throw — a calendar that renders starting on the wrong day
 * is a small annoyance, and a calendar that renders nothing is not.
 */
interface WeekInfo {
  firstDay?: number;
}

/**
 * Deliberately not `extends Intl.Locale`. The lib declares `getWeekInfo()` as a
 * method that is always there and always returns a whole `WeekInfo`, which is
 * true of an engine that has it and is the case this code is not written for;
 * an interface cannot widen an inherited member back to optional. So the shape
 * is declared on its own and the locale is cast to it.
 */
interface LocaleWeekInfo {
  weekInfo?: WeekInfo;
  getWeekInfo?: () => WeekInfo;
}

/**
 * Memoised for `internal/format.ts`'s reason, and it is the same two
 * constructors that file measured at about 16µs each: with no `locale` this
 * builds an `Intl.DateTimeFormat` only to ask it what the runtime's own tag is,
 * and then an `Intl.Locale` on top of that. Every one of the four pickers calls
 * this in its render body, so unmemoised it is that cost on every keystroke and
 * every hover anywhere inside a calendar. The answer cannot change for a tag.
 */
const weekStarts = new Map<string, NebaWeekday>();

export function localeWeekStart(locale: string | undefined): NebaWeekday {
  return memoise(weekStarts, locale ?? '', () => readWeekStart(locale));
}

function readWeekStart(locale: string | undefined): NebaWeekday {
  try {
    const resolved = locale ?? new Intl.DateTimeFormat().resolvedOptions().locale;
    const info = new Intl.Locale(resolved) as LocaleWeekInfo;
    const week = typeof info.getWeekInfo === 'function' ? info.getWeekInfo() : info.weekInfo;

    // CLDR counts Monday as 1 through Sunday as 7; `getDay` counts Sunday as 0.
    if (typeof week?.firstDay === 'number') {
      return (week.firstDay % 7) as NebaWeekday;
    }
  } catch {
    // An unparseable locale tag. Not worth taking the calendar down over.
  }

  return 0;
}
