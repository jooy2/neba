/// The selection handles and the cut, copy and paste toolbar of a field that
/// holds an `EditableText`.
///
/// Material and Cupertino each draw both, and the package imports neither, so
/// without these a touch screen showed no handles and no toolbar, and a right
/// click on a desktop showed nothing: the keyboard could copy and paste and a
/// finger could not. The browser draws its own menu on the web, and
/// `EditableText` leaves the toolbar to it there.
///
/// Both are drawn in the root `Overlay`, which `EditableText` asks for the
/// moment a selection lands. A bare `WidgetsApp` and a widget test have none,
/// so a field hands these over only where one is above it, through
/// [nebaSelectionOf], and is a field without them anywhere else.
///
/// The library talking to itself: nothing here is exported.
library;

import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';

import 'package:neba/src/internal/focus_ring.dart';
import 'package:neba/src/internal/interaction.dart';
import 'package:neba/src/internal/motion.dart';
import 'package:neba/src/internal/surface.dart';
import 'package:neba/src/theme/scale.dart';
import 'package:neba/src/theme/theme.dart';
import 'package:neba/src/theme/tokens.dart';
import 'package:neba/src/types.dart';

/// What a field hands its `EditableText` for selecting by touch and for the
/// toolbar, in the family [roles] describes, or nothing at all where no
/// overlay is above it to draw them in.
({TextSelectionControls? controls, EditableTextContextMenuBuilder? menu}) nebaSelectionOf(
  BuildContext context, {
  required NebaColorRoles roles,
}) {
  if (Overlay.maybeOf(context, rootOverlay: true) == null) {
    return (controls: null, menu: null);
  }

  return (controls: NebaSelectionHandles(roles.accent), menu: _menuFor(roles));
}

/// One toolbar builder per look, handed out again for the same one: an
/// editable handed a builder that is not identical to the last one throws its
/// overlay away on Flutter 3.41, and the handles on screen with it. A few
/// families in two themes is all there ever is.
final Map<Object, EditableTextContextMenuBuilder> _menus =
    <Object, EditableTextContextMenuBuilder>{};

EditableTextContextMenuBuilder _menuFor(NebaColorRoles roles) {
  return _menus.putIfAbsent(
    (roles.line, roles.soft, roles.softPress, roles.ring),
    () => (BuildContext context, EditableTextState state) {
      return NebaTextToolbar(
        anchors: state.contextMenuAnchors,
        items: state.contextMenuButtonItems,
        roles: roles,
      );
    },
  );
}

/// Draws what holds an `EditableText` with whether its selection shows its
/// handles, and the callback that decides it.
typedef NebaSelectionBuilder =
    Widget Function(BuildContext context, bool handles, SelectionChangedCallback onChanged);

/// Whether a field's selection shows its handles: after a finger or a stylus
/// moved it, as Material's field decides, and never after a key or a mouse,
/// which have no use for something to drag.
///
/// `EditableText` takes the answer as an argument rather than working it out,
/// so whoever builds one has to hold it.
class NebaSelectionGate extends StatefulWidget {
  /// The editable [builder] draws, with its handles' state.
  const NebaSelectionGate({required this.builder, super.key});

  /// Draws the editable.
  final NebaSelectionBuilder builder;

  @override
  State<NebaSelectionGate> createState() => _NebaSelectionGateState();
}

class _NebaSelectionGateState extends State<NebaSelectionGate> {
  bool _handles = false;

  void _changed(TextSelection selection, SelectionChangedCause? cause) {
    final PointerDeviceKind? kind = NebaInputModality.lastPointerKind;
    final bool touch =
        kind == PointerDeviceKind.touch ||
        kind == PointerDeviceKind.stylus ||
        kind == PointerDeviceKind.invertedStylus;
    final bool handles = switch (cause) {
      SelectionChangedCause.keyboard => false,
      // A change the field made itself keeps what was there.
      null => _handles,
      _ => touch,
    };

    if (handles != _handles) {
      setState(() => _handles = handles);
    }
  }

  @override
  Widget build(BuildContext context) => widget.builder(context, _handles, _changed);
}

/// The handles a selection is dragged by on a touch screen: a drop of
/// [color] whose point sits on the end of the selection it holds.
///
/// The toolbar is `EditableText`'s context menu rather than these controls',
/// which is what [TextSelectionHandleControls] is for.
class NebaSelectionHandles extends TextSelectionControls with TextSelectionHandleControls {
  /// Handles in [color].
  NebaSelectionHandles(this.color);

  /// The handles' colour, the field's caret.
  final Color color;

  /// A handle's side, in logical pixels: a finger's width.
  static const double extent = 22;

  // Equal by colour: an editable handed controls that are not equal to the
  // last ones throws its overlay away, and with it the handles on screen.
  @override
  bool operator ==(Object other) => other is NebaSelectionHandles && other.color == color;

  @override
  int get hashCode => color.hashCode;

  @override
  Size getHandleSize(double textLineHeight) => const Size(extent, extent);

  @override
  Offset getHandleAnchor(TextSelectionHandleType type, double textLineHeight) {
    return switch (type) {
      // The point is the corner nearest the text, at the line's foot.
      TextSelectionHandleType.left => const Offset(extent, 0),
      TextSelectionHandleType.right => Offset.zero,
      TextSelectionHandleType.collapsed => const Offset(extent / 2, 0),
    };
  }

  @override
  Widget buildHandle(
    BuildContext context,
    TextSelectionHandleType type,
    double textLineHeight, [
    VoidCallback? onTap,
  ]) {
    final Widget handle = SizedBox.square(
      dimension: extent,
      child: CustomPaint(
        painter: _HandlePainter(type: type, color: color),
      ),
    );

    return onTap == null
        ? handle
        : GestureDetector(behavior: HitTestBehavior.translucent, onTap: onTap, child: handle);
  }
}

/// A handle: a disc with the corner nearest the text left square, so its
/// point sits on the selection's end, or, for the caret's own handle, a
/// point at the top centre.
class _HandlePainter extends CustomPainter {
  _HandlePainter({required this.type, required this.color});

  final TextSelectionHandleType type;
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final double radius = size.width / 2;
    final Path path = Path()..addOval(Offset.zero & size);

    switch (type) {
      case TextSelectionHandleType.left:
        path.addRect(Rect.fromLTWH(radius, 0, radius, radius));
      case TextSelectionHandleType.right:
        path.addRect(Rect.fromLTWH(0, 0, radius, radius));
      case TextSelectionHandleType.collapsed:
        // A point grown out of the disc's top, halfway to the corner a
        // square would have.
        final double rise = radius * (math.sqrt2 - 1);
        path.addPath(
          Path()
            ..moveTo(radius, -rise * 0.4)
            ..lineTo(radius + radius * math.sqrt1_2, radius - radius * math.sqrt1_2)
            ..lineTo(radius - radius * math.sqrt1_2, radius - radius * math.sqrt1_2)
            ..close(),
          Offset.zero,
        );
    }

    canvas.drawPath(path, Paint()..color = color);
  }

  @override
  bool shouldRepaint(_HandlePainter oldDelegate) {
    return oldDelegate.type != type || oldDelegate.color != color;
  }
}

/// The toolbar over a selection: the field's cut, copy, paste and select
/// all, and whatever else the platform offers, as a row of words on the
/// frosted sheet a menu is drawn on, above the selection where it fits and
/// below it where it does not.
class NebaTextToolbar extends StatelessWidget {
  /// A toolbar of [items] at [anchors].
  const NebaTextToolbar({
    required this.anchors,
    required this.items,
    required this.roles,
    super.key,
  });

  /// Where the selection is, in the overlay's coordinates.
  final TextSelectionToolbarAnchors anchors;

  /// What the toolbar offers, in the order the platform gives it.
  final List<ContextMenuButtonItem> items;

  /// The family of the sheet's edge and a button's wash and ring.
  final NebaColorRoles roles;

  /// How far the sheet stands off the selection.
  static const double gap = 8;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) {
      return const SizedBox.shrink();
    }

    final NebaTokens tokens = NebaTheme.of(context);
    // The app's words for the platform's actions, or English where nothing
    // above supplies any.
    final WidgetsLocalizations words =
        Localizations.of<WidgetsLocalizations>(context, WidgetsLocalizations) ??
        const DefaultWidgetsLocalizations();
    final EdgeInsets safe = MediaQuery.paddingOf(context) + const EdgeInsets.all(gap);
    final Offset corner = Offset(safe.left, safe.top);
    final Offset above = anchors.primaryAnchor - const Offset(0, gap);
    final Offset below = (anchors.secondaryAnchor ?? anchors.primaryAnchor) + const Offset(0, gap);
    final BorderRadius radius = BorderRadius.circular(tokens.radius[NebaSize.md]!);

    return Padding(
      padding: safe,
      child: CustomSingleChildLayout(
        delegate: TextSelectionToolbarLayoutDelegate(
          anchorAbove: above - corner,
          anchorBelow: below - corner,
        ),
        // The frosted panel a list of options and a menu are drawn on.
        child: NebaSheet(
          fill: tokens.panelPress,
          edge: roles.line,
          plate: NebaPlate.glass,
          elevation: 3,
          borderRadius: radius,
          child: Padding(
            padding: const EdgeInsets.all(4),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              spacing: 2,
              children: <Widget>[
                for (final ContextMenuButtonItem item in items)
                  if (_label(item, words) case final String label)
                    _ToolbarButton(label: label, onPressed: item.onPressed, roles: roles),
              ],
            ),
          ),
        ),
      ),
    );
  }

  static String? _label(ContextMenuButtonItem item, WidgetsLocalizations words) {
    return item.label ??
        switch (item.type) {
          ContextMenuButtonType.cut => words.cutButtonLabel,
          ContextMenuButtonType.copy => words.copyButtonLabel,
          ContextMenuButtonType.paste => words.pasteButtonLabel,
          ContextMenuButtonType.selectAll => words.selectAllButtonLabel,
          ContextMenuButtonType.lookUp => words.lookUpButtonLabel,
          ContextMenuButtonType.searchWeb => words.searchWebButtonLabel,
          ContextMenuButtonType.share => words.shareButtonLabel,
          // A platform's own action with no words of its own has nothing to
          // say on a toolbar of words.
          _ => null,
        };
  }
}

/// One word on the toolbar: washed in the family under the pointer and while
/// it is pressed, at once on the press and slowly after it.
class _ToolbarButton extends StatelessWidget {
  const _ToolbarButton({required this.label, required this.onPressed, required this.roles});

  final String label;
  final VoidCallback? onPressed;
  final NebaColorRoles roles;

  @override
  Widget build(BuildContext context) {
    final NebaTokens tokens = NebaTheme.of(context);
    final BorderRadius radius = BorderRadius.circular(tokens.radius[NebaSize.sm]!);
    final double text = NebaScale.controlText[NebaSize.sm]!;

    return Semantics(
      container: true,
      button: true,
      enabled: onPressed != null,
      label: label,
      onTap: onPressed,
      child: ExcludeSemantics(
        child: NebaInteractive(
          onTap: onPressed,
          enabled: onPressed != null,
          builder: (BuildContext context, NebaInteraction interaction, ValueListenable<Offset?> _) {
            final Color wash = interaction.pressed
                ? roles.softPress
                : interaction.hovered
                ? roles.soft
                : roles.soft.withValues(alpha: 0);

            return NebaFocusRing(
              visible: interaction.focusVisible,
              color: roles.ring,
              borderRadius: radius,
              child: AnimatedContainer(
                duration: nebaDuration(
                  context,
                  NebaScale.durationFill,
                  instant: interaction.pressed,
                ),
                curve: NebaScale.ease,
                constraints: BoxConstraints(minHeight: NebaScale.controlHeight[NebaSize.sm]!),
                padding: EdgeInsets.symmetric(
                  horizontal: NebaScale.paddingX[NebaDensity.standard]![NebaSize.sm]!,
                ),
                decoration: BoxDecoration(color: wash, borderRadius: radius),
                // Centred in the button's height without taking all the room
                // the toolbar's layout offers, which an alignment would.
                child: Center(
                  widthFactor: 1,
                  heightFactor: 1,
                  child: Text(
                    label,
                    maxLines: 1,
                    style: TextStyle(
                      fontSize: text,
                      color: tokens.fg,
                      decoration: TextDecoration.none,
                    ),
                  ),
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}
