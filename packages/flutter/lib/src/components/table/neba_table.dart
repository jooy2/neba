/// `NebaTable`, rows of records under a header, read across.
library;

import 'dart:math' as math;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'package:neba/src/components/box/neba_box.dart';
import 'package:neba/src/internal/focus_ring.dart';
import 'package:neba/src/internal/messages.dart';
import 'package:neba/src/internal/motion.dart';
import 'package:neba/src/internal/scroll_keys.dart';
import 'package:neba/src/theme/scale.dart';
import 'package:neba/src/theme/theme.dart';
import 'package:neba/src/theme/tokens.dart';
import 'package:neba/src/types.dart';

/// One column of a [NebaTable].
@immutable
class NebaTableColumn<T> {
  /// A column named [key].
  const NebaTableColumn({
    required this.key,
    this.label,
    this.width,
    this.align = NebaAlign.start,
    this.builder,
  });

  /// The column's name, and the field a cell reads from a row that is a
  /// [Map] when there is no [builder].
  final String key;

  /// The header. Defaults to [key] in a [Text].
  final Widget? label;

  /// The column's width in logical pixels. Left out, the columns share the
  /// rest by their content.
  final double? width;

  /// Where the header and the cells line up.
  final NebaAlign align;

  /// Builds a cell from its row.
  final Widget Function(BuildContext context, T row, int index)? builder;
}

/// Rows of records under a header, on a sheet.
///
/// [headers] says what each column shows and [items] are the rows. A cell is
/// built by its column's builder, or read from a row that is a [Map] by the
/// column's key. [onRowPressed] makes every row a press and a focus stop,
/// and a table with no rows says so across its width.
///
/// ```dart
/// NebaTable<Map<String, Object?>>(
///   headers: const <NebaTableColumn<Map<String, Object?>>>[
///     NebaTableColumn(key: 'name', label: Text('Name')),
///   ],
///   items: rows,
/// )
/// ```
class NebaTable<T> extends StatefulWidget {
  /// A table of [items] in [headers].
  const NebaTable({
    required this.headers,
    required this.items,
    this.rowKey,
    this.caption,
    this.locale,
    this.empty,
    this.striped = false,
    this.hoverable = false,
    this.stickyHeader = false,
    this.maxHeight,
    this.onRowPressed,
    this.variant,
    this.size,
    this.color = NebaColor.primary,
    this.density,
    this.elevation = 0,
    this.transition,
    super.key,
  });

  /// The columns.
  final List<NebaTableColumn<T>> headers;

  /// The rows.
  final List<T> items;

  /// A row's key, which keeps a row's state with it when the rows move.
  final LocalKey Function(T row, int index)? rowKey;

  /// A line above the table saying what it holds.
  final Widget? caption;

  /// The language of the empty line. Defaults to `NebaProvider`'s, then the
  /// app's.
  final Locale? locale;

  /// What a table with no rows says, in place of "No data".
  final Widget? empty;

  /// Whether every other row is tinted.
  final bool striped;

  /// Whether the row under the pointer is lit. A pressable row always is.
  final bool hoverable;

  /// Whether the header stays put while the rows scroll under it, in a table
  /// held to [maxHeight].
  final bool stickyHeader;

  /// The tallest the table grows before its rows scroll.
  final double? maxHeight;

  /// Called with the row pressed, by a pointer or by Enter or Space on a row
  /// that holds the focus.
  final void Function(T row, int index)? onRowPressed;

  /// The weight of the sheet. Defaults to `NebaProvider`'s, then
  /// [NebaVariant.outline].
  final NebaVariant? variant;

  /// The cells' type and padding. Defaults to `NebaProvider`'s, then
  /// [NebaSize.md].
  final NebaSize? size;

  /// The family of the header, the rules and the lit row.
  final NebaColor color;

  /// How much padding a cell has. Defaults to `NebaProvider`'s, then
  /// [NebaDensity.standard].
  final NebaDensity? density;

  /// The drop shadow, from `0` to `3`.
  final NebaElevation elevation;

  /// How the table arrives when it is first built.
  final NebaTransition? transition;

  /// A cell's padding above and below, by density and size.
  static const Map<NebaDensity, Map<NebaSize, double>> cellPaddingY =
      <NebaDensity, Map<NebaSize, double>>{
        NebaDensity.standard: <NebaSize, double>{
          NebaSize.xs: 4,
          NebaSize.sm: 6,
          NebaSize.md: 10,
          NebaSize.lg: 12,
          NebaSize.xl: 14,
        },
        NebaDensity.compact: <NebaSize, double>{
          NebaSize.xs: 2,
          NebaSize.sm: 4,
          NebaSize.md: 6,
          NebaSize.lg: 8,
          NebaSize.xl: 10,
        },
      };

  @override
  State<NebaTable<T>> createState() => _NebaTableState<T>();
}

class _NebaTableState<T> extends State<NebaTable<T>> {
  final GlobalKey _body = GlobalKey();
  final List<FocusNode> _rowFocus = <FocusNode>[];
  int? _hovered;
  int? _focused;

  // The sideways scroll, and the focus stop it is when nothing in the table
  // takes the focus, as a browser makes a scroll container one.
  final ScrollController _across = ScrollController();
  late final FocusNode _sideways = FocusNode(debugLabel: 'NebaTable', onKeyEvent: _onSidewaysKey);
  final _NebaTableFillLink _fill = _NebaTableFillLink();
  bool _overflows = false;
  bool _sidewaysRinged = false;

  @override
  void initState() {
    super.initState();
    NebaInputModality.pointer.addListener(_handleModality);
  }

  void _handleModality() {
    if (_focused != null && mounted) {
      setState(() {});
    }
  }

  @override
  void dispose() {
    NebaInputModality.pointer.removeListener(_handleModality);

    for (final FocusNode node in _rowFocus) {
      node.dispose();
    }

    _across.dispose();
    _sideways.dispose();
    super.dispose();
  }

  bool _onSidewaysMetrics(ScrollMetrics metrics, int depth) {
    // The rows' own scroll, under a `maxHeight`, reports through here as well.
    if (depth != 0 || metrics.axis != Axis.horizontal) {
      return false;
    }

    final bool overflows = metrics.maxScrollExtent > metrics.minScrollExtent;

    if (overflows != _overflows) {
      setState(() => _overflows = overflows);

      if (!overflows && _sideways.hasPrimaryFocus) {
        _sideways.unfocus();
      }
    }

    return false;
  }

  /// The keys a focused scroll box answers, on the table's own focus stop. A
  /// key that reaches it from a control inside a cell is that control's, and
  /// a text field's arrows are answered further up, so it is left alone.
  KeyEventResult _onSidewaysKey(FocusNode node, KeyEvent event) {
    if (!_overflows || !node.hasPrimaryFocus) {
      return KeyEventResult.ignored;
    }

    return nebaScrollKey(context, event, horizontal: _across);
  }

  /// The arrows across from a focused row, which a row has no use for, as a
  /// browser scrolls the box around a focused element that does not use them.
  KeyEventResult _onRowArrow(KeyEvent event) {
    final LogicalKeyboardKey key = event.logicalKey;

    if (!_overflows ||
        (key != LogicalKeyboardKey.arrowLeft && key != LogicalKeyboardKey.arrowRight)) {
      return KeyEventResult.ignored;
    }

    return nebaScrollKey(context, event, horizontal: _across);
  }

  bool get _pressable => widget.onRowPressed != null;

  /// Whether the rows' table holds the header as its first row.
  bool get _headerInBody => !widget.stickyHeader;

  /// The row under [position] in the body table, or `null`.
  int? _rowAt(Offset position) {
    final RenderObject? table = _body.currentContext?.findRenderObject();

    if (table is! RenderTable || widget.items.isEmpty) {
      return null;
    }

    final int first = _headerInBody ? 1 : 0;

    for (int row = first; row < table.rows; row++) {
      if (table.getRowBox(row).contains(position)) {
        return row - first;
      }
    }

    return null;
  }

  void _hover(int? row) {
    if (row != _hovered) {
      setState(() => _hovered = row);
    }
  }

  void _press(int index) {
    widget.onRowPressed?.call(widget.items[index], index);
  }

  void _syncFocus() {
    final int count = _pressable ? widget.items.length : 0;

    while (_rowFocus.length > count) {
      _rowFocus.removeLast().dispose();
    }

    while (_rowFocus.length < count) {
      _rowFocus.add(FocusNode(debugLabel: 'NebaTable row ${_rowFocus.length}'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final NebaTokens tokens = NebaTheme.of(context);
    final NebaDefaults defaults = NebaTheme.defaultsOf(context);
    final NebaSize size = widget.size ?? defaults.size ?? NebaSize.md;
    final NebaDensity density = widget.density ?? defaults.density ?? NebaDensity.standard;
    final NebaColorRoles roles = tokens.roles(widget.color);
    final double padX = NebaScale.paddingX[density]![size]!;
    final double padY = NebaTable.cellPaddingY[density]![size]!;
    final double text = NebaScale.controlText[size]!;
    final double leading = NebaScale.controlLeading[size]!;
    final List<NebaTableColumn<T>> columns = widget.headers;
    final bool sticky = widget.stickyHeader;
    final bool lit = widget.hoverable || _pressable;
    final Duration duration = nebaDuration(context, NebaScale.duration);
    final EdgeInsets cellPadding = EdgeInsets.symmetric(horizontal: padX, vertical: padY);

    _syncFocus();

    Alignment alignOf(NebaAlign align) => switch (align) {
      NebaAlign.start => AlignmentDirectional.centerStart.resolve(Directionality.of(context)),
      NebaAlign.center => Alignment.center,
      NebaAlign.end => AlignmentDirectional.centerEnd.resolve(Directionality.of(context)),
    };

    TextAlign textAlignOf(NebaAlign align) => switch (align) {
      NebaAlign.start => TextAlign.start,
      NebaAlign.center => TextAlign.center,
      NebaAlign.end => TextAlign.end,
    };

    // Columns of their own width are fixed; the rest share what is left by
    // their content, as a table laid out by the browser does. A header laid
    // out apart from its rows cannot read their content, so the rest share
    // it equally then.
    final Map<int, TableColumnWidth> widths = <int, TableColumnWidth>{
      for (int i = 0; i < columns.length; i++)
        i: columns[i].width != null
            ? FixedColumnWidth(columns[i].width!)
            : sticky
            ? const FlexColumnWidth()
            : const IntrinsicColumnWidth(flex: 1),
    };

    TableRow headerRow() {
      return TableRow(
        decoration: BoxDecoration(color: roles.panelPress),
        children: <Widget>[
          for (final NebaTableColumn<T> column in columns)
            Semantics(
              role: SemanticsRole.columnHeader,
              child: Padding(
                padding: cellPadding,
                child: DefaultTextStyle.merge(
                  style: TextStyle(color: tokens.mutedFg, fontWeight: FontWeight.w600),
                  textAlign: textAlignOf(column.align),
                  softWrap: false,
                  child: Align(
                    alignment: alignOf(column.align),
                    widthFactor: 1,
                    child: column.label ?? Text(column.key),
                  ),
                ),
              ),
            ),
        ],
      );
    }

    Widget cellOf(NebaTableColumn<T> column, T row, int index) {
      final Widget Function(BuildContext context, T row, int index)? builder = column.builder;

      if (builder != null) {
        return builder(context, row, index);
      }

      final Object? value = row is Map ? row[column.key] : null;

      return value is Widget ? value : Text(value == null ? '' : '$value');
    }

    TableRow bodyRow(int index) {
      final T row = widget.items[index];
      final Color tint = lit && _hovered == index
          ? roles.soft
          : widget.striped && index.isOdd
          ? tokens.fg.withValues(alpha: 0.04)
          : const Color(0x00000000);
      final bool ringed = _pressable && _focused == index && !NebaInputModality.pointer.value;

      return TableRow(
        key: widget.rowKey?.call(row, index),
        // A row that holds the focus after a key is ringed inside its edges,
        // as CSS `outline-offset: -2px` rings it, over its rule.
        decoration: BoxDecoration(
          color: tint,
          border: ringed
              ? Border.all(color: roles.ring, width: 2)
              : Border(top: BorderSide(color: roles.line)),
        ),
        children: <Widget>[
          for (int c = 0; c < columns.length; c++)
            Padding(
              padding: cellPadding,
              child: DefaultTextStyle.merge(
                textAlign: textAlignOf(columns[c].align),
                child: Align(
                  alignment: alignOf(columns[c].align),
                  widthFactor: 1,
                  // The row's press lives on its focus stop, where a screen
                  // reader activates it; the pointer's press is read off the
                  // whole body by position.
                  child: c == 0 && _pressable
                      ? Semantics(
                          onTap: () => _press(index),
                          child: Focus(
                            focusNode: _rowFocus[index],
                            onFocusChange: (bool focused) => setState(
                              () => _focused = focused
                                  ? index
                                  : _focused == index
                                  ? null
                                  : _focused,
                            ),
                            onKeyEvent: (FocusNode node, KeyEvent event) {
                              if (event is KeyDownEvent &&
                                  (event.logicalKey == LogicalKeyboardKey.enter ||
                                      event.logicalKey == LogicalKeyboardKey.numpadEnter ||
                                      event.logicalKey == LogicalKeyboardKey.space)) {
                                _press(index);
                                return KeyEventResult.handled;
                              }

                              return _onRowArrow(event);
                            },
                            child: cellOf(columns[c], row, index),
                          ),
                        )
                      : cellOf(columns[c], row, index),
                ),
              ),
            ),
        ],
      );
    }

    final bool empty = widget.items.isEmpty;

    Widget body = Table(
      key: _body,
      columnWidths: widths,
      defaultVerticalAlignment: TableCellVerticalAlignment.middle,
      children: <TableRow>[
        if (_headerInBody) headerRow(),
        if (!empty)
          for (int i = 0; i < widget.items.length; i++) bodyRow(i),
      ],
    );

    if (lit && !empty) {
      body = MouseRegion(
        cursor: _pressable && _hovered != null ? SystemMouseCursors.click : MouseCursor.defer,
        onHover: (PointerHoverEvent event) => _hover(_rowAt(event.localPosition)),
        onExit: (PointerExitEvent event) => _hover(null),
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          // A press on the body is a press on whichever row is under it, which
          // a screen reader cannot say; each row offers its own instead.
          excludeFromSemantics: true,
          onTapUp: _pressable
              ? (TapUpDetails details) {
                  final int? row = _rowAt(details.localPosition);

                  if (row != null) {
                    _press(row);
                  }
                }
              : null,
          child: body,
        ),
      );
    }

    if (empty) {
      body = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          body,
          Container(
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: roles.line)),
            ),
            padding: EdgeInsets.symmetric(horizontal: padX, vertical: 32),
            child: DefaultTextStyle.merge(
              style: TextStyle(color: tokens.mutedFg),
              textAlign: TextAlign.center,
              child: Center(
                child:
                    widget.empty ??
                    Text(nebaMessages(context, 'table', locale: widget.locale)['empty']!),
              ),
            ),
          ),
        ],
      );
    }

    final double? maxHeight = widget.maxHeight;

    Widget table;

    if (sticky) {
      final Widget header = Table(
        columnWidths: widths,
        defaultVerticalAlignment: TableCellVerticalAlignment.middle,
        children: <TableRow>[headerRow()],
      );

      table = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          header,
          Flexible(child: SingleChildScrollView(child: body)),
        ],
      );
    } else {
      table = maxHeight == null ? body : SingleChildScrollView(child: body);
    }

    if (maxHeight != null) {
      table = ConstrainedBox(
        constraints: BoxConstraints(maxHeight: maxHeight),
        child: table,
      );
    }

    // A table wider than its room scrolls sideways, as the React package's
    // `overflow-x-auto` sheet does, rather than squeezing its columns until
    // their text is cut off. It is never narrower than the room: the columns
    // that share what is left still fill it. A column of rows stretched across
    // the table, a sticky header's or the empty state's, is held to the
    // table's own width, which nothing else would bound here.
    //
    // The room is handed in by `_NebaTableFrame` rather than read through a
    // `LayoutBuilder`, which cannot answer an intrinsic query: a table inside
    // an `IntrinsicWidth` or an auto-sized track takes its own width.
    table = _NebaTableFrame(
      link: _fill,
      child: NotificationListener<ScrollMetricsNotification>(
        onNotification: (ScrollMetricsNotification change) =>
            _onSidewaysMetrics(change.metrics, change.depth),
        child: NotificationListener<ScrollNotification>(
          onNotification: (ScrollNotification scroll) =>
              _onSidewaysMetrics(scroll.metrics, scroll.depth),
          child: SingleChildScrollView(
            controller: _across,
            primary: false,
            scrollDirection: Axis.horizontal,
            child: _NebaTableFill(
              link: _fill,
              child: sticky || empty ? IntrinsicWidth(child: table) : table,
            ),
          ),
        ),
      ),
    );

    // A focus stop only while there is something to scroll to and no row
    // takes the focus, ringed inside its edge, where the sheet clips.
    final bool stop = _overflows && !_pressable;

    table = FocusableActionDetector(
      focusNode: _sideways,
      enabled: stop,
      onShowFocusHighlight: (bool visible) => setState(() => _sidewaysRinged = visible),
      child: NebaFocusRing(
        visible: _sidewaysRinged && stop,
        color: roles.ring,
        offset: -focusRingWidth,
        child: table,
      ),
    );

    final Widget? caption = widget.caption;
    // A `Text` caption is the table's name, as a `<caption>` is, read once as
    // the name rather than again as a line of text above the rows.
    final String? name = caption is Text ? caption.data : null;

    final Widget sheet = NebaBox(
      variant: widget.variant,
      size: size,
      color: widget.color,
      density: density,
      elevation: widget.elevation,
      padded: false,
      transition: widget.transition,
      child: AnimatedDefaultTextStyle(
        duration: duration,
        style: DefaultTextStyle.of(
          context,
        ).style.merge(TextStyle(fontSize: text, height: leading / text, color: tokens.fg)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            if (caption != null)
              Padding(
                padding: cellPadding,
                child: ExcludeSemantics(
                  excluding: name != null,
                  child: DefaultTextStyle.merge(
                    style: TextStyle(fontSize: NebaScale.metaText[size], color: tokens.mutedFg),
                    child: caption,
                  ),
                ),
              ),
            Flexible(fit: FlexFit.loose, child: table),
          ],
        ),
      ),
    );

    final Widget named = name == null
        ? sheet
        : Semantics(container: true, label: name, child: sheet);

    // The sheet, edge and all, is held to the height, as a border box is.
    return maxHeight == null
        ? named
        : ConstrainedBox(
            constraints: BoxConstraints(maxHeight: maxHeight),
            child: named,
          );
  }
}

/// What joins the frame outside the sideways scroll to the box inside it that
/// the table is laid out in.
class _NebaTableFillLink {
  _RenderNebaTableFill? fill;
}

/// The sideways scroll's frame: it hands the width it is given to the table
/// inside the scroll, so the table fills its room and scrolls only past it.
class _NebaTableFrame extends SingleChildRenderObjectWidget {
  const _NebaTableFrame({required this.link, required super.child});

  final _NebaTableFillLink link;

  @override
  _RenderNebaTableFrame createRenderObject(BuildContext context) => _RenderNebaTableFrame(link);

  @override
  void updateRenderObject(BuildContext context, _RenderNebaTableFrame renderObject) {
    renderObject.link = link;
  }
}

class _RenderNebaTableFrame extends RenderProxyBox {
  _RenderNebaTableFrame(this.link);

  _NebaTableFillLink link;

  /// What the table is laid out in: the room, or none when the room is
  /// unbounded and the table takes its own width.
  static double _room(double width) => width.isFinite ? width : 0;

  /// The width the table is laid out at in a room [width] wide: the room, or
  /// every column at its widest when that is more, as a table given no
  /// ceiling lays itself out.
  double _laidAcross(double width) {
    final RenderBox? table = link.fill?.child;

    if (table == null || !width.isFinite) {
      return width;
    }

    return math.max(width, table.getMaxIntrinsicWidth(double.infinity));
  }

  @override
  double computeMinIntrinsicHeight(double width) {
    return link.fill?.child?.getMinIntrinsicHeight(_laidAcross(width)) ?? 0;
  }

  @override
  double computeMaxIntrinsicHeight(double width) {
    return link.fill?.child?.getMaxIntrinsicHeight(_laidAcross(width)) ?? 0;
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) {
    final RenderBox? table = link.fill?.child;

    if (table == null) {
      return constraints.smallest;
    }

    final Size inner = table.getDryLayout(
      BoxConstraints(
        minWidth: _room(constraints.maxWidth),
        minHeight: constraints.minHeight,
        maxHeight: constraints.maxHeight,
      ),
    );

    return constraints.constrain(inner);
  }

  @override
  void performLayout() {
    final _RenderNebaTableFill? fill = link.fill;

    if (fill != null) {
      // The box is a descendant, which a layout may only change from inside
      // a layout callback, as a `LayoutBuilder` rebuilds its child.
      invokeLayoutCallback<BoxConstraints>((BoxConstraints constraints) {
        fill.minWidth = _room(constraints.maxWidth);
      });
    }

    super.performLayout();
  }
}

/// The box the table is laid out in, inside the sideways scroll: at least as
/// wide as the room `_NebaTableFrame` hands it.
class _NebaTableFill extends SingleChildRenderObjectWidget {
  const _NebaTableFill({required this.link, required super.child});

  final _NebaTableFillLink link;

  @override
  _RenderNebaTableFill createRenderObject(BuildContext context) => _RenderNebaTableFill(link);

  @override
  void updateRenderObject(BuildContext context, _RenderNebaTableFill renderObject) {
    renderObject.link = link;
  }
}

class _RenderNebaTableFill extends RenderProxyBox {
  _RenderNebaTableFill(this._link) {
    _link.fill = this;
  }

  _NebaTableFillLink _link;

  set link(_NebaTableFillLink value) {
    if (identical(value, _link)) {
      return;
    }

    if (identical(_link.fill, this)) {
      _link.fill = null;
    }

    _link = value;
    value.fill = this;
  }

  double _minWidth = 0;

  set minWidth(double value) {
    if (value != _minWidth) {
      _minWidth = value;
      markNeedsLayout();
    }
  }

  BoxConstraints _inner(BoxConstraints constraints) {
    return constraints.copyWith(
      minWidth: math.min(math.max(constraints.minWidth, _minWidth), constraints.maxWidth),
    );
  }

  @override
  Size computeDryLayout(BoxConstraints constraints) {
    return constraints.constrain(child?.getDryLayout(_inner(constraints)) ?? Size.zero);
  }

  @override
  void performLayout() {
    final RenderBox? table = child;

    if (table == null) {
      size = constraints.smallest;
      return;
    }

    table.layout(_inner(constraints), parentUsesSize: true);
    size = constraints.constrain(table.size);
  }

  @override
  void dispose() {
    if (identical(_link.fill, this)) {
      _link.fill = null;
    }

    super.dispose();
  }
}
