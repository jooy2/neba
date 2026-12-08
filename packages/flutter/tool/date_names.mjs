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
      } else if (value === String(hours % 12).padStart(2, '0') && early === '09') {
        out += '{paddedDialHour}';
      } else {
        throw new Error(`${tag}: an hour written ${JSON.stringify(value)}`);
      }
    } else if (type === 'minute') {
      out += '{minute}';
    } else if (type === 'second') {
      out += '{second}';
    } else if (type === 'dayPeriod') {
      // Beside a date, in a language that names the half of the day there
      // apart from the clock alone: Traditional Chinese's evening.
      if (options.dateStyle && table.dayPeriodsInDate) {
        if (value !== table.dayPeriodsInDate[hours]) {
          throw new Error(`${tag}: a day period ${JSON.stringify(value)} beside a date`);
        }

        out += '{dayPeriodInDate}';
      } else if (value !== table.pm) {
        throw new Error(`${tag}: a day period ${JSON.stringify(value)} that is not ${table.pm}`);
      } else {
        out += '{dayPeriod}';
      }
    } else {
      throw new Error(`${tag}: a part of type ${type}`);
    }
  }

  return out;
}

/**
 * What each hour's half of the day is called beside a date, midnight first,
 * where that is not what the clock says on its own: Traditional Chinese writes
 * `晚上9:05` after a date and `下午9:05` alone. `undefined` where every hour
 * is named the same both ways. Each hour is read at its first and its last
 * minute, and a name that changes inside an hour stops the run.
 */
function dayPeriodsInDate(tag) {
  const together = new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeStyle: 'short' });
  const alone = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' });
  const periodOf = (format, at) =>
    format.formatToParts(at).find((part) => part.type === 'dayPeriod')?.value;
  const periods = [];
  let differs = false;

  for (let hour = 0; hour < 24; hour++) {
    const first = periodOf(together, new Date(2026, 6, 9, hour, 0));

    if (periodOf(together, new Date(2026, 6, 9, hour, 59)) !== first) {
      throw new Error(`${tag}: the half of the day changes inside the hour from ${hour}:00`);
    }

    periods.push(first);
    differs ||= first !== periodOf(alone, new Date(2026, 6, 9, hour, 0));
  }

  return differs ? periods : undefined;
}

const clockTypes = ['hour', 'minute', 'second', 'dayPeriod'];

/**
 * The clock in [parts] as a pattern: the run from its first clock part to its
 * last, the hour told apart by what it writes at [morningParts]' nine o'clock,
 * and the half of the day named by `dayPeriodsInDate` where the table has it.
 */
function clockPattern(tag, parts, morningParts, table) {
  const first = parts.findIndex((part) => clockTypes.includes(part.type));
  const last = parts.findLastIndex((part) => clockTypes.includes(part.type));
  const early = morningParts.find((part) => part.type === 'hour').value;
  let out = '';

  for (const { type, value } of parts.slice(first, last + 1)) {
    if (type === 'literal') {
      out += escapeLiteral(value);
    } else if (type === 'hour') {
      if (value === String(sample.getHours()) && early === '9') {
        out += '{hour}';
      } else if (value === String(sample.getHours()) && early === '09') {
        out += '{paddedHour}';
      } else if (value === String(sample.getHours() % 12) && early === '9') {
        out += '{dialHour}';
      } else {
        throw new Error(`${tag}: an hour written ${JSON.stringify(value)} beside a date`);
      }
    } else if (type === 'minute') {
      out += '{minute}';
    } else if (type === 'second') {
      out += '{second}';
    } else if (table.dayPeriodsInDate) {
      out += '{dayPeriodInDate}';
    } else if (value === table.pm) {
      out += '{dayPeriod}';
    } else {
      throw new Error(`${tag}: a day period ${JSON.stringify(value)} beside a date`);
    }
  }

  return out;
}

/**
 * The date and time written together: `{mediumDate}` for the date, which is
 * the medium date whole, and `{time}` for the clock.
 *
 * The clock is written as the date and time write it, which is not always how
 * it is written alone: a 24-hour clock beside a date pads its hour, `09:05`
 * where the clock alone says `9:05`, and Traditional Chinese names the evening
 * `晚上` there rather than the afternoon's `下午`. That clock is the table's
 * `timeInDate`, kept only where it is not `time`.
 */
function dateTimePattern(tag, table) {
  const format = new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeStyle: 'short' });
  const parts = format.formatToParts(sample);
  const morningParts = format.formatToParts(morning);
  const whole = parts.map((part) => part.value).join('');
  const medium = new Intl.DateTimeFormat(tag, { dateStyle: 'medium' }).format(sample);
  // The medium date is found as a whole, since its own trailing literal, the
  // `.` after Korean's day, is a literal part like the space after it.
  const dateAt = whole.indexOf(medium);

  if (dateAt === -1) {
    throw new Error(`${tag}: the date and time holds no medium date`);
  }

  let offset = 0;
  const spans = parts.map((part) => {
    const start = offset;

    offset += part.value.length;

    return { ...part, start, end: offset };
  });
  const clock = spans.filter((part) => clockTypes.includes(part.type));
  const dateRange = [dateAt, dateAt + medium.length];
  const timeRange = [clock[0].start, clock[clock.length - 1].end];

  if (timeRange[0] < dateRange[1] && timeRange[1] > dateRange[0]) {
    throw new Error(`${tag}: the clock runs into the date`);
  }

  const inDate = clockPattern(tag, parts, morningParts, table);

  if (inDate !== table.time) {
    table.timeInDate = inDate;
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
    if (!key.startsWith('dateTime')) {
      result[key] = pattern(icu, options, result, {
        prefer: options.month === 'long' || options.dateStyle === 'full' ? 'long' : 'short'
      });
    }
  }

  result.dayPeriodsInDate = dayPeriodsInDate(icu);
  result.dateTime = dateTimePattern(icu, result);
  // Written whole rather than as `{mediumDate}` and a clock, as the other
  // dial's is, so the table needs no second clock beside a date.
  result.dateTimeWithSeconds = pattern(icu, written.dateTimeWithSeconds, result, {
    prefer: 'short'
  });

  // The same four on the dial the language does not read, for a picker
  // given the other `hour12`. `Intl` rewrites more than the hour there:
  // Japanese puts the half of the day first, a 12-hour clock beside a date
  // pads its hour in German, and Chinese writes the date itself as `2026/7/9`.
  for (const [key, options] of Object.entries(otherDial)) {
    result[key] = pattern(icu, { ...options, hour12: !result.hour12 }, result, {
      prefer: 'short'
    });
  }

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
    'dayPeriodsInDate',
    'hour12',
    'time',
    'timeWithSeconds',
    'timeInDate',
    'dateTime',
    'dateTimeWithSeconds',
    'timeOnOtherDial',
    'timeWithSecondsOnOtherDial',
    'dateTimeOnOtherDial',
    'dateTimeWithSecondsOnOtherDial',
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
  ordered.written = Object.fromEntries([
    ...Object.entries(written).map(([key, options]) => [
      key,
      new Intl.DateTimeFormat(icu, options).format(sample)
    ]),
    ...Object.entries(otherDial).map(([key, options]) => [
      key,
      new Intl.DateTimeFormat(icu, { ...options, hour12: !result.hour12 }).format(sample)
    ])
  ]);
  // And what every clock writes at five past every hour, on both dials, since
  // one instant cannot tell a padded hour from a plain one past ten, nor the
  // evening from the small hours.
  ordered.writtenByHour = Array.from({ length: 24 }, (_, hour) => {
    const at = new Date(2026, 6, 9, hour, 5);

    return Object.fromEntries([
      ...['time', 'timeWithSeconds', 'dateTime', 'dateTimeWithSeconds'].map((key) => [
        key,
        new Intl.DateTimeFormat(icu, written[key]).format(at)
      ]),
      ...Object.entries(otherDial).map(([key, options]) => [
        key,
        new Intl.DateTimeFormat(icu, { ...options, hour12: !result.hour12 }).format(at)
      ])
    ]);
  });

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
  dateTime: { dateStyle: 'medium', timeStyle: 'short' },
  dateTimeWithSeconds: { dateStyle: 'medium', timeStyle: 'medium' }
};

/** The clocks a picker writes on the dial the language does not read, under the key each is kept as. */
const otherDial = {
  timeOnOtherDial: written.time,
  timeWithSecondsOnOtherDial: written.timeWithSeconds,
  dateTimeOnOtherDial: written.dateTime,
  dateTimeWithSecondsOnOtherDial: written.dateTimeWithSeconds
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
