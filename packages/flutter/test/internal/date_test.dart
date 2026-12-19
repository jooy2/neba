// The calendar's arithmetic, checked directly: the React package's
// `test/internal/date.test.ts`, on Dart's own `DateTime`.

import 'dart:convert';
import 'dart:io';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/locales.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/date.dart';
import 'package:neba/src/internal/messages.dart';
import 'package:neba/src/locales/all.dart';

void main() {
  group('NebaDate', () {
    test('holds the day of the month to the last one a month has', () {
      expect(NebaDate.addMonths(DateTime(2026, 1, 31), 1), DateTime(2026, 2, 28));
      expect(NebaDate.addMonths(DateTime(2024, 1, 31), 1), DateTime(2024, 2, 29));
      expect(NebaDate.addMonths(DateTime(2026, 3, 31), -1), DateTime(2026, 2, 28));
      expect(NebaDate.addYears(DateTime(2024, 2, 29), 1), DateTime(2025, 2, 28));
      expect(NebaDate.addMonths(DateTime(2026, 12, 15), 1), DateTime(2027, 1, 15));
    });

    test('adds calendar days, keeping the clock where it was', () {
      expect(NebaDate.addDays(DateTime(2026, 7, 31, 9, 30), 1), DateTime(2026, 8, 1, 9, 30));
      expect(NebaDate.addDays(DateTime(2026, 1, 1), -1), DateTime(2025, 12, 31));
    });

    test('compares days and months on the local calendar, whatever the time', () {
      expect(NebaDate.isSameDay(DateTime(2026, 7, 27, 23, 59), DateTime(2026, 7, 27)), isTrue);
      expect(NebaDate.isSameDay(DateTime(2026, 7, 27), null), isFalse);
      expect(NebaDate.isSameMonth(DateTime(2026, 7, 1), DateTime(2026, 7, 31)), isTrue);
      expect(NebaDate.compareDay(DateTime(2026, 7, 26), DateTime(2026, 7, 27)), isNegative);
    });

    test('reads a bound at the unit a cell stands for', () {
      final DateTime min = DateTime(2026, 3, 15);

      expect(
        NebaDate.isUnitOutside(DateTime(2026, 3, 14), NebaDateGranularity.day, min, null),
        isTrue,
      );
      expect(
        NebaDate.isUnitOutside(DateTime(2026, 3), NebaDateGranularity.month, min, null),
        isFalse,
      );
      expect(
        NebaDate.isUnitOutside(DateTime(2026, 2), NebaDateGranularity.month, min, null),
        isTrue,
      );
      // A maximum at nine in the morning leaves its day open.
      expect(
        NebaDate.isDayOutside(DateTime(2026, 7, 27, 18), null, DateTime(2026, 7, 27, 9)),
        isFalse,
      );
    });

    test('lays out six weeks from the week start, whatever the month', () {
      final List<List<DateTime>> sundays = NebaDate.weeks(DateTime(2026, 7), DateTime.sunday);
      final List<List<DateTime>> mondays = NebaDate.weeks(DateTime(2026, 7), DateTime.monday);

      expect(sundays, hasLength(6));
      expect(sundays.every((List<DateTime> week) => week.length == 7), isTrue);
      // 1 July 2026 is a Wednesday.
      expect(sundays.first.first, DateTime(2026, 6, 28));
      expect(mondays.first.first, DateTime(2026, 6, 29));
      expect(sundays.last.last, DateTime(2026, 8, 8));
      // A February that starts on a Sunday still takes six rows.
      expect(NebaDate.weeks(DateTime(2026, 2), DateTime.sunday).first.first, DateTime(2026, 2));
    });

    test('pages the years twelve at a time', () {
      expect(NebaDate.yearPageStart(2026), 2016);
      expect(NebaDate.yearPageStart(2028), 2028);
      expect(NebaDate.yearPageStart(2027), 2016);
    });

    test('starts a unit at its first day and ends it at its last', () {
      final DateTime date = DateTime(2026, 7, 27, 15);

      expect(NebaDate.startOfUnit(date, NebaDateGranularity.day), DateTime(2026, 7, 27));
      expect(NebaDate.startOfUnit(date, NebaDateGranularity.month), DateTime(2026, 7));
      expect(NebaDate.startOfUnit(date, NebaDateGranularity.year), DateTime(2026));
      expect(NebaDate.endOfUnit(date, NebaDateGranularity.month), DateTime(2026, 7, 31));
      expect(NebaDate.endOfUnit(date, NebaDateGranularity.year), DateTime(2026, 12, 31));
    });

    test('reads a row of the clock as the span of the day it stands for', () {
      final DateTime at = DateTime(2026, 7, 27, 9, 45, 12);

      expect(NebaDate.secondsOfDay(at), 9 * 3600 + 45 * 60 + 12);
      expect(NebaDate.timeUnitSpan(NebaTimeUnit.hour, at), (9 * 3600, 9 * 3600 + 3599));
      expect(NebaDate.timeUnitSpan(NebaTimeUnit.minute, at), (
        9 * 3600 + 45 * 60,
        9 * 3600 + 45 * 60 + 59,
      ));
      expect(NebaDate.timeUnitSpan(NebaTimeUnit.second, at), (35112, 35112));
      expect(NebaDate.timeUnitSpan(NebaTimeUnit.meridiem, at), (0, 12 * 3600 - 1));
      expect(NebaDate.timeUnitSpan(NebaTimeUnit.meridiem, DateTime(2026, 7, 27, 12)), (
        12 * 3600,
        24 * 3600 - 1,
      ));
    });

    test('puts the span of a row on the day of the moment it is read at', () {
      final DateTime at = DateTime(2026, 11, 1, 9, 45, 12);

      expect(NebaDate.timeUnitRange(NebaTimeUnit.hour, at), (
        DateTime(2026, 11, 1, 9),
        DateTime(2026, 11, 1, 9, 59, 59, 999, 999),
      ));
      expect(NebaDate.timeUnitRange(NebaTimeUnit.meridiem, at), (
        DateTime(2026, 11, 1),
        DateTime(2026, 11, 1, 11, 59, 59, 999, 999),
      ));
    });

    test('replaces the fields of the clock it is given and holds a moment to its bounds', () {
      final DateTime at = DateTime(2026, 7, 27, 9, 45, 12, 500);

      expect(NebaDate.withTime(at, minutes: 0), DateTime(2026, 7, 27, 9, 0, 12));
      expect(NebaDate.withTime(at, hours: 17, seconds: 0), DateTime(2026, 7, 27, 17, 45));

      final DateTime min = DateTime(2026, 7, 27, 9, 30);
      final DateTime max = DateTime(2026, 7, 27, 17, 30);

      expect(NebaDate.clamp(DateTime(2026, 7, 27, 9, 15), min, max), min);
      expect(NebaDate.clamp(DateTime(2026, 7, 27, 18), min, max), max);
      expect(NebaDate.clamp(at, min, max), at);
      expect(NebaDate.clamp(at, null, null), at);
    });

    test('stepTimeDown rounds each clock field down to its step', () {
      final DateTime at = DateTime(2026, 7, 27, 14, 37, 59);

      DateTime step({
        int hourStep = 1,
        int minuteStep = 1,
        int secondStep = 1,
        bool hour12 = false,
        bool seconds = true,
      }) => NebaDate.stepTimeDown(
        at,
        hourStep: hourStep,
        minuteStep: minuteStep,
        secondStep: secondStep,
        hour12: hour12,
        seconds: seconds,
      );

      expect(step(), at);
      expect(step(hourStep: 5, minuteStep: 15, secondStep: 10), DateTime(2026, 7, 27, 10, 30, 50));
      // The dial offers 12, 5 and 10 in both halves, so 14:00 is 12:00 PM.
      expect(step(hourStep: 5, hour12: true), DateTime(2026, 7, 27, 12, 37, 59));
      expect(step(seconds: false), DateTime(2026, 7, 27, 14, 37));
    });
  });

  group('nebaWeekStart', () {
    test('follows the region, then the language, as CLDR does', () {
      expect(nebaWeekStart(null), DateTime.sunday);
      expect(nebaWeekStart(const Locale('en')), DateTime.sunday);
      expect(nebaWeekStart(const Locale('en', 'GB')), DateTime.monday);
      expect(nebaWeekStart(const Locale('ko')), DateTime.sunday);
      expect(nebaWeekStart(const Locale('de')), DateTime.monday);
      expect(nebaWeekStart(const Locale('ar')), DateTime.saturday);
      expect(nebaWeekStart(const Locale('pt', 'PT')), DateTime.sunday);
      expect(nebaWeekStart(const Locale('fr', 'CA')), DateTime.sunday);
      expect(nebaWeekStart(const Locale('zh')), DateTime.monday);
      expect(
        nebaWeekStart(const Locale.fromSubtags(languageCode: 'zh', scriptCode: 'Hant')),
        DateTime.sunday,
      );
      expect(nebaWeekStart(const Locale('dv')), DateTime.friday);
    });
  });

  group('nebaDisplaySamples', () {
    test('reaches every month and every weekday, each written once', () {
      final List<String> months = nebaDisplaySamples(
        (DateTime date) => NebaDateNames.english.months[date.month - 1],
      );
      final List<String> weekdays = nebaDisplaySamples(
        (DateTime date) => NebaDateNames.english.weekdays[date.weekday - 1],
      );

      expect(months, hasLength(12));
      expect(weekdays, hasLength(7));
      expect(nebaDateSamples.every((DateTime date) => date.day >= 21 && date.day <= 27), isTrue);
    });
  });

  group('nebaClockPattern', () {
    test('keeps a pattern on the dial it was written for', () {
      expect(
        nebaClockPattern('{dialHour}:{minute} {dayPeriod}', hour12: true, written12: true),
        '{dialHour}:{minute} {dayPeriod}',
      );
    });

    test('reads a 12-hour pattern on a 24-hour dial, wherever the day period stood', () {
      expect(
        nebaClockPattern('{dialHour}:{minute} {dayPeriod}', hour12: false, written12: true),
        '{paddedHour}:{minute}',
      );
      expect(
        nebaClockPattern('{dayPeriod} {dialHour}:{minute}', hour12: false, written12: true),
        '{paddedHour}:{minute}',
      );
      // The half of the day a date and time name, as Traditional Chinese's.
      expect(
        nebaClockPattern('{dayPeriodInDate}{dialHour}:{minute}', hour12: false, written12: true),
        '{paddedHour}:{minute}',
      );
    });

    test('reads a 24-hour pattern on a 12-hour dial', () {
      expect(
        nebaClockPattern('{paddedHour}:{minute}', hour12: true, written12: false),
        '{dialHour}:{minute} {dayPeriod}',
      );
    });
  });

  group('nebaDateTimePattern', () {
    // Names an app registers carry neither clock beside a date, so the date
    // and time's `{time}` takes the clock, on the dial asked for.
    const NebaDateNames registered = NebaDateNames(
      months: <String>['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'],
      shortMonths: <String>[
        'm1',
        'm2',
        'm3',
        'm4',
        'm5',
        'm6',
        'm7',
        'm8',
        'm9',
        'm10',
        'm11',
        'm12',
      ],
      weekdays: <String>['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'],
      shortWeekdays: <String>['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
      hour12: false,
      time: '{paddedHour}:{minute}',
      timeWithSeconds: '{paddedHour}:{minute}:{second}',
      dateTime: '{mediumDate} {time}',
    );

    test('puts the clock with its seconds into a date and time that have none', () {
      expect(
        nebaDateTimePattern(registered, hour12: false, seconds: true),
        '{mediumDate} {paddedHour}:{minute}:{second}',
      );
      expect(
        nebaDateTimePattern(registered, hour12: true, seconds: true),
        '{mediumDate} {dialHour}:{minute}:{second} {dayPeriod}',
      );
      expect(nebaDateTimePattern(registered, hour12: false), '{mediumDate} {time}');
    });

    test('reads a date and time with seconds on the other dial when only its own is given', () {
      const NebaDateNames own = NebaDateNames(
        months: <String>['M'],
        shortMonths: <String>['m'],
        weekdays: <String>['W'],
        shortWeekdays: <String>['w'],
        dateTimeWithSeconds: '{mediumDate}, {dialHour}:{minute}:{second} {dayPeriod}',
      );

      expect(
        nebaDateTimePattern(own, hour12: false, seconds: true),
        '{mediumDate}, {paddedHour}:{minute}:{second}',
      );
    });
  });

  group('NebaDateNames', () {
    tearDown(() {
      resetNebaDateNames();
      resetNebaMessages();
    });

    test('writes a pattern and says which comes first, the month or the year', () {
      const NebaDateNames english = NebaDateNames.english;
      final DateTime date = DateTime(2026, 7, 27);

      expect(english.write(english.fullDate, date), 'Monday, July 27, 2026');
      expect(english.write(english.mediumDate, date), 'Jul 27, 2026');
      expect(english.write(english.monthYear, date), 'July 2026');
      expect(english.monthBeforeYear, isTrue);
      expect(english.write(english.time, DateTime(2026, 7, 27, 14, 5)), '2:05 PM');
      expect(english.write(english.time, DateTime(2026, 7, 27, 0, 30)), '12:30 AM');
      expect(english.write(english.timeWithSeconds, DateTime(2026, 7, 27, 9, 5, 7)), '9:05:07 AM');
      expect(english.write('{paddedHour}:{minute} {hour}', DateTime(2026, 7, 27, 9, 5)), '09:05 9');
      expect(english.hour12, isTrue);
      expect(
        english.write(english.dateTime, DateTime(2026, 7, 27, 14, 30)),
        'Jul 27, 2026, 2:30 PM',
      );
      // A pattern that names itself is written once, not without end.
      expect(
        const NebaDateNames(
          months: <String>[],
          shortMonths: <String>[],
          weekdays: <String>[],
          shortWeekdays: <String>[],
          time: '{time}',
        ).write('{time}', DateTime(2026)),
        '{time}',
      );
      expect(
        const NebaDateNames(
          months: <String>[],
          shortMonths: <String>[],
          weekdays: <String>[],
          shortWeekdays: <String>[],
          monthYear: '{year}년 {month}',
        ).monthBeforeYear,
        isFalse,
      );
    });

    test('finds a registered language by script, then region, then language', () {
      const NebaDateNames portuguese = NebaDateNames(
        months: <String>[
          'janeiro',
          'fevereiro',
          'março',
          'abril',
          'maio',
          'junho',
          'julho',
          'agosto',
          'setembro',
          'outubro',
          'novembro',
          'dezembro',
        ],
        shortMonths: <String>[
          'jan.',
          'fev.',
          'mar.',
          'abr.',
          'mai.',
          'jun.',
          'jul.',
          'ago.',
          'set.',
          'out.',
          'nov.',
          'dez.',
        ],
        weekdays: <String>[
          'segunda-feira',
          'terça-feira',
          'quarta-feira',
          'quinta-feira',
          'sexta-feira',
          'sábado',
          'domingo',
        ],
        shortWeekdays: <String>['seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.', 'dom.'],
        monthYear: '{month} de {year}',
      );

      registerNebaDateNames('pt', portuguese);

      expect(NebaDateNames.resolve(const Locale('pt', 'BR')), portuguese);
      expect(NebaDateNames.resolve(const Locale('en')), NebaDateNames.english);
      expect(NebaDateNames.resolve(null), NebaDateNames.english);
    });

    test('writes a day and a month padded, a month as a date writes it, and an era', () {
      final NebaDateNames names = NebaDateNames(
        months: List<String>.generate(12, (int index) => 'own${index + 1}'),
        shortMonths: List<String>.generate(12, (int index) => 'o${index + 1}'),
        monthsInDate: List<String>.generate(12, (int index) => 'of${index + 1}'),
        weekdays: NebaDateNames.english.weekdays,
        shortWeekdays: NebaDateNames.english.shortWeekdays,
        yearOffset: 543,
      );
      final DateTime date = DateTime(2026, 7, 9);

      expect(names.write('{paddedDay}.{paddedMonth}.{year}', date), '09.07.2569');
      expect(names.write('{month} {monthInDate}', date), 'own7 of7');
      // With no names of their own in a date, the short ones stand alone.
      expect(names.write('{shortMonth} {shortMonthInDate}', date), 'o7 o7');
      expect(names.write(names.year, date), '2569');
    });

    test('finds the month before or after the year however it is written', () {
      expect(ko.dates!.monthBeforeYear, isFalse);
      expect(ja.dates!.monthBeforeYear, isFalse);
      expect(vi.dates!.monthBeforeYear, isTrue);
      expect(de.dates!.monthBeforeYear, isTrue);
    });

    test('names the dates of a language registered for its words, under its aliases too', () {
      registerNebaMessages('ko', ko);
      registerNebaMessages('zh-hant', zhHant);

      expect(NebaDateNames.resolve(const Locale('ko', 'KR')), ko.dates);
      expect(NebaDateNames.resolve(const Locale('zh', 'TW')), zhHant.dates);
      expect(NebaDateNames.resolve(const Locale('ja')), NebaDateNames.english);

      // Names registered on their own win over the language's.
      registerNebaDateNames('ko', NebaDateNames.english);
      registerNebaDateNames('zh-hant', NebaDateNames.english);

      expect(NebaDateNames.resolve(const Locale('ko')), NebaDateNames.english);
      expect(NebaDateNames.resolve(const Locale('zh', 'HK')), NebaDateNames.english);
    });

    // `tool/date_names.json` holds what `Intl` writes at one instant in every
    // language, beside the names and patterns read out of it, so a pattern
    // that does not write what the React package would fails here.
    test('writes every language as Intl does, English included', () {
      final Map<String, Object?> table =
          jsonDecode(File('tool/date_names.json').readAsStringSync()) as Map<String, Object?>;
      final DateTime sample = DateTime.parse(table['sample']! as String);
      final Map<String, Object?> languages = table['languages']! as Map<String, Object?>;

      expect(languages.keys.toSet(), <String>{'en', ...nebaAllLocales.keys});

      for (final MapEntry<String, Object?> language in languages.entries) {
        final Map<String, Object?> entry = language.value! as Map<String, Object?>;
        final NebaDateNames names = language.key == 'en'
            ? NebaDateNames.english
            : nebaAllLocales[language.key]!.dates!;
        final List<Object?> notes = entry['notes'] as List<Object?>? ?? const <Object?>[];
        final Map<String, String> patterns = <String, String>{
          'year': names.year,
          'monthYear': names.monthYear,
          'fullDate': names.fullDate,
          'mediumDate': names.mediumDate,
          'shortMonthYear': names.shortMonthYear,
          'monthDay': names.monthDay,
          'monthDayYear': names.monthDayYear,
          'time': names.time,
          'timeWithSeconds': names.timeWithSeconds,
          'dateTime': names.dateTime,
          'dateTimeWithSeconds': nebaDateTimePattern(names, hour12: names.hour12, seconds: true),
          // What a picker given the other `hour12` writes, through the same
          // functions the pickers call.
          'timeOnOtherDial': nebaTimePattern(names, hour12: !names.hour12),
          'timeWithSecondsOnOtherDial': nebaTimePattern(
            names,
            hour12: !names.hour12,
            seconds: true,
          ),
          'dateTimeOnOtherDial': nebaDateTimePattern(names, hour12: !names.hour12),
          'dateTimeWithSecondsOnOtherDial': nebaDateTimePattern(
            names,
            hour12: !names.hour12,
            seconds: true,
          ),
        };

        for (final String key in <String>['months', 'shortMonths', 'weekdays', 'shortWeekdays']) {
          final List<String> listed = switch (key) {
            'months' => names.months,
            'shortMonths' => names.shortMonths,
            'weekdays' => names.weekdays,
            _ => names.shortWeekdays,
          };

          expect(listed, entry[key], reason: '${language.key} $key');
        }

        expect(
          <Object?>[
            names.am,
            names.pm,
            names.dayPeriodsInDate,
            names.hour12,
            names.timeInDate,
            names.timeOnOtherDial,
            names.timeWithSecondsOnOtherDial,
            names.dateTimeOnOtherDial,
            names.dateTimeWithSeconds,
            names.dateTimeWithSecondsOnOtherDial,
          ],
          <Object?>[
            entry['am'],
            entry['pm'],
            entry['dayPeriodsInDate'],
            entry['hour12'],
            entry['timeInDate'],
            entry['timeOnOtherDial'],
            entry['timeWithSecondsOnOtherDial'],
            entry['dateTimeOnOtherDial'],
            entry['dateTimeWithSeconds'],
            entry['dateTimeWithSecondsOnOtherDial'],
          ],
          reason: language.key,
        );

        for (final MapEntry<String, Object?> written
            in (entry['written']! as Map<String, Object?>).entries) {
          // A pattern the table notes a difference for, such as Traditional
          // Chinese naming the evening beside a date, writes what the note says.
          if (notes.any((Object? note) => '$note'.startsWith('${written.key}:'))) {
            continue;
          }

          expect(
            names.write(patterns[written.key]!, sample),
            written.value,
            reason: '${language.key} ${written.key}',
          );
        }

        // Five past every hour, on both dials: a padded hour shows only
        // before ten, and Traditional Chinese names five parts of the day
        // beside a date.
        final List<Object?> byHour = entry['writtenByHour']! as List<Object?>;

        for (int hour = 0; hour < 24; hour++) {
          final Map<String, Object?> written = byHour[hour]! as Map<String, Object?>;
          final DateTime at = DateTime(sample.year, sample.month, sample.day, hour, 5);

          expect(
            <String, String>{
              for (final String key in <String>[
                'time',
                'timeWithSeconds',
                'dateTime',
                'dateTimeWithSeconds',
                'timeOnOtherDial',
                'timeWithSecondsOnOtherDial',
                'dateTimeOnOtherDial',
                'dateTimeWithSecondsOnOtherDial',
              ])
                key: names.write(patterns[key]!, at),
            },
            written,
            reason: '${language.key} at $hour:05',
          );
        }
      }
    });
  });
}
