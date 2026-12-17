/// `NebaProvider`, the one place a product sets its defaults and its colour
/// scheme.
library;

import 'package:flutter/widgets.dart';

import 'package:neba/src/theme/theme.dart';
import 'package:neba/src/theme/tokens.dart';
import 'package:neba/src/types.dart';

/// Defaults, the colour scheme and the direction for a whole subtree.
///
/// The React package's `NebaProvider`, the Flutter way: the colour scheme is
/// a value the app owns rather than state the provider keeps, so persisting a
/// reader's choice is the app's to do with whatever storage it already has.
///
/// ```dart
/// NebaProvider(
///   defaults: const NebaDefaults(size: NebaSize.lg, density: NebaDensity.compact),
///   colorScheme: NebaColorScheme.dark,
///   child: app,
/// )
/// ```
///
/// A provider inside another one keeps everything it does not set itself:
/// every default, the colour scheme, and the [light] and [dark] tokens.
class NebaProvider extends StatelessWidget {
  /// Defaults and a colour scheme for [child].
  const NebaProvider({
    this.defaults = NebaDefaults.none,
    this.colorScheme,
    this.light,
    this.dark,
    this.textDirection,
    required this.child,
    super.key,
  });

  /// Defaults for every widget under this one.
  final NebaDefaults defaults;

  /// Whether the colours follow the platform's brightness or are pinned.
  /// Defaults to the provider above's, and to [NebaColorScheme.system] under
  /// none.
  final NebaColorScheme? colorScheme;

  /// The light tokens, when a product brings its own colours. Defaults to the
  /// provider above's, and to [NebaTokens.light] under none.
  final NebaTokens? light;

  /// The dark tokens, when a product brings its own colours. Defaults to the
  /// provider above's, and to [NebaTokens.dark] under none.
  final NebaTokens? dark;

  /// The writing direction of the subtree, or `null` to keep the one above.
  final TextDirection? textDirection;

  /// The subtree.
  final Widget child;

  /// The brightness [scheme] resolves to in [context].
  Brightness _brightnessOf(BuildContext context, NebaColorScheme scheme) {
    switch (scheme) {
      case NebaColorScheme.light:
        return Brightness.light;
      case NebaColorScheme.dark:
        return Brightness.dark;
      case NebaColorScheme.system:
        return MediaQuery.maybePlatformBrightnessOf(context) ?? Brightness.light;
    }
  }

  @override
  Widget build(BuildContext context) {
    final _NebaProviderScope? outer = context
        .dependOnInheritedWidgetOfExactType<_NebaProviderScope>();
    final NebaColorScheme scheme = colorScheme ?? outer?.colorScheme ?? NebaColorScheme.system;
    final NebaTokens? lightTokens = light ?? outer?.light;
    final NebaTokens? darkTokens = dark ?? outer?.dark;
    final Brightness brightness = _brightnessOf(context, scheme);
    final NebaTokens tokens = brightness == Brightness.dark
        ? (darkTokens ?? NebaTokens.dark())
        : (lightTokens ?? NebaTokens.light());
    final Widget themed = _NebaProviderScope(
      colorScheme: scheme,
      light: lightTokens,
      dark: darkTokens,
      child: NebaTheme(
        tokens: tokens,
        defaults: NebaTheme.defaultsOf(context).merge(defaults),
        child: child,
      ),
    );
    final TextDirection? direction = textDirection;

    if (direction == null) {
      return themed;
    }

    return Directionality(textDirection: direction, child: themed);
  }
}

/// What a provider settled on, for a provider inside it to keep what it does
/// not set itself. The tokens a theme carries are already resolved to one
/// brightness, so the scheme and both sets of tokens travel apart from them.
class _NebaProviderScope extends InheritedWidget {
  const _NebaProviderScope({
    required this.colorScheme,
    required this.light,
    required this.dark,
    required super.child,
  });

  final NebaColorScheme colorScheme;
  final NebaTokens? light;
  final NebaTokens? dark;

  @override
  bool updateShouldNotify(_NebaProviderScope oldWidget) {
    return colorScheme != oldWidget.colorScheme ||
        light != oldWidget.light ||
        dark != oldWidget.dark;
  }
}
