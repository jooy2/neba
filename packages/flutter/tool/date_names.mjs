// Reads how every language the package speaks names and writes dates out of
// the ICU in Node, and writes it to `tool/date_names.json`, which
// `tool/generate.dart` turns into the `dates` of each `NebaLocale`.
//
//   node tool/date_names.mjs          writes the table
//   node tool/date_names.mjs --check  fails if the table is not what this ICU says
//
// The React package asks `Intl` for all of this at run time. The widgets layer
// has no `Intl` and the package takes no `intl`, so the same answers are read
// once here and carried as data. Each pattern is what the React package's own
// `Intl` options write, taken apart with `formatToParts` and put back together
// out of `NebaDateNames` placeholders, so a language writes a date in Flutter
// the way it does in React: `{year}년 {monthNumber}월` where React writes
// `2026년 7월`, `{paddedDay}.{paddedMonth}.{year}` where it writes `09.07.2026`.
//
// The table is committed rather than made on every run, so the Dart check and
// CI need no Node. Another ICU can name a month differently, so run this on
// purpose, after a Node upgrade or a new language, and read the difference.
// The languages are the React package's `src/locales/*.ts`, as the messages
// are, plus English, which `NebaDateNames.english` is checked against.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const output = join(here, 'date_names.json');
const locales = join(here, '../../react/src/locales');
const check = process.argv.includes('--check');

// One instant every part can be told apart at: the 9th, so a padded day reads
// `09`; July, so a padded month reads `07`; past noon, so a 12-hour clock
// writes 9 where a 24-hour one writes 21; and seconds that are not zero.
const sample = new Date(2026, 6, 9, 21, 5, 7);
const morning = new Date(2026, 6, 9, 9, 5, 7);

/** The ICU tag for a file name: `zh-hans` is `zh-Hans`. */
function icuTag(tag) {
  const [language, ...rest] = tag.split('-');

  return [
    language,
    ...rest.map((part) =>
      part.length === 4 ? part[0].toUpperCase() + part.slice(1) : part.toUpperCase()
    )
  ].join('-');
}

function names(tag, options, count, at) {
  const formatter = new Intl.DateTimeFormat(tag, options);

  return Array.from({ length: count }, (_, index) => formatter.format(at(index)));
}

/** A part's value read from a date written in context, such as a month inside a day. */
function partsOf(tag, options, count, at, type) {
  const formatter = new Intl.DateTimeFormat(tag, options);

  return Array.from(
    { length: count },
    (_, index) => formatter.formatToParts(at(index)).find((part) => part.type === type).value
  );
}

/** A Monday in 2021, and the six days after it. */
const weekday = (index) => new Date(2021, 0, 4 + index);
const month = (index) => new Date(2021, index, 1);

function escapeLiteral(value) {
  // `{` and `}` would read as a placeholder. No ICU pattern for these
  // languages writes either, so meeting one is a reason to look, not to guess.
  if (/[{}]/.test(value)) {
    throw new Error(`a literal holds a brace: ${JSON.stringify(value)}`);
  }

  return value;
}

/**
 * Builds a pattern from what [options] write at [at], each part matched to
 * the placeholder that writes the same text.
 *
 * `prefer` is the length the options asked the month for, which decides
 * between two placeholders that happen to write the same name, as Russian's
 * short and long standalone months do.
 */
function pattern(tag, options, table, { at = sample, prefer = 'long' } = {}) {
  const parts = new Intl.DateTimeFormat(tag, options).formatToParts(at);
  const morningParts = new Intl.DateTimeFormat(tag, options).formatToParts(
    new Date(at.getFullYear(), at.getMonth(), at.getDate(), 9, at.getMinutes(), at.getSeconds())
  );
  const index = at.getMonth();
  const day = at.getDate();
  const hours = at.getHours();
  let out = '';

  for (const part of parts) {
    const { type, value } = part;

    if (type === 'literal' || type === 'era') {
      out += escapeLiteral(value);
    } else if (type === 'year' || type === 'relatedYear') {
      const offset = Number(value) - at.getFullYear();

      if (!Number.isInteger(offset)) {
        throw new Error(`${tag}: a year that is not a number: ${value}`);
      }

      if (table.yearOffset === undefined) {
        table.yearOffset = offset;
      } else if (table.yearOffset !== offset) {
        throw new Error(`${tag}: two years in one language`);
      }

      out += '{year}';
    } else if (type === 'month') {
      const candidates =
        prefer === 'long'
          ? [
              ['month', table.months[index]],
              ['monthInDate', table.monthsInDate[index]],
              ['shortMonth', table.shortMonths[index]],
              ['shortMonthInDate', table.shortMonthsInDate[index]]
            ]
          : [
              ['shortMonth', table.shortMonths[index]],
              ['shortMonthInDate', table.shortMonthsInDate[index]],
              ['month', table.months[index]],
              ['monthInDate', table.monthsInDate[index]]
            ];
      const found =
        value === String(index + 1)
          ? 'monthNumber'
          : value === String(index + 1).padStart(2, '0')
            ? 'paddedMonth'
            : candidates.find(([, name]) => name === value)?.[0];

      if (!found) {
        throw new Error(`${tag}: no placeholder writes the month ${JSON.stringify(value)}`);
      }

      out += `{${found}}`;
    } else if (type === 'day') {
      if (value === String(day)) {
        out += '{day}';
      } else if (value === String(day).padStart(2, '0')) {
        out += '{paddedDay}';
      } else {
        throw new Error(`${tag}: a day written ${JSON.stringify(value)}`);
      }
    } else if (type === 'weekday') {
      const found = [
        ['weekday', table.weekdays[(at.getDay() + 6) % 7]],
        ['shortWeekday', table.shortWeekdays[(at.getDay() + 6) % 7]]
      ].find(([, name]) => name === value)?.[0];

      if (!found) {
        throw new Error(`${tag}: no placeholder writes the weekday ${JSON.stringify(value)}`);
      }

      out += `{${found}}`;
    } else if (type === 'hour') {
      const early = morningParts.find((entry) => entry.type === 'hour').value;

      if (value === String(hours) && early === '9') {
        out += '{hour}';
      } else if (value === String(hours) && early === '09') {
        out += '{paddedHour}';
      } else if (value === String(hours % 12) && early === '9') {
        out += '{dialHour}';
      } else {
        throw new Error(`${tag}: an hour written ${JSON.stringify(value)}`);
      }
    } else if (type === 'minute') {
      out += '{minute}';
    } else if (type === 'second') {
      out += '{second}';
    } else if (type === 'dayPeriod') {
      if (value !== table.pm) {
        throw new Error(`${tag}: a day period ${JSON.stringify(value)} that is not ${table.pm}`);
      }

      out += '{dayPeriod}';
    } else {
      throw new Error(`${tag}: a part of type ${type}`);
    }
  }

  return out;
}

/**
 * The date and time written together, with each half named by the pattern
 * that writes it on its own.
 *
 * Where `timeStyle` writes the clock differently from the hour and minute
 * options, as Traditional Chinese names the evening `晚上` rather than the
 * afternoon's `下午`, the half stands for `{time}` all the same: the widgets
 * have one name for each half of the day, and the difference is recorded.
 */
function dateTimePattern(tag, table, notes) {
  const parts = new Intl.DateTimeFormat(tag, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).formatToParts(sample);
  const whole = parts.map((part) => part.value).join('');
  const medium = new Intl.DateTimeFormat(tag, { dateStyle: 'medium' }).format(sample);
  const time = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' }).format(sample);
  // The medium date is found as a whole, since its own trailing literal, the
  // `.` after Korean's day, is a literal part like the space after it.
  const dateAt = whole.indexOf(medium);

  if (dateAt === -1) {
    throw new Error(`${tag}: the date and time holds no medium date`);
  }

  const dateRange = [dateAt, dateAt + medium.length];
  const timeAt = whole.indexOf(time);
  let timeRange = [timeAt, timeAt + time.length];

  if (timeAt === -1 || (timeAt < dateRange[1] && timeRange[1] > dateRange[0])) {
    // The clock is written another way beside a date: its parts' span is it.
    let offset = 0;
    const spans = parts.map((part) => {
      const start = offset;

      offset += part.value.length;

      return { ...part, start, end: offset };
    });
    const clock = spans.filter((part) =>
      ['hour', 'minute', 'second', 'dayPeriod'].includes(part.type)
    );

    timeRange = [clock[0].start, clock[clock.length - 1].end];
    notes.push(
      `dateTime: beside a date, ICU writes the time ${JSON.stringify(whole.slice(...timeRange))}, ` +
        `and on its own ${JSON.stringify(time)}, which is what {time} writes in both places.`
    );
  }

  const [before, after] =
    dateRange[0] < timeRange[0] ? [dateRange, timeRange] : [timeRange, dateRange];
  const name = (range) => (range === dateRange ? '{mediumDate}' : '{time}');

  return (
    escapeLiteral(whole.slice(0, before[0])) +
    name(before) +
    escapeLiteral(whole.slice(before[1], after[0])) +
    name(after) +
    escapeLiteral(whole.slice(after[1]))
  );
}

function table(tag) {
  const icu = icuTag(tag);
  const notes = [];
  const meridiem = new Intl.DateTimeFormat(icu, { hour: 'numeric', hour12: true });
  const period = (at) =>
    meridiem.formatToParts(at).find((part) => part.type === 'dayPeriod')?.value;
  const resolved = new Intl.DateTimeFormat(icu, { hour: 'numeric' }).resolvedOptions();
  const result = {
    months: names(icu, { month: 'long' }, 12, month),
    shortMonths: names(icu, { month: 'short' }, 12, month),
    monthsInDate: partsOf(icu, { month: 'long', day: 'numeric' }, 12, month, 'month'),
    shortMonthsInDate: partsOf(icu, { month: 'short', day: 'numeric' }, 12, month, 'month'),
    weekdays: names(icu, { weekday: 'long' }, 7, weekday),
    shortWeekdays: names(icu, { weekday: 'short' }, 7, weekday),
    am: period(morning),
    pm: period(sample),
    hour12: resolved.hourCycle ? ['h11', 'h12'].includes(resolved.hourCycle) : resolved.hour12
  };

  for (const [key, options] of Object.entries(written)) {
    if (key !== 'dateTime') {
      result[key] = pattern(icu, options, result, {
        prefer: options.month === 'long' || options.dateStyle === 'full' ? 'long' : 'short'
      });
    }
  }

  result.dateTime = dateTimePattern(icu, result, notes);

  // The names a month takes inside a date are kept only where a pattern writes
  // them: Russian's `июля` after a day, where `июль` stands alone. Where no
  // pattern does, they are the same names or the number Japanese writes
  // before `月`, and a second list would be carried for nothing.
  const patterns = Object.values(result).filter((value) => typeof value === 'string');

  for (const [inDate, placeholder] of [
    ['monthsInDate', '{monthInDate}'],
    ['shortMonthsInDate', '{shortMonthInDate}']
  ]) {
    if (!patterns.some((value) => value.includes(placeholder))) {
      delete result[inDate];
    }
  }

  result.yearOffset ??= 0;

  if (result.yearOffset !== 0) {
    notes.push(
      `yearOffset: ICU writes these dates in an era ${result.yearOffset} years on from the ` +
        `Gregorian, as React's Intl does. The calendar's year button and its grid of years ` +
        `write the same era in both packages.`
    );
  }

  const ordered = {};

  for (const key of [
    'months',
    'shortMonths',
    'monthsInDate',
    'shortMonthsInDate',
    'weekdays',
    'shortWeekdays',
    'year',
    'monthYear',
    'fullDate',
    'mediumDate',
    'shortMonthYear',
    'monthDay',
    'monthDayYear',
    'am',
    'pm',
    'hour12',
    'time',
    'timeWithSeconds',
    'dateTime',
    'yearOffset'
  ]) {
    if (result[key] !== undefined) {
      ordered[key] = result[key];
    }
  }

  if (notes.length) {
    ordered.notes = notes;
  }

  // What `Intl` writes for each pattern at the sample instant, so the Dart
  // suite can check that the names and placeholders write the same.
  ordered.written = Object.fromEntries(
    Object.entries(written).map(([key, options]) => [
      key,
      new Intl.DateTimeFormat(icu, options).format(sample)
    ])
  );

  return ordered;
}

/** The `Intl` options each pattern stands for, as the React package passes them. */
const written = {
  year: { year: 'numeric' },
  monthYear: { year: 'numeric', month: 'long' },
  fullDate: { dateStyle: 'full' },
  mediumDate: { dateStyle: 'medium' },
  shortMonthYear: { year: 'numeric', month: 'short' },
  monthDay: { month: 'short', day: 'numeric' },
  monthDayYear: { year: 'numeric', month: 'short', day: 'numeric' },
  time: { hour: 'numeric', minute: '2-digit' },
  timeWithSeconds: { hour: 'numeric', minute: '2-digit', second: '2-digit' },
  dateTime: { dateStyle: 'medium', timeStyle: 'short' }
};

const tags = [
  'en',
  ...readdirSync(locales)
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
    .map((file) => file.replace(/\.ts$/, ''))
    .sort()
];
const document = {
  source: `ICU ${process.versions.icu}, CLDR ${process.versions.cldr}, read by tool/date_names.mjs`,
  sample: '2026-07-09T21:05:07',
  languages: Object.fromEntries(tags.map((tag) => [tag, table(tag)]))
};
const text = `${JSON.stringify(document, null, 2)}\n`;

if (check) {
  let current = '';

  try {
    current = readFileSync(output, 'utf8');
  } catch {
    // Missing reads as out of date.
  }

  if (current !== text) {
    console.error(
      'tool/date_names.json is not what this ICU says. Run `node tool/date_names.mjs`.'
    );
    process.exitCode = 1;
  }
} else {
  writeFileSync(output, text);
  console.log(`wrote tool/date_names.json (${tags.length} languages)`);
}
