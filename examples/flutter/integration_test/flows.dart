// The flows the app is checked with, written once and run two ways: on the
// host by `test/app_test.dart`, and on a simulator, an emulator or a device
// by `integration_test/app_test.dart`, which also saves a screenshot wherever
// a flow calls `capture`.

import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba_example/demos/registry.dart';
import 'package:neba_showcase/main.dart';

/// Saves what is on screen under [name], a path such as `dark/landing-top`.
typedef Capture = Future<void> Function(WidgetTester tester, String name);

Future<void> _noCapture(WidgetTester tester, String name) async {}

/// The two schemes every screen is walked through.
const List<NebaColorScheme> _schemes = <NebaColorScheme>[
  NebaColorScheme.light,
  NebaColorScheme.dark,
];

/// Registers every flow with [testWidgets], calling [capture] at the moments
/// worth a screenshot.
void flows({Capture capture = _noCapture}) {
  testWidgets('starts on the demo list, with every demo reachable', (WidgetTester tester) async {
    await tester.pumpWidget(const ShowcaseApp(colorScheme: NebaColorScheme.light));
    await tester.pump(const Duration(seconds: 1));

    // The list's own position, moved directly: a drag in the middle of the
    // list can land on a demo that scrolls on its own and take nothing along.
    final ScrollPosition list = tester
        .state<ScrollableState>(
          find
              .descendant(of: find.byKey(const Key('demos')), matching: find.byType(Scrollable))
              .first,
        )
        .position;

    for (final String key in demos.keys) {
      while (find.text(key).evaluate().isEmpty && list.pixels < list.maxScrollExtent) {
        list.jumpTo(math.min(list.pixels + 200, list.maxScrollExtent));
        await tester.pump();
      }

      expect(find.text(key), findsOneWidget, reason: key);
    }

    expect(tester.takeException(), isNull);

    // Gone, so a busy button's ring is not left turning when the test ends.
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('switches between the light and the dark theme', (WidgetTester tester) async {
    await tester.pumpWidget(const ShowcaseApp(colorScheme: NebaColorScheme.light));
    await tester.pump(const Duration(seconds: 1));

    Brightness brightness() => NebaTheme.of(tester.element(find.text('Neba UI'))).brightness;

    // The system's bars follow the app's theme, whatever the phone's is: the
    // icons are dark on a light page, and Android's navigation bar shows the
    // page rather than a scrim in the phone's theme. iOS reads the status bar
    // from the brightness of what is under it, and has no navigation bar an
    // app can style, so Flutter sends it none.
    void expectBars(Brightness page) {
      final Brightness icons = page == Brightness.light ? Brightness.dark : Brightness.light;
      final SystemUiOverlayStyle? style = SystemChrome.latestStyle;

      expect(style?.statusBarIconBrightness, icons);
      expect(style?.statusBarBrightness, page);
      if (defaultTargetPlatform == TargetPlatform.android) {
        expect(style?.systemNavigationBarIconBrightness, icons);
        expect(style?.systemNavigationBarContrastEnforced, isFalse);
      }
    }

    expect(brightness(), Brightness.light);
    expectBars(Brightness.light);

    await tester.tap(find.byKey(const Key('scheme')));
    await tester.pump(const Duration(seconds: 1));

    expect(brightness(), Brightness.dark);
    expectBars(Brightness.dark);

    await tester.pumpWidget(const SizedBox());
  });

  for (final NebaColorScheme scheme in _schemes) {
    final String theme = scheme.name;

    testWidgets('walks the landing page ($theme)', (WidgetTester tester) async {
      await tester.pumpWidget(ShowcaseApp(colorScheme: scheme, demo: 'concepts/landing'));
      await tester.pump(const Duration(seconds: 1));
      await capture(tester, '$theme/landing-1-hero');

      // The tour's tabs swap the card under them.
      await _press(
        tester,
        find.descendant(of: find.byType(NebaTab<String>), matching: find.text('Retention')),
      );
      expect(find.text('Weekly retention'), findsOneWidget);
      expect(find.text('Signup to first query'), findsNothing);
      await capture(tester, '$theme/landing-2-tabs');

      // The page opens on yearly billing, a fifth off every paid plan.
      expect(find.text(r'$39'), findsOneWidget);
      expect(find.text(r'$159'), findsOneWidget);
      await _press(tester, find.text('Monthly'));
      expect(find.text(r'$49'), findsOneWidget);
      expect(find.text(r'$199'), findsOneWidget);
      expect(find.text(r'$39'), findsNothing);
      await capture(tester, '$theme/landing-3-pricing');

      // A question opens to its answer.
      final Finder answer = find.textContaining('Never on ingest');
      expect(answer.hitTestable(), findsNothing);
      await _press(tester, find.text('Do you sample?'));
      await tester.pump(const Duration(milliseconds: 600));
      await _reveal(tester, answer);
      expect(answer.hitTestable(), findsOneWidget);
      await capture(tester, '$theme/landing-4-questions');

      // The closing form refuses an address until it is one.
      final Finder email = find.descendant(
        of: find.byType(NebaTextField),
        matching: find.byType(EditableText),
      );
      await _type(tester, email, 'ada@');
      expect(find.text('Enter a valid address.'), findsOneWidget);
      await _type(tester, email, 'ada@example.com');
      expect(find.text('Enter a valid address.'), findsNothing);

      final Finder start = find.descendant(
        of: find.ancestor(of: email, matching: find.byType(Wrap)).first,
        matching: find.text('Start free'),
      );
      await _press(tester, start);
      expect(find.text('Check your inbox'), findsOneWidget);
      await capture(tester, '$theme/landing-5-signed-up');

      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });

    testWidgets('works through the orders on the dashboard ($theme)', (WidgetTester tester) async {
      await tester.pumpWidget(ShowcaseApp(colorScheme: scheme, demo: 'concepts/dashboard'));
      await tester.pump(const Duration(seconds: 1));
      await capture(tester, '$theme/dashboard-1-top');

      // The search narrows the table to the rows that match.
      final Finder search = find.descendant(
        of: find.byWidgetPredicate(
          (Widget widget) => widget is NebaTextField && widget.semanticLabel == 'Search orders',
        ),
        matching: find.byType(EditableText),
      );
      expect(find.text('#10481'), findsOneWidget);
      await _type(tester, search, 'ada');
      expect(find.text('#10482'), findsOneWidget);
      expect(find.text('#10481'), findsNothing);
      await capture(tester, '$theme/dashboard-2-search');
      await _type(tester, search, '');
      expect(find.text('#10481'), findsOneWidget);

      // The channel list narrows it the same way. Its options are built
      // under the select, through an overlay portal, so a name inside the
      // select is the trigger while it is closed and an option while it is
      // open; the table's own cells are never inside it.
      Finder inChannel(String label) {
        return find.descendant(of: find.byType(NebaSelect<String>), matching: find.text(label));
      }

      await _press(tester, inChannel('All channels'));
      await capture(tester, '$theme/dashboard-3-channel');
      await _press(tester, inChannel('Marketplaces'));
      expect(find.text('#10481'), findsOneWidget);
      expect(find.text('#10482'), findsNothing);
      await _press(tester, inChannel('Marketplaces'));
      await _press(tester, inChannel('All channels'));
      expect(find.text('#10482'), findsOneWidget);

      // A ticked row brings its actions; cancelling asks first.
      Finder tick(String reference) {
        return find.byWidgetPredicate(
          (Widget widget) => widget is NebaCheckbox && widget.semanticLabel == 'Select $reference',
        );
      }

      await _press(tester, tick('#10481'));
      expect(find.text('1 selected'), findsOneWidget);

      await _press(tester, find.text('Cancel orders'));
      expect(find.text('Cancel 1 order?'), findsOneWidget);
      await capture(tester, '$theme/dashboard-4-dialog');
      await _press(tester, find.text('Keep them'));
      expect(find.text('Cancel 1 order?'), findsNothing);
      expect(find.text('1 selected'), findsOneWidget);

      await _press(tester, find.text('Cancel orders'));
      await _press(tester, find.text('Cancel orders').last);
      expect(find.text('Cancel 1 order?'), findsNothing);
      expect(find.text('1 selected'), findsNothing);

      // Fulfilling says so in a toast.
      await _press(tester, tick('#10482'));
      await _press(tester, tick('#10480'));
      expect(find.text('2 selected'), findsOneWidget);
      await _press(tester, find.text('Fulfil'));
      expect(find.text('Marked as fulfilled'), findsOneWidget);
      expect(find.text('2 orders'), findsOneWidget);
      expect(find.text('2 selected'), findsNothing);
      await capture(tester, '$theme/dashboard-5-toast');

      // The tabs over the table.
      await _press(tester, find.text('Fulfilled'));
      expect(find.text('Nothing fulfilled in this range yet.'), findsOneWidget);

      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });

    testWidgets('signs up through the three steps of the sign-up screen ($theme)', (
      WidgetTester tester,
    ) async {
      await tester.pumpWidget(ShowcaseApp(colorScheme: scheme, demo: 'concepts/signup'));
      await tester.pump(const Duration(seconds: 1));

      Finder field(String label) {
        return find.descendant(
          of: find.ancestor(of: find.text(label), matching: find.byType(NebaTextField)).first,
          matching: find.byType(EditableText),
        );
      }

      // Who you are: Continue stays off until all three are right.
      await _type(tester, field('Full name'), 'Ada Bell');
      await _type(tester, field('Work email'), 'ada@example.com');
      await _type(tester, field('Password'), 'Correct-horse-9');
      await capture(tester, '$theme/signup-1-account');
      await _press(tester, find.text('Continue').last);
      expect(find.text('Step 2 of 3 · Workspace'), findsOneWidget);

      // What you are making.
      await _type(tester, field('Workspace URL'), 'Northwind');
      expect(find.text('northwind'), findsOneWidget, reason: 'the address is written lowercase');
      await capture(tester, '$theme/signup-2-workspace');
      await _press(tester, find.text('Continue').last);
      expect(find.text('Step 3 of 3 · Verify'), findsOneWidget);

      // Proving the address, and agreeing to the terms.
      await _type(
        tester,
        find.descendant(of: find.byType(NebaOtpField), matching: find.byType(EditableText)),
        '123456',
      );
      await _press(
        tester,
        find.text('I agree to the terms of service and the privacy notice').last,
      );
      await capture(tester, '$theme/signup-3-verify');
      await _press(tester, find.text('Create workspace').last);
      await tester.pump(const Duration(seconds: 1));

      expect(find.text('Workspace ready'), findsOneWidget);
      expect(find.text("You're in"), findsOneWidget);
      await capture(tester, '$theme/signup-4-done');

      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox());
    });
  }
}

/// Scrolls [target] to the middle of every scroll view it is in.
///
/// `ensureVisible`'s default puts it at the top of each, and the dashboard
/// nests a table's scroll view under a pinned bar inside the list: the outer
/// list then scrolls the target past the top of the screen.
Future<void> _reveal(WidgetTester tester, Finder target) async {
  await Scrollable.ensureVisible(tester.element(target), alignment: 0.5);
  await tester.pump();
}

/// Scrolls [target] into view, presses it and lets what it starts settle.
Future<void> _press(WidgetTester tester, Finder target) async {
  await _reveal(tester, target);
  await tester.tap(target);
  // A popup is opened from a post-frame callback, so it is built a frame
  // after the press, and then given the time it fades in over.
  await tester.pump();
  await tester.pump();
  await tester.pump(const Duration(milliseconds: 400));
}

/// Scrolls [field] into view and replaces what it holds with [text].
Future<void> _type(WidgetTester tester, Finder field, String text) async {
  await _reveal(tester, field);
  await tester.enterText(field, text);
  await tester.pump();
}
