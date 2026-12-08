/// The × that takes something out: a chip's, and the one a picker's trigger
/// shows while it holds a value. The React package's `chipRemoveClasses`.
///
/// The library talking to itself: nothing here is exported.
library;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import 'package:neba/src/internal/focus_ring.dart';
import 'package:neba/src/internal/glyphs.dart';
import 'package:neba/src/internal/hit.dart';
import 'package:neba/src/internal/interaction.dart';
import 'package:neba/src/internal/motion.dart';
import 'package:neba/src/theme/scale.dart';

/// A round × [extent] across, drawn at the size of the words beside it in
/// their ink and lit by a wash of it while the pointer or the keyboard is on
/// it ([NebaCloseGlyph]), with [padding] around it that takes the press as
/// well.
///
/// The × and its padding are a [NebaHitTarget], so under a [NebaHitArea] the
/// press reaches 24 pixels across where the box around it leaves room, as
/// the React package's `neba-hit` does. Unlike a pseudo-element, it cannot
/// reach past the area: a picker's trigger row is as far as it goes, and a
/// chip, which the × already fills from top to bottom, has none.
class NebaRemoveButton extends StatelessWidget {
  /// A × named [label] that calls [onPressed].
  const NebaRemoveButton({
    required this.onPressed,
    required this.label,
    required this.ring,
    required this.extent,
    required this.glyph,
    this.padding = EdgeInsetsDirectional.zero,
    super.key,
  });

  /// What pressing it does; `null` leaves it inert.
  final VoidCallback? onPressed;

  /// What a screen reader hears it as.
  final String label;

  /// The colour of its focus ring.
  final Color ring;

  /// The round button's width and height.
  final double extent;

  /// The × inside it, which overhangs the round button a little.
  final double glyph;

  /// The room around it that also takes the press.
  final EdgeInsetsGeometry padding;

  @override
  Widget build(BuildContext context) {
    final bool enabled = onPressed != null;

    return Semantics(
      container: true,
      button: true,
      enabled: enabled,
      label: label,
      child: NebaHitTarget(
        child: NebaInteractive(
          onTap: onPressed,
          enabled: enabled,
          cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.forbidden,
          builder: (BuildContext context, NebaInteraction interaction, ValueListenable<Offset?> _) {
            return Padding(
              padding: padding,
              child: Center(
                child: NebaFocusRing(
                  visible: interaction.focusVisible,
                  color: ring,
                  borderRadius: BorderRadius.circular(extent),
                  offset: 1,
                  child: NebaCloseGlyph(
                    lit: enabled && (interaction.hovered || interaction.focusVisible),
                    extent: extent,
                    glyph: glyph,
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

/// The round × itself, the React package's `inkWashClasses`: the glyph in
/// the full ink of the words beside it, or [color], and while [lit] a wash of
/// that ink behind it.
///
/// A fainter × at rest was a state carried in opacity, which the design
/// language keeps for nothing; a wash is a colour, and it reads on a solid
/// sheet and a bare one alike.
class NebaCloseGlyph extends StatelessWidget {
  /// A × [extent] across with a [glyph] inside it.
  const NebaCloseGlyph({
    required this.lit,
    required this.extent,
    required this.glyph,
    this.color,
    super.key,
  });

  /// Whether the pointer or the keyboard is on it.
  final bool lit;

  /// The round button's width and height.
  final double extent;

  /// The × inside it, which may overhang the round button a little.
  final double glyph;

  /// The ink, when it is not the ambient icon or text colour.
  final Color? color;

  /// How much of the ink the wash lays down.
  static const double wash = 0.16;

  @override
  Widget build(BuildContext context) {
    final Color ink =
        color ??
        IconTheme.of(context).color ??
        DefaultTextStyle.of(context).style.color ??
        const Color(0xFF000000);

    return AnimatedContainer(
      duration: nebaDuration(context, NebaScale.duration),
      curve: NebaScale.ease,
      width: extent,
      height: extent,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: ink.withValues(alpha: lit ? ink.a * wash : 0),
      ),
      child: OverflowBox(
        maxWidth: glyph,
        maxHeight: glyph,
        child: NebaGlyph(NebaGlyphs.close, size: glyph, color: color),
      ),
    );
  }
}
