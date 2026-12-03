/// `NebaVisuallyHidden`, content a screen reader reads and the screen does not
/// show.
library;

import 'package:flutter/rendering.dart';
import 'package:flutter/widgets.dart';

/// Content that is in the semantics tree and not on the screen: the words a
/// control needs a name from when what a sighted reader sees is a glyph, a
/// number or a colour.
///
/// While hidden the child takes no room, paints nothing and takes no pointer,
/// and a screen reader still reads it where it was written, focuses it and
/// acts on it. [visible] takes the hiding off, which is what a skip link
/// needs: hidden until the focus reaches it, then a real control the reader
/// can see.
///
/// ```dart
/// Row(children: <Widget>[
///   const ExcludeSemantics(child: Text('7')),
///   const NebaVisuallyHidden(child: Text('7 unread messages')),
/// ])
/// ```
class NebaVisuallyHidden extends StatelessWidget {
  /// [child], read by a screen reader and not drawn.
  const NebaVisuallyHidden({required this.child, this.visible = false, super.key});

  /// What a screen reader reads.
  final Widget child;

  /// Draws the child like anything else.
  final bool visible;

  @override
  Widget build(BuildContext context) {
    final bool hidden = !visible;

    // The same widgets either way, so the child is never built again when it
    // shows: a skip link that came into view by taking the focus would
    // otherwise lose it on the way.
    //
    // Hidden, it is laid out at its own size from a box of none and is
    // transparent. A pointer never reaches it, since a hit test stops at the
    // empty box around it, and it stays in the semantics tree with its
    // actions: hiding it any other way takes it off the tree along with the
    // screen. Shown, every box passes the constraints straight through.
    return SizedBox(
      width: hidden ? 0 : null,
      height: hidden ? 0 : null,
      child: OverflowBox(
        alignment: AlignmentDirectional.topStart,
        fit: OverflowBoxFit.deferToChild,
        minWidth: hidden ? 0 : null,
        minHeight: hidden ? 0 : null,
        maxWidth: hidden ? double.infinity : null,
        maxHeight: hidden ? double.infinity : null,
        child: Opacity(opacity: hidden ? 0 : 1, alwaysIncludeSemantics: true, child: child),
      ),
    );
  }
}
