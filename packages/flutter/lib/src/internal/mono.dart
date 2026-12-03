/// The families a run in the monospaced stack falls back to: code, a key cap,
/// a tool's name and a colour's value.
///
/// Here rather than in each of them because all of them would otherwise end
/// the stack at `monospace` and cut the app's own fallback off.
///
/// The library talking to itself: nothing here is exported.
library;

import 'package:flutter/widgets.dart';
import 'package:neba/src/theme/scale.dart';

/// What a run set in [family], or in [NebaScale.monoFonts] when it is `null`,
/// falls back to: the rest of the monospaced stack, then whatever the text
/// around it falls back to.
///
/// CSS goes on from `monospace` to the browser's own fallback, and a widget
/// has only the fonts the app ships, so the stack hands on to the app's list
/// rather than ending. Without it a character none of the monospaced faces
/// has, a key cap's ⌘, sends a web build to Google for a font even where the
/// app ships one that has it.
List<String> nebaMonoFallback(BuildContext context, {String? family}) {
  final List<String> stack = family == null ? NebaScale.monoFonts.sublist(1) : NebaScale.monoFonts;
  final List<String> around = DefaultTextStyle.of(context).style.fontFamilyFallback ?? <String>[];

  return <String>[
    ...stack,
    for (final String font in around)
      if (!stack.contains(font)) font,
  ];
}
