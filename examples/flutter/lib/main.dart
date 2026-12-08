import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:neba/neba.dart';
import 'package:neba_example/demos/registry.dart';

/// The sample app: Neba UI for Flutter the way a consumer uses it, on a phone
/// or a tablet.
///
/// It lists the gallery's demos under a theme switch, the screens of a real
/// app among them: `concepts/landing`, `concepts/dashboard` and
/// `concepts/signup`, which the integration flows walk through.
void main() {
  runApp(const ShowcaseApp());
}

class ShowcaseApp extends StatefulWidget {
  const ShowcaseApp({this.colorScheme = NebaColorScheme.system, this.demo, super.key});

  /// The colour scheme the app starts in.
  final NebaColorScheme colorScheme;

  /// The one demo to show, by its key in the gallery's registry, in place of
  /// the whole list: how a test lays a single demo out the way the app does.
  final String? demo;

  @override
  State<ShowcaseApp> createState() => _ShowcaseAppState();
}

class _ShowcaseAppState extends State<ShowcaseApp> {
  late NebaColorScheme _scheme = widget.colorScheme;

  void _handleSchemePressed(Brightness current) {
    setState(() {
      _scheme = current == Brightness.dark ? NebaColorScheme.light : NebaColorScheme.dark;
    });
  }

  @override
  Widget build(BuildContext context) {
    return WidgetsApp(
      title: 'Neba UI',
      color: const Color(0xFF3B5BDB),
      debugShowCheckedModeBanner: false,
      builder: (BuildContext context, Widget? _) {
        // An overlay for a drawer or a portal to open into: with no navigator,
        // the app has none of its own.
        return NebaProvider(
          colorScheme: _scheme,
          child: Overlay.wrap(
            child: _Home(demo: widget.demo, onSchemePressed: _handleSchemePressed),
          ),
        );
      },
    );
  }
}

class _Home extends StatelessWidget {
  const _Home({required this.demo, required this.onSchemePressed});

  final String? demo;
  final ValueChanged<Brightness> onSchemePressed;

  @override
  Widget build(BuildContext context) {
    final NebaTokens tokens = NebaTheme.of(context);
    final String? only = demo;
    final List<MapEntry<String, Widget Function()>> entries = <MapEntry<String, Widget Function()>>[
      for (final MapEntry<String, Widget Function()> entry in demos.entries)
        if (only == null || entry.key == only) entry,
    ];
    final bool dark = tokens.brightness == Brightness.dark;
    final String switchLabel = dark ? 'Light' : 'Dark';
    // The system's bars are drawn over this page, so their icons follow the
    // app's theme rather than the phone's: a light theme on a phone set to
    // dark left white status icons on a white page, over a dark navigation bar.
    // The scrim Android 15 lays under a three-button bar takes the phone's
    // theme too, so it is turned off and the bar shows this page's surface.
    final Brightness icons = dark ? Brightness.light : Brightness.dark;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle(
        statusBarColor: const Color(0x00000000),
        statusBarIconBrightness: icons,
        statusBarBrightness: tokens.brightness,
        systemNavigationBarColor: tokens.surface,
        systemNavigationBarIconBrightness: icons,
        systemNavigationBarContrastEnforced: false,
      ),
      child: ColoredBox(
        color: tokens.surface,
        child: DefaultTextStyle(
          // The gallery's Inter, which a package's font is reached through.
          style: TextStyle(
            fontFamily: 'Inter',
            package: 'neba_example',
            color: tokens.fg,
            fontSize: NebaScale.controlText[NebaSize.md],
          ),
          child: SafeArea(
            child: ListView.separated(
              key: const Key('demos'),
              padding: const EdgeInsets.all(20),
              itemCount: entries.length + 1,
              separatorBuilder: (BuildContext context, int index) => const SizedBox(height: 28),
              itemBuilder: (BuildContext context, int index) {
                if (index == 0) {
                  return Row(
                    children: <Widget>[
                      const Expanded(child: Text('Neba UI', style: TextStyle(fontSize: 22))),
                      Semantics(
                        button: true,
                        label: 'Switch to the ${switchLabel.toLowerCase()} theme',
                        child: GestureDetector(
                          key: const Key('scheme'),
                          onTap: () => onSchemePressed(tokens.brightness),
                          child: Padding(
                            padding: const EdgeInsets.all(8),
                            child: Text(
                              switchLabel,
                              style: TextStyle(color: tokens.roles(NebaColor.primary).onTint),
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                }

                final MapEntry<String, Widget Function()> entry = entries[index - 1];

                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(entry.key, style: TextStyle(color: tokens.mutedFg)),
                    const SizedBox(height: 12),
                    DefaultAssetBundle(
                      bundle: _galleryAssets,
                      child: Builder(builder: (BuildContext context) => entry.value()),
                    ),
                  ],
                );
              },
            ),
          ),
        ),
      ),
    );
  }
}

/// The gallery's pictures, reached from this app.
///
/// A demo loads its photograph as `assets/samples/…`, the key it has inside the
/// gallery, which is the code the documentation quotes. Here the gallery is a
/// dependency, and a dependency's assets are bundled under
/// `packages/neba_example/`, so a key of the gallery's is handed on with that
/// prefix and everything else is left as it is.
final AssetBundle _galleryAssets = _GalleryAssets(rootBundle);

class _GalleryAssets extends CachingAssetBundle {
  _GalleryAssets(this._parent);

  final AssetBundle _parent;

  @override
  Future<ByteData> load(String key) {
    return _parent.load(key.startsWith('assets/') ? 'packages/neba_example/$key' : key);
  }
}
