// nebaMonoFallback: the monospaced stack hands on to the fallback of the text
// around it rather than ending.

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neba/neba.dart';
import 'package:neba/src/internal/mono.dart';

void main() {
  Future<List<String>> fallbackIn(
    WidgetTester tester,
    List<String>? around, {
    String? family,
  }) async {
    late List<String> fallback;

    await tester.pumpWidget(
      DefaultTextStyle(
        style: TextStyle(fontFamilyFallback: around),
        child: Builder(
          builder: (BuildContext context) {
            fallback = nebaMonoFallback(context, family: family);

            return const SizedBox();
          },
        ),
      ),
    );

    return fallback;
  }

  testWidgets('is the rest of the stack, then the fallback around it', (WidgetTester tester) async {
    expect(await fallbackIn(tester, null), NebaScale.monoFonts.sublist(1));
    expect(await fallbackIn(tester, <String>['Noto Sans KR', 'Roboto Mono']), <String>[
      ...NebaScale.monoFonts.sublist(1),
      'Noto Sans KR',
    ]);
  });

  testWidgets('falls back to the whole stack behind a face of the caller\'s own', (
    WidgetTester tester,
  ) async {
    expect(await fallbackIn(tester, <String>['Noto Sans JP'], family: 'Fira Code'), <String>[
      ...NebaScale.monoFonts,
      'Noto Sans JP',
    ]);
  });
}
