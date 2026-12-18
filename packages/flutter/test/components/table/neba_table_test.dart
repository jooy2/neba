import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';

import '../../support/host.dart';

typedef _Record = Map<String, Object?>;

const List<NebaTableColumn<_Record>> _columns = <NebaTableColumn<_Record>>[
  NebaTableColumn<_Record>(key: 'name', label: Text('Name')),
  NebaTableColumn<_Record>(key: 'role'),
  NebaTableColumn<_Record>(key: 'commits', align: NebaAlign.end, width: 80),
];

const List<_Record> _rows = <_Record>[
  <String, Object?>{'name': 'Nadia', 'role': 'Maintainer', 'commits': 214},
  <String, Object?>{'name': 'Theo', 'role': 'Reviewer', 'commits': 37},
  <String, Object?>{'name': 'Anya', 'role': 'Contributor', 'commits': 9},
];

void main() {
  Future<void> pump(WidgetTester tester, Widget table) {
    return tester.pumpWidget(host(Center(child: SizedBox(width: 500, child: table))));
  }

  NebaTokens tokensOf(WidgetTester tester) =>
      NebaTheme.of(tester.element(find.byType(Table).first));

  /// The decoration of the [row]th row of the first table.
  BoxDecoration rowOf(WidgetTester tester, int row) {
    return tester.widget<Table>(find.byType(Table).first).children[row].decoration!
        as BoxDecoration;
  }

  group('wider than its room', () {
    const List<NebaTableColumn<_Record>> wide = <NebaTableColumn<_Record>>[
      NebaTableColumn<_Record>(key: 'name', width: 300),
      NebaTableColumn<_Record>(key: 'role', width: 300),
      NebaTableColumn<_Record>(key: 'commits', width: 300),
    ];

    ScrollPosition sideways(WidgetTester tester) {
      return tester
          .state<ScrollableState>(
            find.byWidgetPredicate(
              (Widget widget) =>
                  widget is Scrollable && widget.axisDirection == AxisDirection.right,
            ),
          )
          .position;
    }

    // It squeezed its columns into the room instead, and cut their text off.
    testWidgets('scrolls sideways to its last column', (WidgetTester tester) async {
      await pump(tester, NebaTable<_Record>(headers: wide, items: _rows));

      expect(tester.getSize(find.byType(Table)).width, 900);
      expect(sideways(tester).maxScrollExtent, greaterThan(0));

      await tester.drag(find.text('Nadia'), const Offset(-600, 0));
      await tester.pumpAndSettle();

      final Rect frame = tester.getRect(find.byType(NebaTable<_Record>));

      expect(tester.getRect(find.text('214')).right, lessThanOrEqualTo(frame.right));
    });

    testWidgets('scrolls a sticky header with its rows', (WidgetTester tester) async {
      await pump(
        tester,
        NebaTable<_Record>(headers: wide, items: _rows, stickyHeader: true, maxHeight: 200),
      );

      expect(sideways(tester).maxScrollExtent, greaterThan(0));

      final double before = tester.getRect(find.text('commits')).left;

      await tester.drag(find.text('Nadia'), const Offset(-200, 0));
      await tester.pumpAndSettle();

      final double moved = before - tester.getRect(find.text('commits')).left;

      expect(moved, greaterThan(0));
      expect(before - tester.getRect(find.text('214')).left, moved);
    });

    testWidgets('still fills a room wider than its columns', (WidgetTester tester) async {
      await pump(tester, NebaTable<_Record>(headers: _columns, items: _rows));

      expect(tester.getSize(find.byType(Table)).width, sideways(tester).viewportDimension);
      expect(sideways(tester).maxScrollExtent, 0);
      expect(sideways(tester).viewportDimension, greaterThan(490));
    });

    testWidgets('fills the room when it is empty', (WidgetTester tester) async {
      await pump(tester, NebaTable<_Record>(headers: _columns, items: const <_Record>[]));

      expect(tester.getSize(find.byType(Table)).width, sideways(tester).viewportDimension);
      expect(sideways(tester).viewportDimension, greaterThan(490));
    });

    // The room was read through a `LayoutBuilder`, which cannot answer an
    // intrinsic query, so the table asserted inside an `IntrinsicWidth`.
    testWidgets('takes its own width inside an intrinsic-width parent', (
      WidgetTester tester,
    ) async {
      await tester.pumpWidget(
        host(
          Center(
            child: IntrinsicWidth(
              child: NebaTable<_Record>(headers: _columns, items: _rows),
            ),
          ),
        ),
      );

      final double natural = tester.getSize(find.byType(Table)).width;

      expect(natural, lessThan(490));
      expect(natural, sideways(tester).viewportDimension);
      expect(sideways(tester).maxScrollExtent, 0);
    });

    testWidgets('still scrolls inside an intrinsic-width parent with less room than it needs', (
      WidgetTester tester,
    ) async {
      for (final List<_Record> items in <List<_Record>>[_rows, const <_Record>[]]) {
        await tester.pumpWidget(
          host(
            Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 500),
                child: IntrinsicWidth(
                  child: NebaTable<_Record>(
                    headers: wide,
                    items: items,
                    stickyHeader: true,
                    maxHeight: 200,
                  ),
                ),
              ),
            ),
          ),
        );

        expect(sideways(tester).viewportDimension, lessThanOrEqualTo(500));
        expect(sideways(tester).maxScrollExtent, greaterThan(0));
      }
    });

    testWidgets('follows its room when the room changes', (WidgetTester tester) async {
      Future<void> pumpAt(double width) {
        return tester.pumpWidget(
          host(
            Center(
              child: SizedBox(
                width: width,
                child: NebaTable<_Record>(headers: _columns, items: _rows),
              ),
            ),
          ),
        );
      }

      await pumpAt(500);
      expect(tester.getSize(find.byType(Table)).width, sideways(tester).viewportDimension);

      await pumpAt(700);
      expect(tester.getSize(find.byType(Table)).width, sideways(tester).viewportDimension);
      expect(sideways(tester).viewportDimension, greaterThan(690));
    });

    // Asked at the room's width, a table wider than its room was measured
    // squeezed into it, its text wrapped, and came out taller than it is.
    testWidgets('answers an intrinsic height at the width it is laid out at', (
      WidgetTester tester,
    ) async {
      const List<_Record> long = <_Record>[
        <String, Object?>{
          'name': 'Nadia',
          'role': 'Maintainer of the release pipeline, the documentation site and the gallery',
          'commits': 214,
        },
      ];

      Future<double> heightOf({required bool intrinsic}) async {
        final Widget table = NebaTable<_Record>(headers: _columns, items: long);

        await tester.pumpWidget(
          host(
            Center(
              child: SizedBox(width: 240, child: intrinsic ? IntrinsicHeight(child: table) : table),
            ),
          ),
        );

        return tester.getSize(find.byType(NebaTable<_Record>)).height;
      }

      final double laidOut = await heightOf(intrinsic: false);

      expect(sideways(tester).maxScrollExtent, greaterThan(0));
      expect(await heightOf(intrinsic: true), laidOut);
    });
  });

  group('wider than its room, by the keyboard', () {
    const List<NebaTableColumn<_Record>> wide = <NebaTableColumn<_Record>>[
      NebaTableColumn<_Record>(key: 'name', width: 300),
      NebaTableColumn<_Record>(key: 'role', width: 300),
      NebaTableColumn<_Record>(key: 'commits', width: 300),
    ];

    ScrollPosition sideways(WidgetTester tester) {
      return tester
          .state<ScrollableState>(
            find.byWidgetPredicate(
              (Widget widget) =>
                  widget is Scrollable && widget.axisDirection == AxisDirection.right,
            ),
          )
          .position;
    }

    FocusNode stopOf(WidgetTester tester) {
      return tester
          .widget<FocusableActionDetector>(find.byType(FocusableActionDetector))
          .focusNode!;
    }

    // Nothing in a table that takes no press takes the focus either, so the
    // columns past the edge were out of reach of the keyboard.
    testWidgets('is a focus stop only while it overflows', (WidgetTester tester) async {
      await pump(tester, NebaTable<_Record>(headers: _columns, items: _rows));
      await tester.pump();
      expect(stopOf(tester).canRequestFocus, isFalse);

      await pump(tester, NebaTable<_Record>(headers: wide, items: _rows));
      await tester.pump();
      expect(stopOf(tester).canRequestFocus, isTrue);
      expect(stopOf(tester).debugLabel, 'NebaTable');
    });

    testWidgets('scrolls with the arrows across, Home and End', (WidgetTester tester) async {
      await pump(tester, NebaTable<_Record>(headers: wide, items: _rows));
      await tester.pump();
      stopOf(tester).requestFocus();
      await tester.pump();

      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, 40);

      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, sideways(tester).maxScrollExtent);

      await tester.sendKeyEvent(LogicalKeyboardKey.home);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, 0);
    });

    // A text field's arrows are answered by the app's shortcuts, above the
    // table, so a table that took them would stop its caret.
    testWidgets('leaves the arrows to a control inside a cell', (WidgetTester tester) async {
      final FocusNode inner = FocusNode(debugLabel: 'inside a cell');
      addTearDown(inner.dispose);

      await pump(
        tester,
        NebaTable<_Record>(
          headers: <NebaTableColumn<_Record>>[
            NebaTableColumn<_Record>(
              key: 'name',
              width: 300,
              builder: (BuildContext context, _Record row, int index) =>
                  Focus(focusNode: index == 0 ? inner : null, child: Text(row['name']! as String)),
            ),
            ...wide.skip(1),
          ],
          items: _rows,
        ),
      );
      await tester.pump();
      inner.requestFocus();
      await tester.pump();

      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, 0);
    });

    // A row is the focus stop instead, and leaves the arrows across alone.
    testWidgets('scrolls from a focused row with the arrows across', (WidgetTester tester) async {
      final List<int> pressed = <int>[];

      await pump(
        tester,
        NebaTable<_Record>(
          headers: wide,
          items: _rows,
          onRowPressed: (_Record row, int index) => pressed.add(index),
        ),
      );
      await tester.pump();
      expect(stopOf(tester).canRequestFocus, isFalse);

      Focus.of(tester.element(find.text('Nadia'))).requestFocus();
      await tester.pump();

      await tester.sendKeyEvent(LogicalKeyboardKey.arrowRight);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, 40);

      await tester.sendKeyEvent(LogicalKeyboardKey.end);
      await tester.pumpAndSettle();
      expect(sideways(tester).pixels, 40);

      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      expect(pressed, <int>[0]);
    });
  });

  testWidgets('reads a cell from a map row by its key, and builds one by its builder', (
    WidgetTester tester,
  ) async {
    await pump(
      tester,
      NebaTable<_Record>(
        headers: <NebaTableColumn<_Record>>[
          ..._columns,
          NebaTableColumn<_Record>(
            key: 'badge',
            builder: (BuildContext context, _Record row, int index) => Text('#$index'),
          ),
        ],
        items: _rows,
      ),
    );

    expect(find.text('Name'), findsOneWidget);
    expect(find.text('role'), findsOneWidget);
    expect(find.text('Nadia'), findsOneWidget);
    expect(find.text('214'), findsOneWidget);
    expect(find.text('#2'), findsOneWidget);
  });

  testWidgets('fixes a column of its own width and lines its cells up by align', (
    WidgetTester tester,
  ) async {
    await pump(tester, const NebaTable<_Record>(headers: _columns, items: _rows));

    final Table table = tester.widget<Table>(find.byType(Table));
    expect(
      table.columnWidths![2],
      isA<FixedColumnWidth>().having((FixedColumnWidth w) => w.value, 'value', 80),
    );
    expect(table.columnWidths![0], isA<IntrinsicColumnWidth>());
    expect(
      tester.getTopRight(find.text('214')).dx,
      greaterThan(tester.getTopRight(find.text('commits')).dx - 1),
    );
  });

  testWidgets('heads the table with a tinted row and rules every row under it', (
    WidgetTester tester,
  ) async {
    await pump(tester, const NebaTable<_Record>(headers: _columns, items: _rows));
    final NebaColorRoles primary = tokensOf(tester).roles(NebaColor.primary);

    expect(rowOf(tester, 0).color, primary.panelPress);
    expect((rowOf(tester, 1).border! as Border).top.color, primary.line);
  });

  testWidgets('tints every other row when striped', (WidgetTester tester) async {
    await pump(tester, const NebaTable<_Record>(headers: _columns, items: _rows, striped: true));

    expect(rowOf(tester, 1).color!.a, 0);
    expect(rowOf(tester, 2).color!.a, greaterThan(0));
  });

  testWidgets('lights the row under the pointer and presses it', (WidgetTester tester) async {
    final List<int> pressed = <int>[];

    await pump(
      tester,
      NebaTable<_Record>(
        headers: _columns,
        items: _rows,
        onRowPressed: (_Record row, int index) => pressed.add(index),
      ),
    );

    final TestGesture mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    addTearDown(mouse.removePointer);
    await mouse.addPointer(location: Offset.zero);
    await mouse.moveTo(tester.getCenter(find.text('Theo')));
    await tester.pump();

    expect(rowOf(tester, 2).color, tokensOf(tester).roles(NebaColor.primary).soft);

    await tester.tap(find.text('Reviewer'));
    expect(pressed, <int>[1]);
  });

  testWidgets('takes a row\'s focus and presses it on Enter and Space, ringed after a key', (
    WidgetTester tester,
  ) async {
    final List<int> pressed = <int>[];

    await pump(
      tester,
      NebaTable<_Record>(
        headers: _columns,
        items: _rows,
        onRowPressed: (_Record row, int index) => pressed.add(index),
      ),
    );

    Focus.of(tester.element(find.text('Anya'))).requestFocus();
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();

    expect(pressed, <int>[2, 2]);
    expect(
      (rowOf(tester, 3).border! as Border).top.color,
      tokensOf(tester).roles(NebaColor.primary).ring,
    );
  });

  // A `<caption>` names its table; the caption was only a line of text above
  // the rows.
  testWidgets('is named by a Text caption, read once', (WidgetTester tester) async {
    final SemanticsHandle semantics = tester.ensureSemantics();

    await pump(
      tester,
      NebaTable<_Record>(headers: _columns, items: _rows, caption: const Text('Team')),
    );

    expect(find.bySemanticsLabel('Team'), findsOneWidget);

    SemanticsNode? up = tester.getSemantics(find.text('Anya'));
    bool named = false;

    while (up != null) {
      named = named || up.getSemanticsData().label == 'Team';
      up = up.parent;
    }

    expect(named, isTrue);
    semantics.dispose();
  });

  testWidgets('lets a screen reader press each row, and offers no press on the table', (
    WidgetTester tester,
  ) async {
    final SemanticsHandle semantics = tester.ensureSemantics();
    final List<int> pressed = <int>[];

    await pump(
      tester,
      NebaTable<_Record>(
        headers: _columns,
        items: _rows,
        onRowPressed: (_Record row, int index) => pressed.add(index),
      ),
    );

    final SemanticsNode row = tester.getSemantics(find.text('Anya'));
    expect(row.getSemanticsData().hasAction(SemanticsAction.tap), isTrue);

    tester.binding.renderViews.first.owner!.semanticsOwner!.performAction(
      row.id,
      SemanticsAction.tap,
    );
    await tester.pump();
    expect(pressed, <int>[2]);

    SemanticsNode? up = row.parent;
    while (up != null) {
      expect(up.getSemanticsData().hasAction(SemanticsAction.tap), isFalse);
      up = up.parent;
    }

    semantics.dispose();
  });

  testWidgets('says it is empty across its width', (WidgetTester tester) async {
    await pump(tester, const NebaTable<_Record>(headers: _columns, items: <_Record>[]));
    expect(find.text('No data'), findsOneWidget);

    await pump(
      tester,
      const NebaTable<_Record>(headers: _columns, items: <_Record>[], empty: Text('Nobody yet')),
    );
    expect(find.text('Nobody yet'), findsOneWidget);
  });

  testWidgets('scrolls its rows under a header that stays put', (WidgetTester tester) async {
    await pump(
      tester,
      NebaTable<_Record>(
        headers: _columns,
        items: <_Record>[
          for (int i = 0; i < 40; i++) <String, Object?>{'name': 'n$i'},
        ],
        stickyHeader: true,
        maxHeight: 200,
      ),
    );

    expect(tester.getSize(find.byType(NebaTable<_Record>)).height, lessThanOrEqualTo(200));
    final double header = tester.getTopLeft(find.text('Name')).dy;

    await tester.drag(find.text('n3'), const Offset(0, -150));
    await tester.pump();

    expect(tester.getTopLeft(find.text('Name')).dy, header);
  });

  testWidgets('is a table for a screen reader, its header cells column headers', (
    WidgetTester tester,
  ) async {
    final SemanticsHandle semantics = tester.ensureSemantics();

    await pump(tester, const NebaTable<_Record>(headers: _columns, items: _rows));

    expect(tester.getSemantics(find.byType(Table)).getSemanticsData().role, SemanticsRole.table);
    semantics.dispose();
  });
}
