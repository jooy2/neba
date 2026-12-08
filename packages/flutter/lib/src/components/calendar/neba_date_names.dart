/// `NebaDateNames` and `NebaPickerLabels`, the words the calendar and the
/// pickers draw: the names of the months and the weekdays, how a date is
/// written, and what their buttons say.
library;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import 'package:neba/src/internal/date.dart';
import 'package:neba/src/internal/messages.dart';
import 'package:neba/src/theme/theme.dart';

/// How dates are named and written in one language: what the calendar's
/// header, its column heads, its cells, a picker's trigger and a chart's time
/// axis say.
///
/// The React package asks `Intl` for all of this. Flutter's widgets layer has
/// no date names to ask (`WidgetsLocalizations` holds a text direction and a
/// few editing labels, and `dart:ui` none), and the package takes no
/// dependency on `intl`, so the names are a table. English is built in, and
/// every language in `package:neba/locales.dart` carries its own as
/// [NebaLocale.dates], read out of the same CLDR data `Intl` answers from, so
/// `registerNebaMessages('ko', ko)` names the dates in Korean too. A language
/// the package does not ship, or names of the app's own, are registered with
/// [registerNebaDateNames], which wins over the shipped ones.
///
/// A pattern is text with placeholders: `{year}`, `{month}` (the long name),
/// `{shortMonth}`, `{monthInDate}` and `{shortMonthInDate}` (the same names
/// as a date writes them), `{monthNumber}`, `{paddedMonth}` (two digits),
/// `{day}`, `{paddedDay}`, `{weekday}` (the long name) and `{shortWeekday}`
/// for the day; `{hour}` (0 to 23), `{paddedHour}` (00 to 23), `{dialHour}`
/// (12, 1 to 11), `{paddedDialHour}` (12, 01 to 11), `{minute}`, `{second}`
/// (each two digits), `{dayPeriod}`
/// ([am] or [pm]) and `{dayPeriodInDate}` (the same as a date and time names
/// it) for the time of day; and, in [dateTime], `{mediumDate}` and `{time}`
/// for the medium date whole and for the clock as a date and time write it.
///
/// ```dart
/// registerNebaDateNames(
///   'sv',
///   const NebaDateNames(
///     months: <String>['januari', 'februari', 'mars', 'april', 'maj', 'juni',
///         'juli', 'augusti', 'september', 'oktober', 'november', 'december'],
///     shortMonths: <String>['jan.', 'feb.', 'mars', 'apr.', 'maj', 'juni',
///         'juli', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'],
///     weekdays: <String>['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag'],
///     shortWeekdays: <String>['mån', 'tis', 'ons', 'tors', 'fre', 'lör', 'sön'],
///     fullDate: '{weekday} {day} {month} {year}',
///     mediumDate: '{day} {shortMonth} {year}',
///     monthDay: '{day} {shortMonth}',
///     monthDayYear: '{day} {shortMonth} {year}',
///     hour12: false,
///     time: '{hour}:{minute}',
///     timeWithSeconds: '{hour}:{minute}:{second}',
///     dateTime: '{mediumDate} {time}',
///   ),
/// );
/// ```
@immutable
class NebaDateNames {
  /// The names of one language.
  const NebaDateNames({
    required this.months,
    required this.shortMonths,
    this.monthsInDate,
    this.shortMonthsInDate,
    required this.weekdays,
    required this.shortWeekdays,
    this.year = '{year}',
    this.monthYear = '{month} {year}',
    this.fullDate = '{weekday}, {month} {day}, {year}',
    this.mediumDate = '{shortMonth} {day}, {year}',
    this.shortMonthYear = '{shortMonth} {year}',
    this.monthDay = '{shortMonth} {day}',
    this.monthDayYear = '{shortMonth} {day}, {year}',
    this.am = 'AM',
    this.pm = 'PM',
    this.dayPeriodsInDate,
    this.hour12 = true,
    this.time = '{dialHour}:{minute} {dayPeriod}',
    this.timeWithSeconds = '{dialHour}:{minute}:{second} {dayPeriod}',
    this.timeInDate,
    this.dateTime = '{mediumDate}, {time}',
    this.dateTimeWithSeconds,
    this.timeOnOtherDial,
    this.timeWithSecondsOnOtherDial,
    this.dateTimeOnOtherDial,
    this.dateTimeWithSecondsOnOtherDial,
    this.yearOffset = 0,
  });

  /// The twelve months' names, January first: the header's month button, a
  /// month cell's name and `{month}`.
  final List<String> months;

  /// The twelve months' short names, January first: what a month cell shows
  /// and `{shortMonth}`.
  final List<String> shortMonths;

  /// The twelve months' names as a date writes them, where that is not how
  /// they stand alone: Russian's `июля` after a day, against the header's
  /// `июль`. `{monthInDate}`; [months] when `null`.
  final List<String>? monthsInDate;

  /// The same for the short names: `{shortMonthInDate}`, and [shortMonths]
  /// when `null`.
  final List<String>? shortMonthsInDate;

  /// The seven weekdays' names, Monday first, as [DateTime.weekday] counts
  /// them: what a column head is read as and `{weekday}`.
  final List<String> weekdays;

  /// The seven weekdays' short names, Monday first: what a column head shows
  /// and `{shortWeekday}`. Short rather than a single letter, which leaves two
  /// pairs of columns that cannot be told apart in English.
  final List<String> shortWeekdays;

  /// A year on its own: the default format of a year picker, `2026년` in
  /// Korean.
  final String year;

  /// A month of a year: the name a screen reader hears for the grid on
  /// screen and for a month cell, and the default format of a month picker.
  /// Whether `{month}` comes before `{year}` in it decides the order of the
  /// header's two buttons.
  final String monthYear;

  /// A whole date, with its weekday: the name a screen reader hears for a day
  /// cell.
  final String fullDate;

  /// A date written short: the default format of a date picker.
  final String mediumDate;

  /// A month of a year with the month's short name: a chart's time axis at a
  /// month, where the year changes.
  final String shortMonthYear;

  /// A day of a month, with the month's short name and no year: a chart's
  /// time axis at a day.
  final String monthDay;

  /// The same with the year: a chart's time axis at a day, where the year
  /// changes, and its tooltip.
  final String monthDayYear;

  /// What the first half of the day is called: a time picker's meridiem
  /// column and `{dayPeriod}` before noon.
  final String am;

  /// What the second half of the day is called.
  final String pm;

  /// What each hour's half of the day is called beside a date, midnight
  /// first, where that is not [am] or [pm]: Traditional Chinese names the
  /// small hours `凌晨`, the early morning `清晨`, noon `中午` and the evening
  /// `晚上` there, where the clock alone says `上午` and `下午`.
  /// `{dayPeriodInDate}`; [am] and [pm] when `null`.
  final List<String>? dayPeriodsInDate;

  /// Whether a clock is read on a 12-hour dial here, which is what a time
  /// picker's columns default to: hours 12, 1 to 11 and a column of [am] and
  /// [pm], or hours 00 to 23.
  final bool hour12;

  /// An hour and its minutes: the default format of a time picker, and what
  /// a screen reader hears its clock say.
  final String time;

  /// The same with the seconds, for a time picker that shows them.
  final String timeWithSeconds;

  /// The clock as a date and time write it, where that is not [time]: a
  /// 24-hour clock beside a date pads its hour in German, `09:05` where the
  /// clock alone says `9:05`. What `{time}` writes inside [dateTime].
  final String? timeInDate;

  /// A day and a time in one string: the default format of a date and time
  /// picker. `{mediumDate}` stands for [mediumDate] and `{time}` for
  /// [timeInDate], or [time] where that is `null`.
  final String dateTime;

  /// The same with the seconds, for a date and time picker that shows them,
  /// written whole as `Intl` writes a medium date beside a medium time.
  /// Worked out from [dateTime] and [timeWithSeconds] when `null`.
  final String? dateTimeWithSeconds;

  /// [time] on the dial [hour12] does not name, for a time picker given the
  /// other `hour12`: `{dialHour}:{minute} {dayPeriod}` in German, and
  /// `{dayPeriod}{dialHour}:{minute}` in Japanese, which puts the half of the
  /// day first. Worked out from [time] when `null`, which is right for
  /// English and close elsewhere.
  final String? timeOnOtherDial;

  /// The same for [timeWithSeconds].
  final String? timeWithSecondsOnOtherDial;

  /// [dateTime] on the other dial, for a date and time picker given the other
  /// `hour12`. Written whole, since more than the clock can change: a 12-hour
  /// clock beside a date pads its hour in German, `01:05 AM`, and Chinese
  /// writes the date itself as `2026/7/27` there. Worked out from [dateTime]
  /// when `null`.
  final String? dateTimeOnOtherDial;

  /// The same for [dateTimeWithSeconds]. Worked out from it when `null`.
  final String? dateTimeWithSecondsOnOtherDial;

  /// What `{year}` adds to the year: 543 for Thai, whose dates are written in
  /// the Buddhist era, as `Intl` writes them. The calendar's year button, its
  /// grid of years and its page of years write the same number through
  /// [yearNumber], as the React package's do, and count in Gregorian years
  /// underneath.
  final int yearOffset;

  /// The names English is written with, which every language falls back to.
  static const NebaDateNames english = NebaDateNames(
    months: <String>[
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    shortMonths: <String>[
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    weekdays: <String>[
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ],
    shortWeekdays: <String>['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    timeOnOtherDial: '{paddedHour}:{minute}',
    timeWithSecondsOnOtherDial: '{paddedHour}:{minute}:{second}',
    dateTimeWithSeconds: '{shortMonth} {day}, {year}, {dialHour}:{minute}:{second} {dayPeriod}',
    dateTimeOnOtherDial: '{shortMonth} {day}, {year}, {paddedHour}:{minute}',
    dateTimeWithSecondsOnOtherDial: '{shortMonth} {day}, {year}, {paddedHour}:{minute}:{second}',
  );

  /// The names for a widget in [context]: those registered for its [locale],
  /// then `NebaProvider`'s, then the app's, and English when none of them has
  /// any.
  static NebaDateNames of(BuildContext context, {Locale? locale}) {
    return resolve(
      locale ?? NebaTheme.defaultsOf(context).locale ?? Localizations.maybeLocaleOf(context),
    );
  }

  /// The names for [locale], matched by script, then region, then language:
  /// those [registerNebaDateNames] was given, then those of the language
  /// `registerNebaMessages` was given, then English.
  static NebaDateNames resolve(Locale? locale) {
    if (locale == null) {
      return english;
    }

    for (final String candidate in nebaLocaleCandidates(locale.toLanguageTag())) {
      final String? alias = nebaLocaleAlias(candidate);
      final NebaDateNames? names =
          nebaRegisteredDateNames[candidate] ??
          (alias == null ? null : nebaRegisteredDateNames[alias]) ??
          nebaRegisteredLocale(candidate)?.dates;

      if (names != null) {
        return names;
      }
    }

    return english;
  }

  /// Whether a month is written before its year here: `July 2026`, against
  /// `2026년 7월` and `2026年7月`, whichever way the month is written.
  bool get monthBeforeYear {
    final int month = monthYear.indexOf(
      RegExp(r'\{(month|shortMonth|monthInDate|shortMonthInDate|monthNumber|paddedMonth)\}'),
    );
    final int year = monthYear.indexOf('{year}');

    return month < 0 || year < 0 || month < year;
  }

  /// [pattern] with its placeholders filled from [date].
  String write(String pattern, DateTime date) => _fill(pattern, date, whole: true);

  /// A Gregorian [year] as this language writes it in a date: 2569 for 2026
  /// in Thai, and the year as it is wherever [yearOffset] is 0.
  String yearNumber(int year) => '${year + yearOffset}';

  // `{mediumDate}` and `{time}` are filled only one level down, so a pattern
  // that names itself is written once rather than without end.
  String _fill(String pattern, DateTime date, {required bool whole}) {
    String two(int value) => value.toString().padLeft(2, '0');

    return pattern.replaceAllMapped(RegExp(r'\{(\w+)\}'), (Match match) {
      return switch (match.group(1)) {
        'year' => yearNumber(date.year),
        'month' => months[date.month - 1],
        'shortMonth' => shortMonths[date.month - 1],
        'monthInDate' => (monthsInDate ?? months)[date.month - 1],
        'shortMonthInDate' => (shortMonthsInDate ?? shortMonths)[date.month - 1],
        'monthNumber' => '${date.month}',
        'paddedMonth' => two(date.month),
        'day' => '${date.day}',
        'paddedDay' => two(date.day),
        'weekday' => weekdays[date.weekday - 1],
        'shortWeekday' => shortWeekdays[date.weekday - 1],
        'hour' => '${date.hour}',
        'paddedHour' => two(date.hour),
        'dialHour' => '${date.hour % 12 == 0 ? 12 : date.hour % 12}',
        'paddedDialHour' => two(date.hour % 12 == 0 ? 12 : date.hour % 12),
        'minute' => two(date.minute),
        'second' => two(date.second),
        'dayPeriod' => date.hour < 12 ? am : pm,
        'dayPeriodInDate' => dayPeriodsInDate?[date.hour] ?? (date.hour < 12 ? am : pm),
        'mediumDate' when whole => _fill(mediumDate, date, whole: false),
        'time' when whole => _fill(timeInDate ?? time, date, whole: false),
        _ => match.group(0)!,
      };
    });
  }

  @override
  bool operator ==(Object other) {
    return other is NebaDateNames &&
        listEquals(other.months, months) &&
        listEquals(other.shortMonths, shortMonths) &&
        listEquals(other.monthsInDate, monthsInDate) &&
        listEquals(other.shortMonthsInDate, shortMonthsInDate) &&
        listEquals(other.weekdays, weekdays) &&
        listEquals(other.shortWeekdays, shortWeekdays) &&
        other.year == year &&
        other.monthYear == monthYear &&
        other.fullDate == fullDate &&
        other.mediumDate == mediumDate &&
        other.shortMonthYear == shortMonthYear &&
        other.monthDay == monthDay &&
        other.monthDayYear == monthDayYear &&
        other.am == am &&
        other.pm == pm &&
        listEquals(other.dayPeriodsInDate, dayPeriodsInDate) &&
        other.hour12 == hour12 &&
        other.time == time &&
        other.timeWithSeconds == timeWithSeconds &&
        other.timeInDate == timeInDate &&
        other.dateTime == dateTime &&
        other.dateTimeWithSeconds == dateTimeWithSeconds &&
        other.timeOnOtherDial == timeOnOtherDial &&
        other.timeWithSecondsOnOtherDial == timeWithSecondsOnOtherDial &&
        other.dateTimeOnOtherDial == dateTimeOnOtherDial &&
        other.dateTimeWithSecondsOnOtherDial == dateTimeWithSecondsOnOtherDial &&
        other.yearOffset == yearOffset;
  }

  @override
  int get hashCode => Object.hash(
    Object.hashAll(months),
    Object.hashAll(shortMonths),
    monthsInDate == null ? null : Object.hashAll(monthsInDate!),
    shortMonthsInDate == null ? null : Object.hashAll(shortMonthsInDate!),
    Object.hashAll(weekdays),
    Object.hashAll(shortWeekdays),
    year,
    monthYear,
    fullDate,
    mediumDate,
    shortMonthYear,
    monthDay,
    monthDayYear,
    Object.hash(
      am,
      pm,
      dayPeriodsInDate == null ? null : Object.hashAll(dayPeriodsInDate!),
      hour12,
      time,
      timeWithSeconds,
      timeInDate,
      dateTime,
      dateTimeWithSeconds,
      timeOnOtherDial,
      timeWithSecondsOnOtherDial,
      dateTimeOnOtherDial,
      dateTimeWithSecondsOnOtherDial,
      yearOffset,
    ),
  );
}

/// Makes [names] the way dates are named for [tag], matched as the widgets'
/// own words are: by script, then by region, then by language, so
/// registering `pt` answers `pt-BR`. A second call for a tag replaces the
/// first, and either wins over the names of a language registered with
/// `registerNebaMessages`. Register before the widgets that need it are
/// built.
void registerNebaDateNames(String tag, NebaDateNames names) {
  nebaRegisteredDateNames[tag.trim().toLowerCase()] = names;
}

/// What the calendar and the pickers say on their own behalf, in place of
/// the [locale]'s words: the steppers' names, the footers' buttons and the
/// clock's columns. Each one left `null` keeps the locale's.
///
/// The React package's `labels`, a partial set of its `picker` messages.
@immutable
class NebaPickerLabels {
  /// The words to use instead of the locale's.
  const NebaPickerLabels({
    this.previousMonth,
    this.nextMonth,
    this.previousYear,
    this.nextYear,
    this.previousYears,
    this.nextYears,
    this.chooseMonth,
    this.chooseYear,
    this.today,
    this.thisMonth,
    this.thisYear,
    this.now,
    this.clear,
    this.done,
    this.hour,
    this.minute,
    this.second,
    this.meridiem,
    this.start,
    this.end,
  });

  /// The stepper back a month.
  final String? previousMonth;

  /// The stepper on a month.
  final String? nextMonth;

  /// The stepper back a year, in the grid of months.
  final String? previousYear;

  /// The stepper on a year, in the grid of months.
  final String? nextYear;

  /// The stepper back a page, in the grid of years.
  final String? previousYears;

  /// The stepper on a page, in the grid of years.
  final String? nextYears;

  /// What pressing the header's month button does.
  final String? chooseMonth;

  /// What pressing the header's year button does.
  final String? chooseYear;

  /// The footer's shortcut to today.
  final String? today;

  /// The footer's shortcut to this month, on a month picker.
  final String? thisMonth;

  /// The footer's shortcut to this year, on a year picker.
  final String? thisYear;

  /// The footer's shortcut to the time now.
  final String? now;

  /// The button that empties the picker.
  final String? clear;

  /// The button that closes a picker that stays open.
  final String? done;

  /// The column of hours.
  final String? hour;

  /// The column of minutes.
  final String? minute;

  /// The column of seconds.
  final String? second;

  /// The column of AM and PM.
  final String? meridiem;

  /// The start of a range.
  final String? start;

  /// The end of a range.
  final String? end;

  /// The words that were given, by their key in the `picker` messages.
  Map<String, String> get given {
    return <String, String>{
      'previousMonth': ?previousMonth,
      'nextMonth': ?nextMonth,
      'previousYear': ?previousYear,
      'nextYear': ?nextYear,
      'previousYears': ?previousYears,
      'nextYears': ?nextYears,
      'chooseMonth': ?chooseMonth,
      'chooseYear': ?chooseYear,
      'today': ?today,
      'thisMonth': ?thisMonth,
      'thisYear': ?thisYear,
      'now': ?now,
      'clear': ?clear,
      'done': ?done,
      'hour': ?hour,
      'minute': ?minute,
      'second': ?second,
      'meridiem': ?meridiem,
      'start': ?start,
      'end': ?end,
    };
  }
}
