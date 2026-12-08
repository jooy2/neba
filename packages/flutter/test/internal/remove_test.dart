import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/remove.dart';

import '../support/host.dart';

void main() {
  // Each × rested at seven tenths of its ink and came up under the pointer,
  // a state carried in opacity. It is drawn whole now, with a wash of its ink
  // behind it under the pointer.
  group('a small ×', () {
    Color washOf(WidgetTester tester, Finder button) {
      final AnimatedContainer box = tester.widget<AnimatedContainer>(
        find.descendant(of: button, matching: find.byType(AnimatedContainer)),
      );

      return (box.decoration! as BoxDecoration).color!;
    }

    for (final (String name, Widget widget, String label) in <(String, Widget, String)>[
      ('a chip', NebaChip(onDelete: () {}, child: const Text('Design')), 'Remove Design'),
      ('an alert', NebaAlert(title: const Text('Saved'), onClose: () {}), 'Dismiss'),
    ]) {
      testWidgets('on $name is whole at rest and washed under the pointer', (
        WidgetTester tester,
      ) async {
        await tester.pumpWidget(host(Center(child: widget)));

        final Finder button = find.bySemanticsLabel(label);

        expect(button, findsOneWidget);
        expect(
          find.descendant(of: find.byType(NebaCloseGlyph), matching: find.byType(Opacity)),
          findsNothing,
        );
        expect(washOf(tester, find.byType(NebaCloseGlyph)).a, 0);

        final TestGesture mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
        await mouse.addPointer(location: tester.getCenter(find.byType(NebaCloseGlyph)));
        await tester.pumpAndSettle();

        expect(washOf(tester, find.byType(NebaCloseGlyph)).a, greaterThan(0));
        await mouse.removePointer();
      });
    }
  });
}
