import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/surface.dart';

import '../../support/host.dart';

void main() {
  Widget slide(String name, {double height = 120}) {
    return SizedBox(
      height: height,
      child: Center(child: Text(name)),
    );
  }

  Future<void> pump(WidgetTester tester, Widget carousel) async {
    await tester.pumpWidget(host(Center(child: SizedBox(width: 400, child: carousel))));
    await tester.pumpAndSettle();
  }

  /// Whether [name]'s slide is the one in the frame.
  bool showing(WidgetTester tester, String name) {
    final Rect frame = tester.getRect(find.byType(NebaCarousel));
    final Offset center = tester.getCenter(find.text(name));

    return center.dx > frame.left && center.dx < frame.right;
  }

  testWidgets('is as tall as its tallest slide and shows the first', (WidgetTester tester) async {
    await pump(
      tester,
      NebaCarousel(
        arrows: false,
        indicators: false,
        children: <Widget>[slide('A', height: 80), slide('B', height: 140)],
      ),
    );

    expect(tester.getSize(find.byType(NebaSheet)).height, closeTo(142, 0.5));
    expect(showing(tester, 'A'), isTrue);
    expect(showing(tester, 'B'), isFalse);
  });

  testWidgets('steps on and back with the arrows, and loops at the ends', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    await tester.tap(find.bySemanticsLabel('Next slide'));
    await tester.pumpAndSettle();
    expect(showing(tester, 'B'), isTrue);

    await tester.tap(find.bySemanticsLabel('Previous slide'));
    await tester.pumpAndSettle();
    await tester.tap(find.bySemanticsLabel('Previous slide'));
    await tester.pumpAndSettle();
    expect(showing(tester, 'C'), isTrue);
    expect(shown, <int>[1, 0, 2]);
  });

  testWidgets('holds at the ends without loop, its arrows disabled there', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        loop: false,
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B')],
      ),
    );

    final NebaIconButton back = tester.widget<NebaIconButton>(
      find.byWidgetPredicate((Widget w) => w is NebaIconButton && w.label == 'Previous slide'),
    );
    expect(back.disabled, isTrue);
    expect(back.focusableWhenDisabled, isTrue);
  });

  testWidgets('goes to a slide by its dot and by a swipe', (WidgetTester tester) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        arrows: false,
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    await tester.tap(find.bySemanticsLabel('Slide 3 of 3'));
    await tester.pumpAndSettle();
    expect(showing(tester, 'C'), isTrue);

    await tester.fling(find.text('C'), const Offset(300, 0), 1000);
    await tester.pumpAndSettle();
    expect(showing(tester, 'B'), isTrue);
    expect(shown, <int>[2, 1]);
  });

  testWidgets('goes back after a swipe its owner does not take', (WidgetTester tester) async {
    final List<int> asked = <int>[];

    await pump(
      tester,
      NebaCarousel(
        value: 0,
        arrows: false,
        onValueChange: asked.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    await tester.fling(find.text('A'), const Offset(-300, 0), 1000);
    await tester.pumpAndSettle();

    expect(asked, <int>[1]);
    expect(showing(tester, 'A'), isTrue);
  });

  testWidgets('follows the value it is given', (WidgetTester tester) async {
    Widget carousel(int value) => NebaCarousel(
      value: value,
      arrows: false,
      indicators: false,
      children: <Widget>[slide('A'), slide('B'), slide('C')],
    );

    await pump(tester, carousel(0));
    await pump(tester, carousel(2));

    expect(showing(tester, 'C'), isTrue);
  });

  testWidgets('steps with the arrow keys when its strip holds the focus', (
    WidgetTester tester,
  ) async {
    await pump(tester, NebaCarousel(arrows: false, children: <Widget>[slide('A'), slide('B')]));

    Focus.of(tester.element(find.text('A'))).requestFocus();
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
    await tester.pumpAndSettle();

    expect(showing(tester, 'B'), isTrue);
  });

  testWidgets('turns on its own, holds under the pointer, and stops on its button', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        autoPlay: true,
        interval: const Duration(seconds: 1),
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(shown, <int>[1]);

    await tester.tap(find.bySemanticsLabel('Pause slide show'));
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(shown, <int>[1]);
    expect(find.bySemanticsLabel('Play slide show'), findsOneWidget);
  });

  testWidgets('keeps turning under a parent that rebuilds more often than the interval', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];
    late StateSetter rebuild;

    await pump(
      tester,
      StatefulBuilder(
        builder: (BuildContext context, StateSetter setState) {
          rebuild = setState;
          return NebaCarousel(
            autoPlay: true,
            interval: const Duration(seconds: 1),
            onValueChange: shown.add,
            children: <Widget>[slide('A'), slide('B'), slide('C')],
          );
        },
      ),
    );

    for (int tick = 0; tick < 6; tick += 1) {
      rebuild(() {});
      await tester.pump(const Duration(milliseconds: 300));
    }
    await tester.pumpAndSettle();

    expect(shown, isNotEmpty);

    await tester.tap(find.bySemanticsLabel('Pause slide show'));
    await tester.pumpAndSettle();
  });

  testWidgets('neither turns nor offers a control for a reader who asked for less motion', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await tester.pumpWidget(
      host(
        Center(
          child: SizedBox(
            width: 400,
            child: NebaCarousel(
              autoPlay: true,
              interval: const Duration(seconds: 1),
              onValueChange: shown.add,
              children: <Widget>[slide('A'), slide('B'), slide('C')],
            ),
          ),
        ),
        disableAnimations: true,
      ),
    );
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();

    expect(shown, isEmpty);
    expect(find.bySemanticsLabel('Pause slide show'), findsNothing);
    expect(find.bySemanticsLabel('Play slide show'), findsNothing);
  });

  testWidgets('holds while the focus is inside it, and turns again once it leaves', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        autoPlay: true,
        interval: const Duration(seconds: 1),
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    final FocusNode strip = Focus.of(tester.element(find.text('A')));

    strip.requestFocus();
    await tester.pump();
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(shown, isEmpty);

    strip.unfocus();
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(shown, <int>[1]);

    await tester.tap(find.bySemanticsLabel('Pause slide show'));
    await tester.pumpAndSettle();
  });

  testWidgets('holds while the app is in the background, and turns again on its return', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];

    await pump(
      tester,
      NebaCarousel(
        autoPlay: true,
        interval: const Duration(seconds: 1),
        onValueChange: shown.add,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.hidden);
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(shown, isEmpty);

    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.inactive);
    tester.binding.handleAppLifecycleStateChanged(AppLifecycleState.resumed);
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(shown, <int>[1]);

    await tester.tap(find.bySemanticsLabel('Pause slide show'));
    await tester.pumpAndSettle();
  });

  testWidgets('starts on its defaultValue', (WidgetTester tester) async {
    await pump(
      tester,
      NebaCarousel(
        defaultValue: 2,
        arrows: false,
        indicators: false,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
    );

    expect(showing(tester, 'C'), isTrue);
    expect(showing(tester, 'A'), isFalse);
  });

  testWidgets('shows its value from the first frame', (WidgetTester tester) async {
    for (final NebaCarousel carousel in <NebaCarousel>[
      NebaCarousel(
        key: const Key('uncontrolled'),
        defaultValue: 2,
        arrows: false,
        indicators: false,
        children: <Widget>[slide('A'), slide('B'), slide('C')],
      ),
      NebaCarousel(
        key: const Key('controlled'),
        value: 1,
        onValueChange: (int _) {},
        arrows: false,
        indicators: false,
        children: <Widget>[slide('D'), slide('E'), slide('F')],
      ),
    ]) {
      final String expected = carousel.value == null ? 'C' : 'E';
      bool? drawn;

      // Read as the first frame was drawn, before any callback of the
      // carousel's own runs after it: slide 0 was drawn first, and the strip
      // jumped to the slide in a callback after the frame.
      tester.binding.addPostFrameCallback((Duration _) => drawn = showing(tester, expected));
      await tester.pumpWidget(host(Center(child: SizedBox(width: 400, child: carousel))));

      expect(drawn, isTrue, reason: expected);
    }
  });

  testWidgets('holds while it is scrolled out of sight, and turns again in it', (
    WidgetTester tester,
  ) async {
    final List<int> shown = <int>[];
    final ScrollController page = ScrollController();
    addTearDown(page.dispose);

    await tester.pumpWidget(
      host(
        // Not a ListView, which would drop the carousel once it is far
        // enough out of sight and build a new one on the way back.
        SingleChildScrollView(
          controller: page,
          child: Column(
            children: <Widget>[
              Center(
                child: SizedBox(
                  width: 400,
                  child: NebaCarousel(
                    autoPlay: true,
                    interval: const Duration(seconds: 1),
                    onValueChange: shown.add,
                    children: <Widget>[slide('A'), slide('B'), slide('C')],
                  ),
                ),
              ),
              const SizedBox(height: 2000),
            ],
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    page.jumpTo(1200);
    await tester.pump();
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();

    expect(shown, isEmpty);

    page.jumpTo(0);
    await tester.pump();
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();

    expect(shown, <int>[1]);
  });

  testWidgets('is a named region of named slides that says which one shows', (
    WidgetTester tester,
  ) async {
    final SemanticsHandle semantics = tester.ensureSemantics();

    await pump(
      tester,
      NebaCarousel(
        semanticLabel: 'Highlights',
        arrows: false,
        indicators: false,
        children: <Widget>[slide('A'), slide('B')],
      ),
    );

    expect(find.bySemanticsLabel('Highlights'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp(r'^Slide 1 of 2')), findsWidgets);

    semantics.dispose();
  });
}
