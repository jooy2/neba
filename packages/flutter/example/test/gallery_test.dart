// That every demo builds, in both themes and on the narrowest phone, 320
// pixels wide, without an exception or an overflow, and with semantics on at
// that width, where a role the semantics tree refuses (two unnamed landmarks
// of one kind, say) throws; and that the keyboard alone reaches everything in
// it a pointer can press.

import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/glyphs.dart';
import 'package:neba_example/demos/registry.dart';
import 'package:neba_example/main.dart';

/// The demos wider than 320 pixels by what they show rather than by a row
/// that does not give way, and why.
const Map<String, String> _widerThanAPhone = <String, String>{
  // Seven cells at `lg` are 308 pixels before the sheet's padding, as they
  // are in the React package: a calendar is as wide as its size says.
  'calendar/marks': 'a calendar at lg',
  // `Mod+Alt+Shift+Delete` written out in words, as it is everywhere but on a
  // Mac: 350 pixels of key caps in Roboto Mono.
  'shortcut/keys': 'a combination wider than a phone',
};

void main() {
  // The face the gallery draws in, so a phone's width is measured in the
  // letters a phone shows rather than in the test font's squares, which are
  // nearly twice as wide.
  setUpAll(() async {
    final FontLoader inter = FontLoader(galleryFont);

    for (final String face in <String>['Regular', 'SemiBold']) {
      inter.addFont(File('assets/fonts/Inter-$face.ttf').readAsBytes().then(ByteData.sublistView));
    }

    await inter.load();

    final FontLoader mono = FontLoader('Roboto Mono');

    for (final String face in <String>['Regular', 'SemiBold']) {
      mono.addFont(
        File('assets/fonts/RobotoMono-$face.ttf').readAsBytes().then(ByteData.sublistView),
      );
    }

    await mono.load();
  });

  for (final MapEntry<String, Widget Function()> demo in demos.entries) {
    for (final NebaColorScheme scheme in <NebaColorScheme>[
      NebaColorScheme.light,
      NebaColorScheme.dark,
    ]) {
      testWidgets('${demo.key} builds in the ${scheme.name} theme', (WidgetTester tester) async {
        await tester.pumpWidget(
          GalleryApp(query: <String, String>{'demo': demo.key, 'theme': scheme.name}),
        );
        // A second of frames rather than a settle: a busy button's ring turns
        // for as long as it is on screen, so some demos never settle.
        await tester.pump(const Duration(seconds: 1));

        expect(tester.takeException(), isNull);

        // Gone, so nothing is left running when the test ends.
        await tester.pumpWidget(const SizedBox());
      });
    }
  }

  // And once right to left, where a widget that places something by left and
  // right rather than by start and end is laid out against the wrong edge, and
  // one that does its own arithmetic along a row may overflow or throw; with
  // semantics on, where everything a reader can press has to say what it is.
  for (final MapEntry<String, Widget Function()> demo in demos.entries) {
    testWidgets('${demo.key} builds right to left, with a name on everything pressable', (
      WidgetTester tester,
    ) async {
      final SemanticsHandle semantics = tester.ensureSemantics();

      await tester.pumpWidget(GalleryApp(query: <String, String>{'demo': demo.key, 'dir': 'rtl'}));
      await tester.pump(const Duration(seconds: 1));

      expect(tester.takeException(), isNull);
      await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));

      await tester.pumpWidget(const SizedBox());
      semantics.dispose();
    });
  }

  // And once with the platform asking for less motion. What is still asking
  // for frames once every entrance has had its time is one of the indicators
  // the design language keeps moving, slowed, because one that held still
  // would say nothing is happening: a turning ring, a progress bar or circle
  // with no value, a skeleton, or a bubble's typing dots.
  final Finder indicators = find.byWidgetPredicate(
    (Widget widget) =>
        widget is NebaSpinner ||
        widget is NebaSkeleton ||
        widget is NebaProgressLinear ||
        widget is NebaProgressCircular ||
        widget is NebaProgressBox ||
        (widget is NebaChatBubble && widget.typing),
  );

  for (final MapEntry<String, Widget Function()> demo in demos.entries) {
    testWidgets('${demo.key} holds still under reduced motion', (WidgetTester tester) async {
      tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(
        disableAnimations: true,
      );
      addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);

      await tester.pumpWidget(GalleryApp(query: <String, String>{'demo': demo.key}));
      await tester.pump(const Duration(seconds: 4));
      await tester.pump(const Duration(milliseconds: 16));

      if (SchedulerBinding.instance.transientCallbackCount > 0) {
        expect(indicators, findsWidgets);
      }

      await tester.pumpWidget(const SizedBox());
    });
  }

  // And once at the narrowest phone's width, where a row that does not give
  // way overflows.
  for (final MapEntry<String, Widget Function()> demo in demos.entries) {
    testWidgets('${demo.key} fits a phone', skip: _widerThanAPhone.containsKey(demo.key), (
      WidgetTester tester,
    ) async {
      tester.view.physicalSize = const Size(320, 568);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final SemanticsHandle semantics = tester.ensureSemantics();

      await tester.pumpWidget(GalleryApp(query: <String, String>{'demo': demo.key}));
      await tester.pump(const Duration(seconds: 1));

      expect(tester.takeException(), isNull);

      await tester.pumpWidget(const SizedBox());
      semantics.dispose();
    });
  }

  // And once by the keyboard alone, the way a reader tabs into a preview on
  // the site: everything a pointer can press is reached by Tab, or is one
  // member of a set the arrow keys move through, such as a radio group, a tab
  // bar or a grid of days, whose other members leave the Tab order on purpose.
  for (final MapEntry<String, Widget Function()> demo in demos.entries) {
    testWidgets('${demo.key} reaches everything pressable from the keyboard', (
      WidgetTester tester,
    ) async {
      // Tall enough for the longest demo: what is past the window's edge is
      // off the semantics tree.
      tester.view.physicalSize = const Size(1280, 8000);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      final SemanticsHandle semantics = tester.ensureSemantics();

      await tester.pumpWidget(GalleryApp(query: <String, String>{'demo': demo.key}));
      await tester.pump(const Duration(seconds: 1));

      final _Reach reach = _Reach(tester);

      // A focus change lands in a microtask, and the semantics follow a frame
      // after it.
      Future<void> settle() async {
        await tester.pump();
        await tester.pump();
      }

      // The browser hands the focus to the page's first stop as Tab enters
      // the frame.
      tester.binding.platformDispatcher.onViewFocusChange?.call(
        ui.ViewFocusEvent(
          viewId: tester.view.viewId,
          state: ui.ViewFocusState.focused,
          direction: ui.ViewFocusDirection.forward,
        ),
      );
      await settle();

      final FocusNode? first = FocusManager.instance.primaryFocus;
      reach.markFocused();

      for (int stop = 0; first != null && stop < 400; stop++) {
        final FocusNode? before = FocusManager.instance.primaryFocus;

        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await settle();

        final FocusNode? after = FocusManager.instance.primaryFocus;

        // Back at the first stop, which is where a demo with one stop, or
        // none, is after every Tab.
        if (after == null || identical(after, first)) {
          break;
        }

        expect(identical(after, before), isFalse, reason: 'Tab left the focus on $before: a trap');
        reach.markFocused();
      }

      // The members of a set the arrow keys move through.
      for (final FocusNode node in FocusManager.instance.rootScope.descendants.toList()) {
        if (node.skipTraversal && node.canRequestFocus && node.context?.mounted == true) {
          node.requestFocus();
          await settle();
          reach.markFocused();
        }
      }

      expect(reach.missed(), isEmpty);

      await tester.pumpWidget(const SizedBox());
      semantics.dispose();
    });
  }

  testWidgets('lists every demo without a query', (WidgetTester tester) async {
    await tester.pumpWidget(const GalleryApp());
    await tester.pumpAndSettle();

    expect(find.text(demos.keys.first), findsOneWidget);
  });
}

/// What the keyboard reached in a demo, read off the semantics tree, against
/// everything in it a pointer can press.
class _Reach {
  _Reach(this.tester) {
    _visit(_root, (SemanticsNode node) {
      final SemanticsData data = node.getSemanticsData();

      if (data.hasAction(SemanticsAction.tap) &&
          !data.flagsCollection.isHidden &&
          !node.isInvisible &&
          data.flagsCollection.isEnabled != ui.Tristate.isFalse) {
        _pressable[node.id] = data;

        // A radio's group, which the keys reach through any one of its
        // members, as a radio group and a rating hold one stop between them.
        if (data.flagsCollection.isInMutuallyExclusiveGroup) {
          SemanticsNode? group = node.parent;

          while (group != null && group.getSemanticsData().role != SemanticsRole.radioGroup) {
            group = group.parent;
          }

          final Set<int> members = <int>{};
          _visit(group ?? node.parent ?? node, (SemanticsNode member) => members.add(member.id));
          _groups[node.id] = members;
        }
      }
    });
  }

  final WidgetTester tester;
  final Map<int, SemanticsData> _pressable = <int, SemanticsData>{};
  final Map<int, Set<int>> _groups = <int, Set<int>>{};
  final Set<int> _reached = <int>{};
  final Set<String> _reachedLabels = <String>{};

  SemanticsNode get _root =>
      RendererBinding.instance.renderViews.first.owner!.semanticsOwner!.rootSemanticsNode!;

  static void _visit(SemanticsNode node, void Function(SemanticsNode node) visit) {
    visit(node);
    node.visitChildren((SemanticsNode child) {
      _visit(child, visit);

      return true;
    });
  }

  /// Marks the node that holds the focus now and everything inside it.
  void markFocused() {
    _visit(_root, (SemanticsNode node) {
      if (node.getSemanticsData().flagsCollection.isFocused == ui.Tristate.isTrue) {
        _visit(node, (SemanticsNode inside) {
          _reached.add(inside.id);
          _reachedLabels.add(inside.getSemanticsData().label);
        });
      }
    });
  }

  /// What a pointer can press and the keyboard never reached, by name.
  ///
  /// A radio counts when any member of its group was reached. A press with no
  /// focus of its own is a field's label, which focuses its field, and counts
  /// when a reached control carries its words. A node that was built again
  /// while the keys moved is matched by its name.
  List<String> missed() {
    final Set<int> current = <int>{};
    _visit(_root, (SemanticsNode node) => current.add(node.id));

    bool reached(int id, SemanticsData data) {
      return _reached.contains(id) ||
          (_groups[id]?.any(_reached.contains) ?? false) ||
          (data.flagsCollection.isFocused == ui.Tristate.none &&
              _reachedLabels.any((String label) => label.contains(data.label))) ||
          (!current.contains(id) && _reachedLabels.contains(data.label));
    }

    return <String>[
      for (final MapEntry<int, SemanticsData> entry in _pressable.entries)
        if (!reached(entry.key, entry.value)) '"${entry.value.label}"',
    ];
  }
}
