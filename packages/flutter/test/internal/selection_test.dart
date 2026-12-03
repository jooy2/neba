// The handles and the toolbar a field's EditableText takes from
// `nebaSelectionOf`, where an overlay is above it to draw them in.

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/selection.dart';

import '../support/host.dart';

void main() {
  Future<void> pump(WidgetTester tester, Widget field, {bool overlay = true}) {
    return tester.pumpWidget(
      host(overlay ? Overlay.wrap(child: Center(child: field)) : Center(child: field)),
    );
  }

  EditableText editable(WidgetTester tester) => tester.widget(find.byType(EditableText));

  Finder handles() {
    return find.byWidgetPredicate(
      (Widget widget) =>
          widget is CustomPaint && widget.painter.runtimeType.toString() == '_HandlePainter',
    );
  }

  testWidgets('hands a field handles and a toolbar only where an overlay is above it', (
    WidgetTester tester,
  ) async {
    await pump(tester, const NebaTextField(semanticLabel: 'Name'), overlay: false);
    expect(editable(tester).selectionControls, isNull);
    expect(editable(tester).contextMenuBuilder, isNull);

    await pump(tester, const NebaTextField(semanticLabel: 'Name'));
    expect(editable(tester).selectionControls, isA<NebaSelectionHandles>());
    expect(editable(tester).contextMenuBuilder, isNotNull);
  });

  testWidgets('hands an editable the same toolbar on every build, so a rebuild keeps it', (
    WidgetTester tester,
  ) async {
    await pump(tester, const NebaTextField(semanticLabel: 'Name'));
    final EditableTextContextMenuBuilder? first = editable(tester).contextMenuBuilder;

    await pump(tester, const NebaTextField(semanticLabel: 'Name', placeholder: 'Ada'));

    expect(identical(editable(tester).contextMenuBuilder, first), isTrue);
    expect(
      editable(tester).selectionControls,
      NebaSelectionHandles(NebaTokens.light().roles(NebaColor.primary).accent),
    );
  });

  testWidgets('leaves a code field\'s hidden editable without handles', (
    WidgetTester tester,
  ) async {
    await pump(tester, const NebaOtpField(semanticLabel: 'Code'));

    expect(editable(tester).selectionControls, isNull);
  });

  testWidgets('selects a word under a long press on a touch screen, with handles and a toolbar', (
    WidgetTester tester,
  ) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);

    final TextEditingController controller = TextEditingController(text: 'hello world');
    addTearDown(controller.dispose);

    await pump(tester, NebaTextField(semanticLabel: 'Name', controller: controller));
    // On the first word, a few pixels in.
    final Rect text = tester.getRect(find.byType(EditableText));
    await tester.longPressAt(Offset(text.left + 6, text.center.dy));
    await tester.pumpAndSettle();

    expect(controller.selection, const TextSelection(baseOffset: 0, extentOffset: 5));
    expect(handles(), findsNWidgets(2));
    expect(find.byType(NebaTextToolbar), findsOneWidget);
    expect(find.text('Copy'), findsOneWidget);
    // Above the selection, where there is room for it.
    expect(
      tester.getRect(find.text('Copy')).bottom,
      lessThan(tester.getRect(find.byType(EditableText)).top),
    );

    await tester.tap(find.text('Select all'));
    await tester.pumpAndSettle();

    expect(controller.selection, const TextSelection(baseOffset: 0, extentOffset: 11));

    debugDefaultTargetPlatformOverride = null;
  });

  testWidgets('opens the menu on a secondary press on a desktop', (WidgetTester tester) async {
    debugDefaultTargetPlatformOverride = TargetPlatform.macOS;
    addTearDown(() => debugDefaultTargetPlatformOverride = null);

    final TextEditingController controller = TextEditingController(text: 'hello world');
    addTearDown(controller.dispose);

    await pump(tester, NebaTextField(semanticLabel: 'Name', controller: controller));
    await tester.tap(find.byType(EditableText), buttons: kSecondaryButton);
    await tester.pumpAndSettle();

    expect(find.byType(NebaTextToolbar), findsOneWidget);
    expect(handles(), findsNothing);

    // Escape puts it away, as a menu goes.
    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(find.byType(NebaTextToolbar), findsNothing);

    debugDefaultTargetPlatformOverride = null;
  });

  testWidgets('names each word on the toolbar as a button', (WidgetTester tester) async {
    final SemanticsHandle semantics = tester.ensureSemantics();

    await tester.pumpWidget(
      host(
        NebaTextToolbar(
          anchors: const TextSelectionToolbarAnchors(primaryAnchor: Offset(200, 200)),
          items: <ContextMenuButtonItem>[
            ContextMenuButtonItem(onPressed: () {}, type: ContextMenuButtonType.copy),
            ContextMenuButtonItem(onPressed: () {}, type: ContextMenuButtonType.selectAll),
          ],
          roles: NebaTokens.light().roles(NebaColor.primary),
        ),
      ),
    );

    final SemanticsData copy = tester
        .getSemantics(find.bySemanticsLabel('Copy'))
        .getSemanticsData();
    expect(copy.flagsCollection.isButton, isTrue);
    expect(copy.hasAction(SemanticsAction.tap), isTrue);
    expect(find.text('Select all'), findsOneWidget);

    semantics.dispose();
  });
}
